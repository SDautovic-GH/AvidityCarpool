import { useEffect, useRef, useState } from 'react';
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import { getCarpoolPlayerIdSet } from '../utils/schedule';

export function useCarpoolData(user) {
  const [seasons, setSeasons] = useState([]);
  const [activeSeasonId, setActiveSeasonId] = useState(() => {
    try {
      return localStorage.getItem('avidity_active_season_id') || null;
    } catch {
      return null;
    }
  });
  const [players, setPlayers] = useState([]);
  const [parents, setParents] = useState([]);
  const [practices, setPractices] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isGlobalAdmin, setIsGlobalAdmin] = useState(false);
  const [adminCheckDone, setAdminCheckDone] = useState(false);
  const [parentsLoaded, setParentsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deniedSeasonIds, setDeniedSeasonIds] = useState(() => new Set());

  const userEmail = user?.email?.toLowerCase().trim() || null;

  useEffect(() => {
    setDeniedSeasonIds(new Set());
  }, [userEmail]);

  useEffect(() => {
    if (!activeSeasonId) return;
    try {
      localStorage.setItem('avidity_active_season_id', activeSeasonId);
    } catch {
      // ignore storage errors
    }
  }, [activeSeasonId]);

  // Check if user is in top-level admins/{email}
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !userEmail) {
      setIsGlobalAdmin(false);
      setAdminCheckDone(true);
      return;
    }
    let cancelled = false;
    setAdminCheckDone(false);
    getDoc(doc(db, 'admins', userEmail))
      .then((snap) => {
        if (!cancelled) {
          setIsGlobalAdmin(snap.exists());
          setAdminCheckDone(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsGlobalAdmin(false);
          setAdminCheckDone(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [userEmail]);

  // Listen to seasons
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !userEmail) {
      setSeasons([]);
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'seasons'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setSeasons(list);
        setActiveSeasonId((prev) => {
          const prevSeason = list.find((s) => s.id === prev);
          if (prevSeason && !deniedSeasonIds.has(prev) && prevSeason.status === 'active') {
            return prev;
          }
          const active = list.find((s) => s.status === 'active' && !deniedSeasonIds.has(s.id));
          if (active) return active.id;
          if (prevSeason && !deniedSeasonIds.has(prev)) return prev;
          const fallback = list.find((s) => !deniedSeasonIds.has(s.id));
          return fallback?.id || null;
        });
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return unsub;
  }, [userEmail]);

  // Listen to players, parents, practices, tournaments for activeSeasonId
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !activeSeasonId || !userEmail) {
      setPlayers([]);
      setParents([]);
      setPractices([]);
      setTournaments([]);
      setParentsLoaded(true);
      return;
    }
    setParentsLoaded(false);

    const unsubPlayers = onSnapshot(
      query(collection(db, 'seasons', activeSeasonId, 'players'), orderBy('name')),
      (snap) => setPlayers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setPlayers([])
    );

    const unsubParents = onSnapshot(
      query(collection(db, 'seasons', activeSeasonId, 'parents'), orderBy('name')),
      (snap) => {
        setParents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setParentsLoaded(true);
      },
      (err) => {
        setParents([]);
        setParentsLoaded(true);
        if (err?.code === 'permission-denied') {
          setDeniedSeasonIds((prev) => {
            if (prev.has(activeSeasonId)) return prev;
            const next = new Set(prev);
            next.add(activeSeasonId);
            const candidate =
              seasons.find((s) => s.status === 'active' && !next.has(s.id)) ||
              seasons.find((s) => !next.has(s.id));
            if (candidate) setActiveSeasonId(candidate.id);
            return next;
          });
        }
      }
    );

    const unsubPractices = onSnapshot(
      query(collection(db, 'seasons', activeSeasonId, 'practices'), orderBy('isoDate')),
      (snap) => setPractices(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setPractices([])
    );

    const unsubTournaments = onSnapshot(
      query(collection(db, 'seasons', activeSeasonId, 'tournaments'), orderBy('sortDate')),
      (snap) => setTournaments(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setTournaments([])
    );

    const unsubNotifications = onSnapshot(
      query(
        collection(db, 'seasons', activeSeasonId, 'notifications'),
        where('recipientIds', 'array-contains', userEmail),
        orderBy('createdAt', 'desc'),
        limit(20)
      ),
      (snap) => setNotifications(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setNotifications([])
    );

    return () => {
      unsubPlayers();
      unsubParents();
      unsubPractices();
      unsubTournaments();
      unsubNotifications();
    };
  }, [activeSeasonId, userEmail]);

  const currentParent = parents.find((p) => p.id === userEmail || p.email === userEmail) || null;
  const isAdmin = Boolean(isGlobalAdmin || currentParent?.role === 'admin');

  const recordedLoginRef = useRef('');
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !activeSeasonId || !currentParent?.id || !userEmail) return;
    if (currentParent.id !== userEmail && (currentParent.email || '').toLowerCase() !== userEmail) return;

    const sessionKey = `${activeSeasonId}:${currentParent.id}`;
    if (recordedLoginRef.current === sessionKey) return;

    const storageKey = `avidity_login_ping_${sessionKey}`;
    try {
      const lastPing = Number(localStorage.getItem(storageKey) || 0);
      if (currentParent.activatedAt && Date.now() - lastPing < 60 * 60 * 1000) {
        recordedLoginRef.current = sessionKey;
        return;
      }
    } catch {
      // ignore storage errors
    }

    recordedLoginRef.current = sessionKey;
    const updates = { lastLoginAt: serverTimestamp() };
    if (!currentParent.activatedAt) {
      updates.activatedAt = serverTimestamp();
    }
    updateDoc(doc(db, 'seasons', activeSeasonId, 'parents', currentParent.id), updates)
      .then(() => {
        try {
          localStorage.setItem(storageKey, String(Date.now()));
        } catch {
          // ignore storage errors
        }
      })
      .catch(() => {});
  }, [activeSeasonId, currentParent?.id, currentParent?.email, currentParent?.activatedAt, userEmail]);
  const activeSeason = seasons.find((s) => s.id === activeSeasonId) || null;
  const carpoolPlayerIds = getCarpoolPlayerIdSet(players, parents);
  const poolGuestIds = new Set(players.filter((pl) => pl.isGuest).map((pl) => pl.id));
  const filterCarpoolRiders = (ids = [], practice = null) => {
    const inlineGuestIds = new Set((practice?.guestRiders || []).map((g) => g.id));
    return carpoolPlayerIds.size > 0
      ? ids.filter((id) => carpoolPlayerIds.has(id) || poolGuestIds.has(id) || inlineGuestIds.has(id))
      : [...ids];
  };

  // Transactional Practice Mutations
  async function updatePracticeTx(practiceId, mutator) {
    const ref = doc(db, 'seasons', activeSeasonId, 'practices', practiceId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Practice not found');
      const data = snap.data();
      const updated = mutator(structuredClone(data));
      if (updated) tx.update(ref, updated);
    });
  }

  async function toggleAttendance(practiceId, playerId) {
    await updatePracticeTx(practiceId, (p) => {
      const absent = new Set(p.absentPlayerIds || []);
      if (absent.has(playerId)) {
        absent.delete(playerId);
      } else {
        absent.add(playerId);
        ['to', 'from'].forEach((leg) => {
          (p.legs?.[leg] || []).forEach((car) => {
            car.riderIds = (car.riderIds || []).filter((id) => id !== playerId);
          });
        });
      }
      return {
        absentPlayerIds: [...absent],
        legs: p.legs || { to: [], from: [] },
      };
    });
  }

  async function offerToDrive(practiceId, direction, seatsTotal, parentDoc) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const isCarpoolKid =
        parentDoc.playerId &&
        (carpoolPlayerIds.size === 0 || carpoolPlayerIds.has(parentDoc.playerId));
      const isGoing = isCarpoolKid && !(p.absentPlayerIds || []).includes(parentDoc.playerId);

      const addLeg = (leg) => {
        const list = legs[leg] || [];
        const existing = list.find((c) => c.driverParentId === parentDoc.id);
        if (existing) {
          existing.riderIds = filterCarpoolRiders(existing.riderIds, p);
          existing.seatsTotal = Math.max(seatsTotal, existing.riderIds.length);
          legs[leg] = list;
          return;
        }
        if (parentDoc.playerId) {
          list.forEach((c) => {
            c.riderIds = filterCarpoolRiders(c.riderIds, p).filter(
              (id) => id !== parentDoc.playerId
            );
          });
        }
        list.push({
          id: `car_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          driverParentId: parentDoc.id,
          driverName: parentDoc.name,
          seatsTotal,
          riderIds: isGoing ? [parentDoc.playerId] : [],
          status: 'confirmed',
        });
        legs[leg] = list;
      };

      if (direction === 'both' || direction === 'to') addLeg('to');
      if (direction === 'both' || direction === 'from') addLeg('from');
      return { legs };
    });
  }

  async function dropDrive(practiceId, leg, carId) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      legs[leg] = (legs[leg] || []).filter((c) => c.id !== carId);
      return { legs };
    });
  }

  async function toggleNeedSub(practiceId, leg, carId) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const car = (legs[leg] || []).find((c) => c.id === carId);
      if (!car) return null;
      car.status = car.status === 'needs_sub' ? 'confirmed' : 'needs_sub';
      return { legs };
    });
  }

  async function updateCarSeats(practiceId, leg, carId, seatsTotal) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const car = (legs[leg] || []).find((c) => c.id === carId);
      if (!car) return null;
      const riders = filterCarpoolRiders(car.riderIds, p);
      const minSeats = Math.max(1, riders.length);
      car.seatsTotal = Math.min(7, Math.max(minSeats, Number(seatsTotal) || minSeats));
      return { legs };
    });
  }

  async function takeOverDrive(practiceId, leg, carId, parentDoc) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const car = (legs[leg] || []).find((c) => c.id === carId);
      if (!car) return null;
      car.riderIds = filterCarpoolRiders(car.riderIds, p);
      car.driverParentId = parentDoc.id;
      car.driverName = parentDoc.name;
      car.seatsTotal = Math.max(parentDoc.defaultSeats || 4, car.riderIds.length);
      car.status = 'confirmed';
      const isCarpoolKid =
        parentDoc.playerId &&
        (carpoolPlayerIds.size === 0 || carpoolPlayerIds.has(parentDoc.playerId));
      const isGoing = isCarpoolKid && !(p.absentPlayerIds || []).includes(parentDoc.playerId);
      if (
        isGoing &&
        !car.riderIds.includes(parentDoc.playerId) &&
        car.riderIds.length < car.seatsTotal
      ) {
        (legs[leg] || []).forEach((c) => {
          c.riderIds = filterCarpoolRiders(c.riderIds, p).filter(
            (id) => id !== parentDoc.playerId
          );
        });
        car.riderIds.push(parentDoc.playerId);
      }
      return { legs };
    });
  }

  async function joinCar(practiceId, leg, carId, playerId) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const car = (legs[leg] || []).find((c) => c.id === carId);
      if (!car) throw new Error('Car not found');
      car.riderIds = filterCarpoolRiders(car.riderIds, p);
      if (car.riderIds.length >= car.seatsTotal) {
        throw new Error('This car is already full');
      }
      (legs[leg] || []).forEach((c) => {
        c.riderIds = filterCarpoolRiders(c.riderIds, p).filter((id) => id !== playerId);
      });
      car.riderIds = [...car.riderIds, playerId];
      return { legs };
    });
  }

  async function joinBothWays(practiceId, driverParentId, playerId) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      ['to', 'from'].forEach((leg) => {
        const car = (legs[leg] || []).find((c) => c.driverParentId === driverParentId);
        if (!car) return;
        car.riderIds = filterCarpoolRiders(car.riderIds, p);
        if (car.status !== 'needs_sub' && car.riderIds.length < car.seatsTotal) {
          (legs[leg] || []).forEach((c) => {
            c.riderIds = filterCarpoolRiders(c.riderIds, p).filter((id) => id !== playerId);
          });
          car.riderIds = [...car.riderIds, playerId];
        }
      });
      return { legs };
    });
  }

  async function leaveCar(practiceId, leg, carId, playerId) {
    await updatePracticeTx(practiceId, (p) => {
      const legs = p.legs || { to: [], from: [] };
      const car = (legs[leg] || []).find((c) => c.id === carId);
      if (!car) return null;
      car.riderIds = (car.riderIds || []).filter((id) => id !== playerId);
      return { legs };
    });
  }

  async function togglePracticeGuest(practiceId, guestId, add = true) {
    await updatePracticeTx(practiceId, (p) => {
      const guestIds = new Set(Array.isArray(p.guestIds) ? p.guestIds : []);
      if (add) {
        if (guestIds.size >= 10 && !guestIds.has(guestId)) {
          throw new Error('Maximum 10 manual guests allowed per practice');
        }
        guestIds.add(guestId);
        return { guestIds: [...guestIds] };
      }
      guestIds.delete(guestId);
      const legs = p.legs || { to: [], from: [] };
      ['to', 'from'].forEach((leg) => {
        legs[leg] = (legs[leg] || []).map((car) => ({
          ...car,
          riderIds: (car.riderIds || []).filter((id) => id !== guestId),
        }));
      });
      return { guestIds: [...guestIds], legs };
    });
  }

  async function saveGuestPlayer({
    existingGuestId,
    guestName,
    guestDays = [],
    parentMode,
    linkedParentId = '',
    existingParentDocId = null,
    parentName = '',
    email = '',
    phone = '',
    address = '',
    canDrive = false,
    defaultSeats = 4,
  }) {
    if (!activeSeasonId) return;
    let finalGuestId = existingGuestId;
    const playerPayload = {
      name: guestName.trim(),
      isGuest: true,
      guestDays: Array.isArray(guestDays) ? guestDays : [],
      linkedParentId: parentMode === 'existing' ? linkedParentId : '',
    };

    if (finalGuestId) {
      await updateDoc(doc(db, 'seasons', activeSeasonId, 'players', finalGuestId), playerPayload);
    } else {
      const pRef = doc(collection(db, 'seasons', activeSeasonId, 'players'));
      finalGuestId = pRef.id;
      await setDoc(pRef, {
        ...playerPayload,
        createdAt: serverTimestamp(),
      });
    }

    if (parentMode === 'new' && email.trim()) {
      const cleanEmail = email.toLowerCase().trim();
      if (existingParentDocId && existingParentDocId !== cleanEmail) {
        await deleteDoc(doc(db, 'seasons', activeSeasonId, 'parents', existingParentDocId));
      }
      const parentRef = doc(db, 'seasons', activeSeasonId, 'parents', cleanEmail);
      const parentPayload = {
        name: parentName.trim(),
        email: cleanEmail,
        phone: (phone || '').trim(),
        address: (address || '').trim(),
        playerId: finalGuestId,
        defaultSeats: Number(defaultSeats) || 4,
        canDrive: Boolean(canDrive),
        role: 'parent',
      };
      if (existingParentDocId && existingParentDocId === cleanEmail) {
        await updateDoc(parentRef, parentPayload);
      } else {
        await setDoc(parentRef, {
          ...parentPayload,
          createdAt: serverTimestamp(),
        });
      }
    } else if (parentMode === 'existing' && existingParentDocId) {
      await deleteDoc(doc(db, 'seasons', activeSeasonId, 'parents', existingParentDocId));
    }
  }

  async function deleteGuestPlayer(guestId, ownParentId = null) {
    if (!activeSeasonId || !guestId) return;
    await deleteDoc(doc(db, 'seasons', activeSeasonId, 'players', guestId));
    if (ownParentId) {
      await deleteDoc(doc(db, 'seasons', activeSeasonId, 'parents', ownParentId));
    }
  }

  async function addGuestRider(practiceId, name, authorParent, fallbackEmail = '') {
    const trimmed = (name || '').trim();
    if (!trimmed) return;
    await updatePracticeTx(practiceId, (p) => {
      const existing = Array.isArray(p.guestRiders) ? [...p.guestRiders] : [];
      if (existing.length >= 10) {
        throw new Error('Maximum 10 guest riders allowed for a practice');
      }
      existing.push({
        id: `guest_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        addedByParentId: authorParent?.id || '',
        addedByName: (authorParent?.name || fallbackEmail || '').trim(),
      });
      return { guestRiders: existing };
    });
  }

  async function removeGuestRider(practiceId, guestId) {
    await updatePracticeTx(practiceId, (p) => {
      const guestRiders = (Array.isArray(p.guestRiders) ? p.guestRiders : []).filter(
        (g) => g.id !== guestId
      );
      const legs = p.legs || { to: [], from: [] };
      ['to', 'from'].forEach((leg) => {
        legs[leg] = (legs[leg] || []).map((car) => ({
          ...car,
          riderIds: (car.riderIds || []).filter((id) => id !== guestId),
        }));
      });
      return { guestRiders, legs };
    });
  }

  async function addPracticeNote(
    practiceId,
    text,
    authorParent,
    fallbackEmail = '',
    teamWide = false
  ) {
    const trimmed = (text || '').trim();
    if (!trimmed) return;
    await updatePracticeTx(practiceId, (p) => {
      const existing = Array.isArray(p.notesList) ? [...p.notesList] : [];
      if (existing.length === 0 && p.notes && p.notes.trim()) {
        existing.push({
          id: `note_legacy_${Date.now()}`,
          text: p.notes.trim(),
          authorName: p.notesAuthor || '',
          authorId: '',
        });
      }
      const nextNote = {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        authorName: (authorParent?.name || fallbackEmail || '').trim(),
        authorId: authorParent?.id || '',
      };
      if (teamWide) nextNote.teamWide = true;
      existing.push(nextNote);
      return { notesList: existing, notes: '', notesAuthor: '' };
    });
  }

  async function togglePracticeNoteTeamWide(practiceId, noteId) {
    await updatePracticeTx(practiceId, (p) => {
      if (noteId === 'legacy' && p.notes && p.notes.trim()) {
        return {
          notesList: [
            {
              id: `note_legacy_${Date.now()}`,
              text: p.notes.trim(),
              authorName: p.notesAuthor || '',
              authorId: '',
              teamWide: true,
            },
          ],
          notes: '',
          notesAuthor: '',
        };
      }
      const next = (Array.isArray(p.notesList) ? p.notesList : []).map((n) =>
        n.id === noteId ? { ...n, teamWide: !n.teamWide } : n
      );
      return { notesList: next };
    });
  }

  async function deletePracticeNote(practiceId, noteId) {
    await updatePracticeTx(practiceId, (p) => {
      if (noteId === 'legacy') {
        return { notes: '', notesAuthor: '' };
      }
      const next = (Array.isArray(p.notesList) ? p.notesList : []).filter(
        (n) => n.id !== noteId
      );
      return { notesList: next };
    });
  }

  async function updatePracticeDetails(
    practiceId,
    { isoDate, timeLabel, location, address, status, carpoolMode }
  ) {
    if (!activeSeasonId) return;
    await updateDoc(doc(db, 'seasons', activeSeasonId, 'practices', practiceId), {
      isoDate: isoDate.trim(),
      timeLabel: timeLabel.trim(),
      location: location.trim(),
      address: (address || '').trim(),
      status: status || 'scheduled',
      carpoolMode: carpoolMode || 'both',
      updatedAt: serverTimestamp(),
    });
  }

  async function deletePractice(practiceId) {
    if (!activeSeasonId) return;
    await deleteDoc(doc(db, 'seasons', activeSeasonId, 'practices', practiceId));
  }

  // Admin: Roster & Season Actions
  async function savePlayerAndParent({
    existingParentId,
    parentName,
    email,
    phone = '',
    address = '',
    playerId,
    newPlayerName,
    defaultSeats,
    canDrive,
    role,
  }) {
    const cleanEmail = email.toLowerCase().trim();
    let finalPlayerId = playerId;

    if (!finalPlayerId && newPlayerName?.trim()) {
      const pRef = doc(collection(db, 'seasons', activeSeasonId, 'players'));
      finalPlayerId = pRef.id;
      await setDoc(pRef, {
        name: newPlayerName.trim(),
        createdAt: serverTimestamp(),
      });
    }

    if (existingParentId && existingParentId !== cleanEmail) {
      await deleteDoc(doc(db, 'seasons', activeSeasonId, 'parents', existingParentId));
    }

    const parentRef = doc(db, 'seasons', activeSeasonId, 'parents', cleanEmail);
    const parentPayload = {
      name: parentName.trim(),
      email: cleanEmail,
      phone: (phone || '').trim(),
      address: (address || '').trim(),
      playerId: finalPlayerId || '',
      defaultSeats: Number(defaultSeats) || 4,
      canDrive: Boolean(canDrive),
      role: role === 'admin' ? 'admin' : 'parent',
    };

    if (existingParentId && existingParentId === cleanEmail) {
      await updateDoc(parentRef, parentPayload);
    } else {
      await setDoc(parentRef, {
        ...parentPayload,
        createdAt: serverTimestamp(),
      });
    }
  }

  async function updateMyProfile({ phone = '', address = '', defaultSeats, pushEnabled }) {
    if (!activeSeasonId || !currentParent?.id) return;
    const parentRef = doc(db, 'seasons', activeSeasonId, 'parents', currentParent.id);
    const updates = {
      phone: phone.trim(),
      address: address.trim(),
    };
    if (defaultSeats !== undefined) {
      updates.defaultSeats = Number(defaultSeats) || 4;
    }
    if (pushEnabled !== undefined) {
      updates.pushEnabled = Boolean(pushEnabled);
    }
    await updateDoc(parentRef, updates);
  }

  async function registerPushToken(token) {
    if (!activeSeasonId || !currentParent?.id || !token) return;
    const parentRef = doc(db, 'seasons', activeSeasonId, 'parents', currentParent.id);
    await updateDoc(parentRef, {
      pushEnabled: true,
      fcmTokens: arrayUnion(token),
    });
  }

  async function updateSeasonNotifications({ needsSubEnabled, nightBeforeEnabled }) {
    if (!activeSeasonId) return;
    await updateDoc(doc(db, 'seasons', activeSeasonId), {
      notifications: {
        needsSubEnabled: Boolean(needsSubEnabled),
        nightBeforeEnabled: Boolean(nightBeforeEnabled),
      },
    });
  }

  async function updatePlayerName(playerId, name, jerseyNumber = '') {
    await updateDoc(doc(db, 'seasons', activeSeasonId, 'players', playerId), {
      name: name.trim(),
      jerseyNumber: String(jerseyNumber || '').trim(),
    });
  }

  async function togglePlayerCarpool(playerId, inCarpool) {
    if (!activeSeasonId || !playerId) return;
    await updateDoc(doc(db, 'seasons', activeSeasonId, 'players', playerId), {
      inCarpool: Boolean(inCarpool),
    });
  }

  async function upsertPlayerOnly({ name, jerseyNumber = '' }) {
    if (!activeSeasonId) return;
    const cleanName = name.trim();
    const cleanJersey = String(jerseyNumber || '').trim();
    const lower = cleanName.toLowerCase();
    const existing = players.find((pl) => {
      const ex = (pl.name || '').trim().toLowerCase();
      return ex === lower || lower.startsWith(ex + ' ') || ex.slice(0, 4) === lower.slice(0, 4);
    });
    if (existing) {
      await updateDoc(doc(db, 'seasons', activeSeasonId, 'players', existing.id), {
        name: cleanName,
        jerseyNumber: cleanJersey,
      });
    } else {
      const pRef = doc(collection(db, 'seasons', activeSeasonId, 'players'));
      await setDoc(pRef, {
        name: cleanName,
        jerseyNumber: cleanJersey,
        createdAt: serverTimestamp(),
      });
    }
  }

  async function removeParent(parentId) {
    await deleteDoc(doc(db, 'seasons', activeSeasonId, 'parents', parentId));
  }

  async function createSeason({
    seasonId,
    clubName,
    teamName,
    label,
    carryOverPlayerIds = [],
    sourcePlayers = [],
    sourceParents = [],
  }) {
    await setDoc(doc(db, 'seasons', seasonId), {
      clubName: clubName.trim(),
      teamName: teamName.trim(),
      label: label.trim(),
      status: 'active',
      createdAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    const idSet = new Set(carryOverPlayerIds);

    sourcePlayers
      .filter((pl) => idSet.has(pl.id))
      .forEach((pl) => {
        batch.set(doc(db, 'seasons', seasonId, 'players', pl.id), {
          name: pl.name,
          jerseyNumber: pl.jerseyNumber || '',
          createdAt: serverTimestamp(),
        });
      });

    sourceParents
      .filter((pr) => idSet.has(pr.playerId) || pr.role === 'admin')
      .forEach((pr) => {
        batch.set(doc(db, 'seasons', seasonId, 'parents', pr.id), {
          name: pr.name,
          email: pr.email,
          phone: pr.phone || '',
          address: pr.address || '',
          playerId: idSet.has(pr.playerId) ? pr.playerId : '',
          defaultSeats: pr.defaultSeats || 4,
          canDrive: pr.canDrive !== false,
          role: pr.role || 'parent',
          createdAt: serverTimestamp(),
        });
      });

    await batch.commit();
    setActiveSeasonId(seasonId);
  }

  async function createPractice({
    isoDate,
    timeLabel,
    location,
    address = '',
    carpoolMode = 'both',
  }) {
    if (!activeSeasonId) return;
    const existingIds = new Set(practices.map((p) => p.id));
    const practiceId = existingIds.has(isoDate)
      ? `${isoDate}-${Date.now().toString(36)}`
      : isoDate;
    await setDoc(doc(db, 'seasons', activeSeasonId, 'practices', practiceId), {
      isoDate,
      timeLabel: timeLabel.trim(),
      location: location.trim(),
      address: address.trim(),
      status: 'scheduled',
      carpoolMode: carpoolMode || 'both',
      absentPlayerIds: [],
      legs: { to: [], from: [] },
      createdAt: serverTimestamp(),
    });
  }

  async function batchCreatePractices(practiceList) {
    const existingIds = new Set(practices.map((p) => p.id));
    const batch = writeBatch(db);
    let added = 0;
    practiceList.forEach(({ id, ...rest }) => {
      if (existingIds.has(id)) return;
      batch.set(doc(db, 'seasons', activeSeasonId, 'practices', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
      added += 1;
    });
    if (added > 0) {
      await batch.commit();
    }
  }

  async function saveTournament({ existingId, name, dateLabel, sortDate, location, address = '', notes = '' }) {
    if (!activeSeasonId) return;
    const payload = {
      name: name.trim(),
      dateLabel: dateLabel.trim(),
      sortDate: sortDate.trim(),
      location: location.trim(),
      address: address.trim(),
      notes: notes.trim(),
    };
    if (existingId) {
      await updateDoc(
        doc(db, 'seasons', activeSeasonId, 'tournaments', existingId),
        payload
      );
    } else {
      const ref = doc(collection(db, 'seasons', activeSeasonId, 'tournaments'));
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  }

  async function deleteTournament(tournamentId) {
    if (!activeSeasonId) return;
    await deleteDoc(doc(db, 'seasons', activeSeasonId, 'tournaments', tournamentId));
  }

  async function batchCreateTournaments(list) {
    if (!activeSeasonId) return;
    const batch = writeBatch(db);
    list.forEach((t) => {
      const existing = tournaments.find(
        (ex) =>
          ex.sortDate === t.sortDate ||
          (ex.name || '').trim().toLowerCase() === (t.name || '').trim().toLowerCase() ||
          ((ex.name || '').toLowerCase().includes('nationals') &&
            (t.name || '').toLowerCase().includes('nationals'))
      );
      if (existing) {
        const ref = doc(db, 'seasons', activeSeasonId, 'tournaments', existing.id);
        batch.update(ref, {
          name: t.name,
          dateLabel: t.dateLabel,
          sortDate: t.sortDate,
          location: t.location || '',
          address: t.address || '',
          notes: t.notes || '',
        });
      } else {
        const ref = doc(collection(db, 'seasons', activeSeasonId, 'tournaments'));
        batch.set(ref, {
          name: t.name,
          dateLabel: t.dateLabel,
          sortDate: t.sortDate,
          location: t.location || '',
          address: t.address || '',
          notes: t.notes || '',
          createdAt: serverTimestamp(),
        });
      }
    });
    await batch.commit();
  }

  return {
    seasons,
    activeSeason,
    activeSeasonId,
    setActiveSeasonId,
    players,
    parents,
    practices,
    tournaments,
    notifications,
    currentParent,
    isAdmin,
    loading:
      loading ||
      (Boolean(userEmail) && (!adminCheckDone || (Boolean(activeSeasonId) && !parentsLoaded))),
    toggleAttendance,
    offerToDrive,
    dropDrive,
    toggleNeedSub,
    updateCarSeats,
    takeOverDrive,
    joinCar,
    joinBothWays,
    leaveCar,
    togglePracticeGuest,
    saveGuestPlayer,
    deleteGuestPlayer,
    addGuestRider,
    removeGuestRider,
    addPracticeNote,
    togglePracticeNoteTeamWide,
    deletePracticeNote,
    updatePracticeDetails,
    deletePractice,
    savePlayerAndParent,
    updateMyProfile,
    registerPushToken,
    updateSeasonNotifications,
    updatePlayerName,
    togglePlayerCarpool,
    upsertPlayerOnly,
    removeParent,
    createSeason,
    createPractice,
    batchCreatePractices,
    saveTournament,
    deleteTournament,
    batchCreateTournaments,
  };
}
