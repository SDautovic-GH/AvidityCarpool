import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUp, Bell, Eye, BookOpen, Calendar, CalendarPlus, Car, ChevronDown, LayoutGrid, List, LogOut, MoreHorizontal, Plus, Settings, Trophy, Users, WifiOff } from 'lucide-react';
import {
  auth,
  isFirebaseConfigured,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signOut,
} from './firebase';
import { useCarpoolData } from './hooks/useCarpoolData';
import { useActiveScrollCards } from './hooks/useActiveScrollCard';
import AuthScreen from './components/AuthScreen';
import PracticeCard from './components/PracticeCard';
import PracticeQuickScan from './components/PracticeQuickScan';
import DriveModal from './components/DriveModal';
import AssignModal from './components/AssignModal';
import StopsModal from './components/StopsModal';
import AdminRoster from './components/AdminRoster';
import AdminSeasonModal from './components/AdminSeasonModal';
import AddPracticeModal from './components/AddPracticeModal';
import UserGuideModal from './components/UserGuideModal';
import TournamentsView from './components/TournamentsView';
import PushOptInBanner from './components/PushOptInBanner';
import NotificationsModal from './components/NotificationsModal';
import DisplaySettingsModal, {
  TEXT_SCALE_OPTIONS,
  THEME_OPTIONS,
  ZOOM_MAX,
  ZOOM_MIN,
} from './components/DisplaySettingsModal';
import { getPreferredMapsApp, setPreferredMapsApp } from './utils/maps';
import { requestPushToken } from './utils/push';
import { exportMyDrivesIcs } from './utils/calendar';
import {
  getCarpoolPlayerIdSet,
  getEffectivePlayers,
  getLegSummary,
  getPracticeCarpoolLegs,
  getShortPlayerNames,
} from './utils/schedule';

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured);
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const [tab, setTab] = useState(() => {
    try {
      const saved = sessionStorage.getItem('avidity_tab');
      return ['all', 'my-drives', 'tournaments', 'roster'].includes(saved) ? saved : 'all';
    } catch {
      return 'all';
    }
  }); // 'all' | 'my-drives' | 'tournaments' | 'roster'

  useEffect(() => {
    try {
      sessionStorage.setItem('avidity_tab', tab);
    } catch {
      // ignore storage errors
    }
  }, [tab]);
  const [onlyNeedsDriver, setOnlyNeedsDriver] = useState(false);
  const [monthFilter, setMonthFilter] = useState('all');
  const [viewMode, setViewMode] = useState(() => {
    try {
      const saved = localStorage.getItem('avidity_practices_view');
      return saved === 'scan' ? 'scan' : 'cards';
    } catch {
      return 'cards';
    }
  }); // 'cards' | 'scan'

  useEffect(() => {
    try {
      localStorage.setItem('avidity_practices_view', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [previewMode, setPreviewMode] = useState(() => {
    try {
      const saved = sessionStorage.getItem('avidity_parent_preview');
      if (saved === 'non-carpool') return 'non-carpool';
      if (saved === 'carpool' || saved === '1') return 'carpool';
      return 'none';
    } catch {
      return 'none';
    }
  }); // 'none' | 'carpool' | 'non-carpool'

  useEffect(() => {
    try {
      sessionStorage.setItem('avidity_parent_preview', previewMode);
    } catch {
      // ignore storage errors
    }
  }, [previewMode]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = React.useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);
  const [zoomPct, setZoomPct] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('avidity_zoom_pct'));
      return saved >= ZOOM_MIN && saved <= ZOOM_MAX ? saved : 100;
    } catch {
      return 100;
    }
  });

  const [textScaleKey, setTextScaleKey] = useState(() => {
    try {
      const saved = localStorage.getItem('avidity_text_scale');
      return TEXT_SCALE_OPTIONS.some((o) => o.key === saved) ? saved : 'default';
    } catch {
      return 'default';
    }
  });

  useEffect(() => {
    document.documentElement.style.fontSize = `${zoomPct}%`;
    document.documentElement.style.setProperty('--app-zoom', String(zoomPct / 100));
    try {
      localStorage.setItem('avidity_zoom_pct', String(zoomPct));
    } catch {
      // ignore storage errors
    }
  }, [zoomPct]);

  useEffect(() => {
    const opt =
      TEXT_SCALE_OPTIONS.find((o) => o.key === textScaleKey) ||
      TEXT_SCALE_OPTIONS[0];
    document.documentElement.style.setProperty('--text-scale', String(opt.value));
    document.documentElement.style.setProperty('--title-scale', String(opt.value));
    try {
      localStorage.setItem('avidity_text_scale', textScaleKey);
    } catch {
      // ignore storage errors
    }
  }, [textScaleKey]);

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('avidity_theme_mode');
      return THEME_OPTIONS.some((o) => o.key === saved) ? saved : 'system';
    } catch {
      return 'system';
    }
  });

  useEffect(() => {
    if (themeMode === 'light' || themeMode === 'dark') {
      document.documentElement.setAttribute('data-theme', themeMode);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem('avidity_theme_mode', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  const [mapsApp, setMapsApp] = useState(() => getPreferredMapsApp());

  useEffect(() => {
    setPreferredMapsApp(mapsApp);
  }, [mapsApp]);
  const [driveModal, setDriveModal] = useState(null); // { practiceId, defaultDirection }
  const [assignModal, setAssignModal] = useState(null); // { practiceId, leg, playerId }
  const [stopsModal, setStopsModal] = useState(null); // { practiceId, leg, carId }
  const [seasonModalOpen, setSeasonModalOpen] = useState(false);
  const [addPracticeModalOpen, setAddPracticeModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [displayModalOpen, setDisplayModalOpen] = useState(false);
  const [notifLastReadMs, setNotifLastReadMs] = useState(0);
  const [toast, setToast] = useState(null);

  const hasModalOpen = Boolean(
    driveModal ||
      assignModal ||
      stopsModal ||
      seasonModalOpen ||
      addPracticeModalOpen ||
      guideModalOpen ||
      notifModalOpen ||
      displayModalOpen
  );
  const hasModalOpenRef = React.useRef(hasModalOpen);
  hasModalOpenRef.current = hasModalOpen;
  const [activeWrites, setActiveWrites] = useState(0);
  const activeWritesRef = React.useRef(0);
  const pendingBuildIdRef = React.useRef(null);

  useEffect(() => {
    if (import.meta.env.DEV) return;
    // Strip one-time cache-bust param after reload so the address bar stays clean.
    const curUrl = new URL(window.location.href);
    if (curUrl.searchParams.has('_v')) {
      curUrl.searchParams.delete('_v');
      window.history.replaceState({}, '', curUrl.toString());
    }

    const applyReload = (remoteId) => {
      try {
        if (sessionStorage.getItem('avidity_reloaded_for_build') === remoteId) return;
        sessionStorage.setItem('avidity_reloaded_for_build', remoteId);
      } catch {
        // ignore storage errors
      }
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('_v', remoteId);
      window.location.replace(nextUrl.toString());
    };

    const checkForUpdate = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const remoteId = data?.buildId;
        if (!remoteId || remoteId === __APP_BUILD_ID__) return;
        if (hasModalOpenRef.current || activeWritesRef.current > 0) {
          pendingBuildIdRef.current = remoteId;
          return;
        }
        applyReload(remoteId);
      } catch {
        // ignore transient network errors
      }
    };

    checkForUpdate();
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };
    const onResume = () => checkForUpdate();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onResume);
    window.addEventListener('pageshow', onResume);
    const intervalId = setInterval(checkForUpdate, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onResume);
      window.removeEventListener('pageshow', onResume);
      clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    if (!hasModalOpen && activeWrites === 0 && pendingBuildIdRef.current) {
      const remoteId = pendingBuildIdRef.current;
      pendingBuildIdRef.current = null;
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('_v', remoteId);
      window.location.replace(nextUrl.toString());
    }
  }, [hasModalOpen, activeWrites]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const showToast = (msg) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const {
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
    loading,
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
  } = useCarpoolData(user);
  const effectiveIsAdmin = isAdmin && previewMode === 'none';

  const handleEnablePushOnDevice = async () => {
    try {
      const token = await requestPushToken();
      await registerPushToken(token);
      showToast('Push alerts enabled on this device');
      return true;
    } catch (err) {
      showToast(err?.message || 'Could not enable push alerts');
      return false;
    }
  };

  const notifStorageKey =
    activeSeasonId && user?.email
      ? `avidity_notif_read_${activeSeasonId}_${user.email.toLowerCase()}`
      : '';

  useEffect(() => {
    if (!notifStorageKey) {
      setNotifLastReadMs(0);
      return;
    }
    try {
      setNotifLastReadMs(Number(localStorage.getItem(notifStorageKey) || 0));
    } catch {
      setNotifLastReadMs(0);
    }
  }, [notifStorageKey]);

  const unreadNotifCount = useMemo(
    () =>
      notifications.filter((n) => (n.createdAt?.toMillis?.() || 0) > notifLastReadMs).length,
    [notifications, notifLastReadMs]
  );

  const openNotificationsInbox = () => {
    setNotifModalOpen(true);
  };

  const closeNotificationsInbox = () => {
    setNotifModalOpen(false);
    const latestMs = Math.max(
      Date.now(),
      ...notifications.map((n) => n.createdAt?.toMillis?.() || 0)
    );
    setNotifLastReadMs(latestMs);
    if (notifStorageKey) {
      try {
        localStorage.setItem(notifStorageKey, String(latestMs));
      } catch {
        // ignore storage errors
      }
    }
  };

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const carpoolPlayerIdSet = useMemo(
    () => getCarpoolPlayerIdSet(players, parents),
    [players, parents]
  );

  const carpoolPlayers = useMemo(
    () => players.filter((pl) => carpoolPlayerIdSet.has(pl.id)),
    [players, carpoolPlayerIdSet]
  );

  const isCarpoolMember =
    previewMode === 'non-carpool'
      ? false
      : previewMode === 'carpool'
        ? true
        : effectiveIsAdmin || Boolean(currentParent?.playerId && carpoolPlayerIdSet.has(currentParent.playerId));

  useEffect(() => {
    if (!isCarpoolMember) {
      if (tab === 'my-drives') setTab('all');
      if (onlyNeedsDriver) setOnlyNeedsDriver(false);
    }
  }, [isCarpoolMember, tab, onlyNeedsDriver]);

  const carpoolParents = useMemo(() => {
    const ids = new Set(carpoolPlayers.map((pl) => pl.id));
    return parents.filter((p) => ids.has(p.playerId));
  }, [carpoolPlayers, parents]);

  const practiceNeedsDriver = (p) => {
    if (p.status === 'cancelled') return false;
    const effPlayers = getEffectivePlayers(p, carpoolPlayers, players);
    const { toEnabled, fromEnabled } = getPracticeCarpoolLegs(p);
    const toSum = toEnabled ? getLegSummary(p, 'to', effPlayers) : null;
    const fromSum = fromEnabled ? getLegSummary(p, 'from', effPlayers) : null;
    return (toSum && toSum.tone !== 'success') || (fromSum && fromSum.tone !== 'success');
  };

  const needsDriverCount = useMemo(() => {
    if (monthFilter === 'past') return 0;
    return practices.filter((p) => {
      if (p.isoDate < todayIso) return false;
      if (monthFilter !== 'all' && !(p.isoDate || '').startsWith(monthFilter)) return false;
      return practiceNeedsDriver(p);
    }).length;
  }, [practices, carpoolPlayers, todayIso, monthFilter]);

  const myPlayerId = currentParent?.playerId || '';

  const upcomingMonthOptions = useMemo(() => {
    const counts = new Map();
    practices.forEach((p) => {
      if (p.isoDate < todayIso) return;
      const ym = (p.isoDate || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      counts.set(ym, (counts.get(ym) || 0) + 1);
    });
    return [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ym, count]) => {
        const [y, m] = ym.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        });
        return { key: ym, label, count };
      });
  }, [practices, todayIso]);

  const visiblePractices = useMemo(() => {
    const myParentId = currentParent?.id || '';
    if (tab === 'all' && monthFilter === 'past') {
      return practices.filter((p) => p.isoDate < todayIso).reverse();
    }

    let list = practices.filter((p) => p.isoDate >= todayIso);

    if (tab === 'my-drives') {
      list = list.filter(
        (p) =>
          p.status !== 'cancelled' &&
          ((p.legs?.to || []).some((c) => c.driverParentId === myParentId) ||
            (p.legs?.from || []).some((c) => c.driverParentId === myParentId))
      );
    } else if (tab === 'all') {
      if (monthFilter !== 'all') {
        list = list.filter((p) => (p.isoDate || '').startsWith(monthFilter));
      }
      if (onlyNeedsDriver) {
        list = list.filter((p) => practiceNeedsDriver(p));
      }
    }

    return list;
  }, [practices, tab, currentParent, todayIso, onlyNeedsDriver, monthFilter, carpoolPlayers]);

  const pastCount = useMemo(
    () => practices.filter((p) => p.isoDate < todayIso).length,
    [practices, todayIso]
  );

  const firstUpcomingId = useMemo(
    () =>
      practices.find((p) => p.isoDate >= todayIso && p.status !== 'cancelled')?.id || null,
    [practices, todayIso]
  );

  const activePracticeCardIds = useActiveScrollCards(
    visiblePractices.map((p) => p.id),
    firstUpcomingId || visiblePractices[0]?.id || null,
    (tab === 'all' || tab === 'my-drives') && viewMode === 'cards'
  );

  const shortPlayerNames = useMemo(() => getShortPlayerNames(players), [players]);

  const runAction = async (fn, successMsg) => {
    activeWritesRef.current += 1;
    setActiveWrites((c) => c + 1);
    try {
      await fn();
      if (successMsg) showToast(successMsg);
    } catch (err) {
      showToast(err?.message || 'Something went wrong');
    } finally {
      activeWritesRef.current = Math.max(0, activeWritesRef.current - 1);
      setActiveWrites((c) => Math.max(0, c - 1));
    }
  };

  if (!isFirebaseConfigured || !authReady) {
    if (!isFirebaseConfigured) return <AuthScreen />;
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (!loading && !currentParent && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
          <h1 className="text-lg font-bold text-slate-100">Access Pending</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Signed in as <strong>{user.email}</strong>, but this email isn&apos;t on the
            active team roster yet. Ask your team admin to add you, or check back once the
            roster is published.
          </p>
          <button
            onClick={() => signOut(auth)}
            className="btn-secondary text-sm px-3.5 py-1 min-h-[32px]"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const myPlayer = players.find((pl) => pl.id === currentParent?.playerId);
  const myPlayerShortName = myPlayer ? shortPlayerNames[myPlayer.id] || myPlayer.name : '';
  const activeDrivePractice = driveModal
    ? practices.find((p) => p.id === driveModal.practiceId)
    : null;
  const activeAssignPractice = assignModal
    ? practices.find((p) => p.id === assignModal.practiceId)
    : null;
  const activeAssignPlayer = assignModal
    ? getEffectivePlayers(activeAssignPractice, players, players).find(
        (pl) => pl.id === assignModal.playerId
      )
    : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-28 overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 pt-[env(safe-area-inset-top)]">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left text-inherit cursor-pointer focus:outline-none"
          >
            <img
              src="/volleyball.svg?v=4"
              alt="Avidity Carpool"
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight truncate text-slate-100">
                  {activeSeason
                    ? `${activeSeason.clubName} ${activeSeason.teamName}`
                    : 'Avidity Carpool'}
                </h1>
                {activeSeason?.label && (
                  <span className="hidden sm:inline-flex shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 whitespace-nowrap">
                    {activeSeason.label}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                {currentParent?.name || user.email}
                {myPlayerShortName ? ` · ${myPlayerShortName}'s parent` : ''}
              </p>
            </div>
          </button>

          <div className="relative flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-2">
              {seasons.length > 1 && (
                <select
                  value={activeSeasonId || ''}
                  onChange={(e) => setActiveSeasonId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.teamName} ({s.label})
                    </option>
                  ))}
                </select>
              )}
              {isCarpoolMember && (
                <button
                  type="button"
                  onClick={openNotificationsInbox}
                  className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 transition whitespace-nowrap cursor-pointer"
                  title="Recent Alerts"
                  aria-label="Recent Alerts"
                >
                  <Bell className="w-3.5 h-3.5 text-blue-400" />
                  <span>Alerts</span>
                  {unreadNotifCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[var(--btn-primary-bg)] text-white tabular-nums">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>
              )}
              {isAdmin && (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewMode((m) => (m === 'none' ? 'carpool' : 'none'))
                  }
                  className={`inline-flex items-center justify-center gap-1.5 ${
                    previewMode !== 'none' ? 'px-3 py-1.5' : 'w-9 h-9'
                  } rounded-full text-sm font-semibold border transition whitespace-nowrap cursor-pointer ${
                    previewMode !== 'none'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 hover:bg-amber-500/25'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                  }`}
                  title={
                    previewMode !== 'none'
                      ? 'Exit Preview back to Admin Mode'
                      : 'Preview app as a Carpool or Non-Carpool parent'
                  }
                  aria-label={previewMode !== 'none' ? 'Exit Parent View' : 'Parent View'}
                >
                  <Eye className="w-4 h-4" />
                  {previewMode !== 'none' && <span>Admin Mode</span>}
                </button>
              )}
              <button
                type="button"
                onClick={() => setGuideModalOpen(true)}
                className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-slate-100 transition cursor-pointer"
                title="User Guide"
                aria-label="User Guide"
              >
                <svg
                  className="w-4 h-4 text-blue-400"
                  viewBox="5 5 14 14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                  <path d="M12 17h.01" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setDisplayModalOpen(true)}
                className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 hover:text-slate-100 transition cursor-pointer"
                title="Settings (Appearance, Maps, Alerts, Guide & Sign Out)"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4 text-blue-400" />
              </button>
            </div>

            {isCarpoolMember && (
              <button
                type="button"
                onClick={openNotificationsInbox}
                className="relative sm:hidden w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 flex items-center justify-center text-slate-300 transition"
                aria-label="Recent Alerts"
                title="Recent Alerts"
              >
                <Bell className="w-4 h-4 text-blue-400" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-blue-500 ring-2 ring-slate-950" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="sm:hidden w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 transition"
              aria-label="User Guide"
              title="User Guide"
            >
              <svg
                className="w-4 h-4 text-blue-400"
                viewBox="5 5 14 14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <path d="M12 17h.01" />
              </svg>
            </button>

            <div ref={menuContainerRef} className="relative sm:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                className="w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 flex items-center justify-center text-slate-300 transition"
                aria-label="Menu"
                aria-expanded={menuOpen}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-10 z-50 w-60 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-800 shadow-2xl overflow-hidden divide-y divide-slate-800/80">
                  {seasons.length > 1 ? (
                    <div className="px-3.5 py-2.5">
                      <select
                        value={activeSeasonId || ''}
                        onChange={(e) => {
                          setActiveSeasonId(e.target.value);
                          setMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200"
                      >
                        {seasons.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.teamName} ({s.label})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    activeSeason?.label && (
                      <div className="px-3.5 py-2 text-[12px] font-semibold text-slate-400">
                        {activeSeason.label}
                      </div>
                    )
                  )}

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setDisplayModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[15px] font-medium text-slate-100 hover:bg-slate-800/70 transition whitespace-nowrap text-left"
                    >
                      <Settings className="w-4 h-4 text-blue-400 shrink-0" />
                      <span>Settings</span>
                    </button>
                  </div>

                  {isAdmin && (
                    <div className="py-1">
                      {previewMode !== 'none' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewMode('none');
                            setMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[15px] font-semibold text-amber-300 hover:bg-amber-500/15 transition whitespace-nowrap text-left"
                        >
                          <Eye className="w-4 h-4 shrink-0" />
                          <span>Back to Admin Mode</span>
                        </button>
                      ) : (
                        <>
                          <div className="px-3.5 pt-1.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            Preview As
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewMode('carpool');
                              setMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[15px] font-medium text-slate-200 hover:bg-slate-800/70 transition whitespace-nowrap text-left"
                          >
                            <Eye className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>Carpool Parent</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewMode('non-carpool');
                              setMenuOpen(false);
                            }}
                            className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[15px] font-medium text-slate-200 hover:bg-slate-800/70 transition whitespace-nowrap text-left"
                          >
                            <Eye className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>Non-Carpool Parent</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        signOut(auth);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-[15px] font-medium text-rose-400 hover:bg-rose-500/10 transition whitespace-nowrap text-left"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="hidden sm:flex max-w-4xl mx-auto px-4 items-center justify-center">
          {(() => {
            const myParentId = currentParent?.id || '';
            const upcomingCount = practices.filter(
              (p) => p.isoDate >= todayIso && p.status !== 'cancelled'
            ).length;
            const myDrivesCount = practices.filter(
              (p) =>
                p.isoDate >= todayIso &&
                p.status !== 'cancelled' &&
                ((p.legs?.to || []).some((c) => c.driverParentId === myParentId) ||
                  (p.legs?.from || []).some((c) => c.driverParentId === myParentId))
            ).length;
            const tabs = [
              { id: 'all', label: 'Practices', count: upcomingCount },
              ...(isCarpoolMember
                ? [{ id: 'my-drives', label: 'My Drives', count: myDrivesCount }]
                : []),
              { id: 'tournaments', label: 'Events', count: tournaments.length },
              { id: 'roster', label: 'Team', count: 0 },
            ];
            return (
              <div className="flex items-center justify-center gap-7">
                {tabs.map(({ id, label, count }) => (
                  <button
                    key={id}
                    onClick={() => {
                      if (tab === id) {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else {
                        setTab(id);
                      }
                    }}
                    className={`inline-flex items-baseline gap-1.5 py-2.5 text-[15px] whitespace-nowrap shrink-0 transition-colors ${
                      tab === id
                        ? 'text-slate-100 font-bold'
                        : 'text-slate-400 hover:text-slate-200 font-semibold'
                    }`}
                  >
                    <span
                      className={`pb-0.5 border-b-2 ${
                        tab === id ? 'border-blue-500' : 'border-transparent'
                      }`}
                    >
                      {label}
                    </span>
                    {count > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none tabular-nums ${
                          tab === id
                            ? 'bg-slate-800 text-slate-100'
                            : 'bg-slate-900 text-slate-400'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            );
          })()}
        </div>
      </header>

      <main className="w-full max-w-4xl mx-auto px-2 sm:px-4 pt-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pb-10 space-y-3">
        {isAdmin && previewMode !== 'none' && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-amber-300 min-w-0">
              <Eye className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">
                {previewMode === 'non-carpool'
                  ? 'Viewing as Non-Carpool parent'
                  : 'Viewing as Carpool parent'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setPreviewMode((m) => (m === 'carpool' ? 'non-carpool' : 'carpool'))
                }
                className="btn-secondary text-xs px-3 py-1 min-h-[30px] shrink-0"
              >
                {previewMode === 'non-carpool' ? 'Switch to Carpool' : 'Switch to Non-Carpool'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('none')}
                className="px-3 py-1 min-h-[30px] rounded-full text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition shrink-0"
              >
                Back to Admin
              </button>
            </div>
          </div>
        )}
        {!loading && activeSeason && currentParent && isCarpoolMember && (
          <PushOptInBanner
            currentParent={currentParent}
            seasonNotifications={activeSeason.notifications}
            onEnablePush={handleEnablePushOnDevice}
          />
        )}
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading carpool schedule...
          </div>
        ) : !activeSeason && effectiveIsAdmin ? (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-3">
            <h2 className="text-base font-bold text-slate-100">
              Welcome! Let&apos;s set up your first season.
            </h2>
            <p className="text-sm text-slate-400">
              Create your season (for example, Avidity 16 Apex · 26/27 Season) and generate
              the Tue/Thu/Sun practice schedule.
            </p>
            <button
              onClick={() => setSeasonModalOpen(true)}
              className="btn-primary"
            >
              <Plus className="w-4 h-4" />
              Create Season
            </button>
          </div>
        ) : tab === 'tournaments' ? (
          <TournamentsView
            tournaments={tournaments}
            isAdmin={effectiveIsAdmin}
            onSaveTournament={(payload) =>
              runAction(() => saveTournament(payload), 'Tournament saved')
            }
            onDeleteTournament={(id) =>
              runAction(() => deleteTournament(id), 'Tournament removed')
            }
            onSeedTournaments={(list) =>
              runAction(
                () => batchCreateTournaments(list),
                `Added ${list.length} tournaments`
              )
            }
          />
        ) : tab === 'roster' ? (
          <AdminRoster
            activeSeason={activeSeason}
            players={players}
            parents={parents}
            practices={practices}
            todayIso={todayIso}
            currentParent={currentParent}
            currentParentEmail={user.email}
            isAdmin={effectiveIsAdmin}
            isCarpoolMember={isCarpoolMember}
            onSavePlayerAndParent={(payload) =>
              runAction(() => savePlayerAndParent(payload), 'Roster updated')
            }
            onUpdateMyProfile={(payload) =>
              runAction(() => updateMyProfile(payload), 'Your settings updated')
            }
            onUpdateSeasonNotifications={(payload) =>
              runAction(() => updateSeasonNotifications(payload), 'Notification settings saved')
            }
            onEnablePushOnDevice={handleEnablePushOnDevice}
            onUpdatePlayerName={(id, name, jerseyNumber) =>
              runAction(() => updatePlayerName(id, name, jerseyNumber), 'Player updated')
            }
            onTogglePlayerCarpool={(playerId, nextVal) =>
              runAction(
                () => togglePlayerCarpool(playerId, nextVal),
                nextVal ? 'Added to carpool' : 'Removed from carpool'
              )
            }
            onUpsertPlayerOnly={(payload) =>
              runAction(() => upsertPlayerOnly(payload), 'Players imported')
            }
            onRemoveParent={(parentId) =>
              runAction(() => removeParent(parentId), 'Parent removed')
            }
            onSendResetEmail={(email) =>
              runAction(
                () => sendPasswordResetEmail(auth, email),
                `Password reset email sent to ${email}`
              )
            }
            onOpenSeasonModal={() => setSeasonModalOpen(true)}
            onSaveGuest={(payload) =>
              runAction(() => saveGuestPlayer(payload), 'Guest saved')
            }
            onDeleteGuest={(guestId, ownParentId) =>
              runAction(() => deleteGuestPlayer(guestId, ownParentId), 'Guest removed')
            }
          />
        ) : (
          <>
            {tab === 'all' && (upcomingMonthOptions.length > 0 || pastCount > 0 || needsDriverCount > 0 || onlyNeedsDriver) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-900 border border-slate-800 max-w-full">
                  {onlyNeedsDriver ? (
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyNeedsDriver(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-full text-sm font-semibold whitespace-nowrap bg-transparent text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition"
                    >
                      {(() => {
                        if (monthFilter === 'all') return 'All Upcoming';
                        const m = upcomingMonthOptions.find((opt) => opt.key === monthFilter);
                        return m ? `${m.label} (${m.count})` : 'All Upcoming';
                      })()}
                    </button>
                  ) : (
                    <div className="relative inline-flex items-center">
                      <select
                        aria-label="Filter practices by month"
                        value={monthFilter}
                        onChange={(e) => {
                          const next = e.target.value;
                          setMonthFilter(next);
                          if (next === 'past') setOnlyNeedsDriver(false);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="appearance-none cursor-pointer pl-2.5 pr-6 py-1.5 min-h-[34px] rounded-full text-sm font-semibold transition focus:outline-none bg-slate-800 text-slate-100"
                      >
                        <option value="all" className="bg-slate-900 text-slate-100">
                          All Upcoming
                        </option>
                        {upcomingMonthOptions.map((m) => (
                          <option key={m.key} value={m.key} className="bg-slate-900 text-slate-100">
                            {m.label} ({m.count})
                          </option>
                        ))}
                        {pastCount > 0 && (
                          <option value="past" className="bg-slate-900 text-slate-100">
                            All Past ({pastCount})
                          </option>
                        )}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2" />
                    </div>
                  )}
                  {isCarpoolMember && monthFilter !== 'past' && (needsDriverCount > 0 || onlyNeedsDriver) && (
                    <button
                      type="button"
                      onClick={() => setOnlyNeedsDriver((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-full text-sm font-semibold whitespace-nowrap transition ${
                        onlyNeedsDriver
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      Needs Driver ({needsDriverCount})
                    </button>
                  )}
                </div>
                <div
                  className={`w-full sm:w-auto flex items-center gap-2 ${
                    effectiveIsAdmin ? 'justify-between sm:justify-center' : 'justify-center'
                  }`}
                >
                  <div className="inline-flex p-0.5 rounded-full bg-slate-900 border border-slate-800 text-sm font-semibold">
                    <button
                      type="button"
                      onClick={() => setViewMode('cards')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full transition ${
                        viewMode === 'cards'
                          ? 'bg-slate-800 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Full practice cards"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('scan')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full transition ${
                        viewMode === 'scan'
                          ? 'bg-slate-800 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                      title="Condensed Quick Scan list"
                    >
                      <List className="w-3.5 h-3.5" />
                      Scan
                    </button>
                  </div>
                  {effectiveIsAdmin && (
                    <button
                      type="button"
                      onClick={() => setAddPracticeModalOpen(true)}
                      className="btn-primary text-sm px-3.5 py-1 min-h-[32px] shrink-0"
                      title="Add a single practice event"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Practice
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === 'my-drives' && visiblePractices.length > 0 && currentParent && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <div className="inline-flex p-0.5 rounded-full bg-slate-900 border border-slate-800 text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => setViewMode('cards')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full transition ${
                      viewMode === 'cards'
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="Full practice cards"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('scan')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full transition ${
                      viewMode === 'scan'
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title="Condensed Quick Scan list"
                  >
                    <List className="w-3.5 h-3.5" />
                    Scan
                  </button>
                </div>
                <button
                  onClick={() => {
                    const count = exportMyDrivesIcs(
                      visiblePractices,
                      currentParent.id,
                      carpoolPlayers
                    );
                    if (count) showToast(`Exported ${count} drive${count === 1 ? '' : 's'} (.ics)`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
                >
                  <CalendarPlus className="w-3.5 h-3.5 text-blue-400" />
                  Add to Calendar
                </button>
              </div>
            )}

            {visiblePractices.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-3">
                <p className="text-sm text-slate-400">
                  {tab === 'my-drives'
                    ? "You aren't signed up to drive for any upcoming practices yet."
                    : onlyNeedsDriver
                      ? monthFilter !== 'all'
                        ? 'All practices in this month have drivers covered!'
                        : 'All upcoming practices have drivers covered!'
                      : 'No upcoming practices scheduled.'}
                </p>
                {effectiveIsAdmin && tab === 'all' && !onlyNeedsDriver && (
                  <button
                    onClick={() => setSeasonModalOpen(true)}
                    className="btn-primary"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Generate Practices
                  </button>
                )}
              </div>
            ) : (() => {
              const renderPracticeCard = (practice) => (
                <PracticeCard
                  key={practice.id}
                  practice={practice}
                  isFirstUpcoming={practice.id === firstUpcomingId}
                  isActiveCard={activePracticeCardIds.has(practice.id)}
                  isPast={practice.isoDate < todayIso}
                  players={carpoolPlayers}
                  allPlayers={players}
                  carpoolParents={parents}
                  shortPlayerNames={shortPlayerNames}
                  currentParent={currentParent}
                  isAdmin={effectiveIsAdmin}
                  isCarpoolMember={isCarpoolMember}
                  onToggleAttendance={(practiceId, playerId) =>
                    runAction(() => toggleAttendance(practiceId, playerId))
                  }
                  onOpenDriveModal={(practiceId, leg) =>
                    setDriveModal({ practiceId, defaultDirection: leg || 'both' })
                  }
                  onOpenAssignModal={(practiceId, leg, playerId) =>
                    setAssignModal({ practiceId, leg, playerId })
                  }
                  onOpenStopsModal={(practiceId, leg, carId) =>
                    setStopsModal({ practiceId, leg, carId })
                  }
                  onJoin={(practiceId, leg, carId, playerId) =>
                    runAction(() =>
                      joinCar(practiceId, leg, carId, playerId || currentParent?.playerId)
                    )
                  }
                  onJoinBoth={(practiceId, driverParentId, playerId) =>
                    runAction(() =>
                      joinBothWays(
                        practiceId,
                        driverParentId,
                        playerId || currentParent?.playerId
                      )
                    )
                  }
                  onLeave={(practiceId, leg, carId, playerId, otherCarId) =>
                    runAction(async () => {
                      const pid = playerId || currentParent?.playerId;
                      await leaveCar(practiceId, leg, carId, pid);
                      const otherLeg = leg === 'to' ? 'from' : 'to';
                      if (otherCarId) {
                        await leaveCar(practiceId, otherLeg, otherCarId, pid);
                      }
                      showToast(otherCarId ? 'Left both rides' : 'Left ride', {
                        label: 'Undo',
                        onClick: () =>
                          runAction(async () => {
                            await joinCar(practiceId, leg, carId, pid);
                            if (otherCarId) {
                              await joinCar(practiceId, otherLeg, otherCarId, pid);
                            }
                          }, otherCarId ? 'Restored both rides' : 'Restored ride'),
                      });
                    })
                  }
                  onToggleNeedSub={(practiceId, leg, carId, otherCarId) =>
                    runAction(async () => {
                      await toggleNeedSub(practiceId, leg, carId);
                      if (otherCarId) {
                        const otherLeg = leg === 'to' ? 'from' : 'to';
                        await toggleNeedSub(practiceId, otherLeg, otherCarId);
                      }
                    })
                  }
                  onDropDrive={(practiceId, leg, carId, otherCarId) =>
                    runAction(async () => {
                      await dropDrive(practiceId, leg, carId);
                      if (otherCarId) {
                        const otherLeg = leg === 'to' ? 'from' : 'to';
                        await dropDrive(practiceId, otherLeg, otherCarId);
                      }
                    }, otherCarId ? 'Drives removed' : 'Drive removed')
                  }
                  onTakeOver={(practiceId, leg, carId) =>
                    runAction(
                      () => takeOverDrive(practiceId, leg, carId, currentParent),
                      'You took over this drive'
                    )
                  }
                  onUpdateCarSeats={(practiceId, leg, carId, seatsTotal) =>
                    runAction(() => updateCarSeats(practiceId, leg, carId, seatsTotal))
                  }
                  onAdminRemoveRider={(practiceId, leg, carId, playerId, otherCarId) =>
                    runAction(async () => {
                      await leaveCar(practiceId, leg, carId, playerId);
                      const otherLeg = leg === 'to' ? 'from' : 'to';
                      if (otherCarId) {
                        await leaveCar(practiceId, otherLeg, otherCarId, playerId);
                      }
                      showToast(otherCarId ? 'Removed rider from both legs' : 'Removed rider', {
                        label: 'Undo',
                        onClick: () =>
                          runAction(async () => {
                            await joinCar(practiceId, leg, carId, playerId);
                            if (otherCarId) {
                              await joinCar(practiceId, otherLeg, otherCarId, playerId);
                            }
                          }, 'Restored rider'),
                      });
                    })
                  }
                  onAddNote={(practiceId, text, teamWide) =>
                    runAction(
                      () =>
                        addPracticeNote(
                          practiceId,
                          text,
                          currentParent,
                          user?.email || '',
                          Boolean(effectiveIsAdmin && teamWide)
                        ),
                      'Note added'
                    )
                  }
                  onToggleNoteTeamWide={(practiceId, noteId) =>
                    runAction(
                      () => togglePracticeNoteTeamWide(practiceId, noteId),
                      'Note visibility updated'
                    )
                  }
                  onDeleteNote={(practiceId, noteId) =>
                    runAction(
                      () => deletePracticeNote(practiceId, noteId),
                      'Note removed'
                    )
                  }
                  onAddGuest={(practiceId, guestName) =>
                    runAction(
                      () =>
                        addGuestRider(
                          practiceId,
                          guestName,
                          currentParent,
                          user?.email || ''
                        ),
                      'Guest rider added'
                    )
                  }
                  onRemoveGuest={(practiceId, guestId) =>
                    runAction(
                      () => removeGuestRider(practiceId, guestId),
                      'Guest rider removed'
                    )
                  }
                  onTogglePracticeGuest={(practiceId, guestId, add) =>
                    runAction(
                      () => togglePracticeGuest(practiceId, guestId, add),
                      add ? 'Guest added to practice' : 'Guest removed from practice'
                    )
                  }
                  onUpdatePractice={(practiceId, details) =>
                    runAction(
                      () => updatePracticeDetails(practiceId, details),
                      'Practice updated'
                    )
                  }
                  onDeletePractice={(practiceId) =>
                    runAction(() => deletePractice(practiceId), 'Practice removed')
                  }
                  onToast={showToast}
                />
              );

              if ((tab === 'all' || tab === 'my-drives') && viewMode === 'scan') {
                return (
                  <PracticeQuickScan
                    practices={visiblePractices}
                    players={carpoolPlayers}
                    allPlayers={players}
                    currentParent={currentParent}
                    isAdmin={effectiveIsAdmin}
                    isCarpoolMember={isCarpoolMember}
                    todayIso={todayIso}
                    firstUpcomingId={firstUpcomingId}
                    onOpenDriveModal={(practiceId, leg) =>
                      setDriveModal({ practiceId, defaultDirection: leg || 'both' })
                    }
                    renderExpandedCard={renderPracticeCard}
                  />
                );
              }

              const shouldCapUpcoming =
                tab === 'all' &&
                !onlyNeedsDriver &&
                monthFilter === 'all' &&
                !showAllUpcoming &&
                visiblePractices.length > 10;
              const displayedPractices = shouldCapUpcoming
                ? visiblePractices.slice(0, 10)
                : visiblePractices;
              return (
                <div className="space-y-6">
                  {displayedPractices.map(renderPracticeCard)}
                  {shouldCapUpcoming && (
                    <div className="flex justify-center pt-1">
                      <button
                        onClick={() => setShowAllUpcoming(true)}
                        className="px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 transition"
                      >
                        Show all {visiblePractices.length} upcoming practices
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}
          </>
        )}
      </main>

      {/* Mobile: RSSReader-style floating Liquid Glass capsule bottom bar */}
      {(() => {
        const myParentId = currentParent?.id || '';
        const upcomingCount = practices.filter(
          (p) => p.isoDate >= todayIso && p.status !== 'cancelled'
        ).length;
        const myDrivesCount = practices.filter(
          (p) =>
            p.isoDate >= todayIso &&
            p.status !== 'cancelled' &&
            ((p.legs?.to || []).some((c) => c.driverParentId === myParentId) ||
              (p.legs?.from || []).some((c) => c.driverParentId === myParentId))
        ).length;
        const mobileTabs = [
          { id: 'all', label: 'Practices', Icon: Calendar, badge: upcomingCount, badgeBg: 'bg-slate-700 text-slate-100' },
          ...(isCarpoolMember
            ? [{ id: 'my-drives', label: 'My Drives', Icon: Car, badge: myDrivesCount, badgeBg: 'bg-[var(--btn-primary-bg)] text-white' }]
            : []),
          { id: 'tournaments', label: 'Events', Icon: Trophy, badge: tournaments.length, badgeBg: 'bg-slate-700 text-slate-100' },
          { id: 'roster', label: 'Team', Icon: Users, badge: 0, badgeBg: '' },
        ];
        return (
          <nav
            aria-label="Primary navigation"
            className="sm:hidden fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(8px,calc(env(safe-area-inset-bottom)-10px))] pointer-events-none flex justify-center"
          >
            <div
              style={{
                background: 'rgba(20, 26, 42, 0.72)',
                border: '0.5px solid rgba(255, 255, 255, 0.22)',
                boxShadow:
                  '0 10px 32px rgba(0, 0, 0, 0.55), inset 0 0.5px 0 0 rgba(255, 255, 255, 0.16)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%) brightness(1.06)',
                backdropFilter: 'blur(24px) saturate(180%) brightness(1.06)',
              }}
              className="pointer-events-auto flex items-center justify-between gap-1 h-[46px] w-full max-w-[320px] px-1 py-[3px] rounded-full"
            >
              {mobileTabs.map(({ id, label, Icon, badge, badgeBg }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (tab === id) {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      } else {
                        setTab(id);
                      }
                    }}
                    title={label}
                    aria-label={label}
                    aria-current={active ? 'page' : undefined}
                    style={
                      active
                        ? {
                            background: 'rgba(59, 130, 246, 0.20)',
                            border: '0.5px solid rgba(96, 165, 250, 0.35)',
                            boxShadow: 'inset 0 0.5px 0 rgba(255, 255, 255, 0.12)',
                          }
                        : undefined
                    }
                    className={`flex-1 min-w-0 h-full rounded-full flex items-center justify-center transition active:scale-95 ${
                      active ? 'text-blue-400' : 'text-white/90 hover:text-white'
                    }`}
                  >
                    <span className="relative inline-flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                      {badge > 0 && (
                        <span
                          className={`absolute -top-[5px] -right-[8px] px-1 min-w-[15px] h-[15px] rounded-full text-[9px] font-bold leading-[15px] text-center tabular-nums ring-[1.5px] ring-[#121214]/95 ${badgeBg}`}
                        >
                          {badge}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        );
      })()}

      {activeDrivePractice && (currentParent || effectiveIsAdmin) && (() => {
        const targetWeekday = new Date(`${activeDrivePractice.isoDate}T12:00:00`).getDay();
        const upcomingSameWeekday = practices.filter(
          (p) =>
            p.id !== activeDrivePractice.id &&
            p.isoDate > activeDrivePractice.isoDate &&
            p.status !== 'cancelled' &&
            new Date(`${p.isoDate}T12:00:00`).getDay() === targetWeekday
        );
        return (
          <DriveModal
            practice={activeDrivePractice}
            currentParent={currentParent}
            playerName={myPlayerShortName}
            defaultDirection={driveModal.defaultDirection}
            upcomingSameWeekdayCount={upcomingSameWeekday.length}
            isAdmin={effectiveIsAdmin}
            parents={parents}
            shortPlayerNames={shortPlayerNames}
            onClose={() => setDriveModal(null)}
            onConfirm={(practiceId, direction, seats, repeatSameWeekday, driverParent) => {
              setDriveModal(null);
              const targetDriver = driverParent || currentParent;
              if (!targetDriver) return;
              if (!repeatSameWeekday) {
                runAction(
                  () => offerToDrive(practiceId, direction, seats, targetDriver),
                  'Added to carpool'
                );
              } else {
                const targets = [activeDrivePractice, ...upcomingSameWeekday];
                runAction(
                  () =>
                    Promise.all(
                      targets.map((p) =>
                        offerToDrive(p.id, direction, seats, targetDriver)
                      )
                    ),
                  `Added to ${targets.length} practices`
                );
              }
            }}
          />
        );
      })()}

      {activeAssignPractice && activeAssignPlayer && (
        <AssignModal
          practice={activeAssignPractice}
          leg={assignModal.leg}
          player={activeAssignPlayer}
          displayName={shortPlayerNames[activeAssignPlayer.id] || activeAssignPlayer.name}
          onClose={() => setAssignModal(null)}
          onAssign={(practiceId, leg, carId, playerId) => {
            setAssignModal(null);
            const assignedName =
              shortPlayerNames[activeAssignPlayer.id] || activeAssignPlayer.name;
            runAction(
              () => joinCar(practiceId, leg, carId, playerId),
              `${assignedName} assigned`
            );
          }}
          onAssignBoth={(practiceId, driverParentId, playerId) => {
            setAssignModal(null);
            const assignedName =
              shortPlayerNames[activeAssignPlayer.id] || activeAssignPlayer.name;
            runAction(
              () => joinBothWays(practiceId, driverParentId, playerId),
              `${assignedName} assigned both ways`
            );
          }}
        />
      )}

      {stopsModal && (() => {
        const activeStopsPractice = practices.find((p) => p.id === stopsModal.practiceId);
        const activeStopsCar = (activeStopsPractice?.legs?.[stopsModal.leg] || []).find(
          (c) => c.id === stopsModal.carId
        );
        if (!activeStopsPractice || !activeStopsCar) return null;
        return (
          <StopsModal
            practice={activeStopsPractice}
            leg={stopsModal.leg}
            car={activeStopsCar}
            players={carpoolPlayers}
            parents={parents}
            shortPlayerNames={shortPlayerNames}
            currentParentId={currentParent?.id || ''}
            myPlayerId={myPlayerId}
            onClose={() => setStopsModal(null)}
          />
        );
      })()}

      {guideModalOpen && (
        <UserGuideModal
          isAdmin={effectiveIsAdmin}
          isCarpoolMember={isCarpoolMember}
          onClose={() => setGuideModalOpen(false)}
        />
      )}

      {notifModalOpen && (
        <NotificationsModal
          notifications={notifications}
          lastReadMs={notifLastReadMs}
          onClose={closeNotificationsInbox}
        />
      )}

      {displayModalOpen && (
        <DisplaySettingsModal
          themeMode={themeMode}
          onChangeThemeMode={setThemeMode}
          textScaleKey={textScaleKey}
          onChangeTextScale={setTextScaleKey}
          zoomPct={zoomPct}
          onChangeZoomPct={setZoomPct}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
          mapsApp={mapsApp}
          onChangeMapsApp={setMapsApp}
          isCarpoolMember={isCarpoolMember}
          isAdmin={effectiveIsAdmin}
          pushEnabled={currentParent?.pushEnabled !== false}
          onTogglePushEnabled={(next) =>
            runAction(
              () =>
                updateMyProfile({
                  phone: currentParent?.phone || '',
                  address: currentParent?.address || '',
                  pushEnabled: next,
                }),
              next ? 'Carpool alerts turned on' : 'Carpool alerts muted'
            )
          }
          onEnablePushOnDevice={handleEnablePushOnDevice}
          seasonNotifications={activeSeason?.notifications}
          onUpdateSeasonNotifications={(payload) =>
            runAction(() => updateSeasonNotifications(payload), 'Notification settings saved')
          }
          userEmail={user?.email || ''}
          onOpenGuide={() => setGuideModalOpen(true)}
          onSignOut={() => signOut(auth)}
          onClose={() => setDisplayModalOpen(false)}
        />
      )}

      {addPracticeModalOpen && effectiveIsAdmin && (
        <AddPracticeModal
          defaultDate={todayIso}
          onClose={() => setAddPracticeModalOpen(false)}
          onCreate={(payload) =>
            runAction(() => createPractice(payload), 'Practice added')
          }
        />
      )}

      {seasonModalOpen && effectiveIsAdmin && (
        <AdminSeasonModal
          activeSeason={activeSeason}
          players={players}
          parents={parents}
          onClose={() => setSeasonModalOpen(false)}
          onCreateSeason={(payload) =>
            runAction(() => createSeason(payload), 'Season created')
          }
          onBatchCreatePractices={(list) =>
            runAction(
              () => batchCreatePractices(list),
              `Added ${list.length} practices`
            )
          }
        />
      )}

      {showScrollTop && !hasModalOpen && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          title="Back to top"
          className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] sm:bottom-6 z-40 w-10 h-10 rounded-full bg-slate-800/85 hover:bg-slate-700 backdrop-blur-md border border-slate-700/80 text-slate-100 shadow-lg flex items-center justify-center transition cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {isOffline && (
        <div
          role="alert"
          className="fixed top-[calc(0.75rem+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 text-amber-200 backdrop-blur-md text-xs font-semibold whitespace-nowrap"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>You&apos;re offline — changes sync when reconnected</span>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-3 px-4 py-2 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-100 shadow-lg whitespace-nowrap"
        >
          <span>{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                const action = toast.action;
                setToast(null);
                action.onClick?.();
              }}
              className="btn-primary text-xs px-3 py-1 min-h-[26px]"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

