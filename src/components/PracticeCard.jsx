import React, { useState } from 'react';
import { Check, MapPin, MessageCircle, MessageSquare, Pencil, Trash2, UserPlus } from 'lucide-react';
import CarRow from './CarRow';
import ConfirmModal from './ConfirmModal';
import { buildSmsUrl, getMapUrl } from '../utils/maps';
import {
  formatPracticeDate,
  getEffectivePlayers,
  getGoingPlayers,
  getLegSummary,
  getPracticeCarpoolLegs,
  getPracticeNotes,
  getShortPlayerNames,
  getTimingBadge,
  getUnassignedPlayers,
} from '../utils/schedule';

const TONE_DOT = {
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  error: 'bg-rose-400',
};

export default function PracticeCard({
  practice,
  isFirstUpcoming,
  isPast = false,
  players,
  allPlayers = [],
  carpoolParents = [],
  shortPlayerNames,
  currentParent,
  isAdmin,
  isCarpoolMember = true,
  onToggleAttendance,
  onOpenDriveModal,
  onOpenAssignModal,
  onOpenStopsModal,
  onJoin,
  onJoinBoth,
  onLeave,
  onToggleNeedSub,
  onDropDrive,
  onTakeOver,
  onUpdateCarSeats,
  onAdminRemoveRider,
  onAddNote,
  onToggleNoteTeamWide,
  onDeleteNote,
  onAddGuest,
  onRemoveGuest,
  onTogglePracticeGuest,
  onUpdatePractice,
  onDeletePractice,
  onToast,
}) {
  const [splitLegs, setSplitLegs] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteTeamWide, setNoteTeamWide] = useState(false);
  const [addingGuest, setAddingGuest] = useState(false);
  const [guestDraft, setGuestDraft] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [editingPractice, setEditingPractice] = useState(false);
  const [practiceDraft, setPracticeDraft] = useState({
    isoDate: practice.isoDate,
    timeLabel: practice.timeLabel,
    location: practice.location,
    address: practice.address || '',
    status: practice.status || 'scheduled',
    carpoolMode: practice.carpoolMode || 'both',
  });

  const myPlayerId = currentParent?.playerId || '';
  const myParentId = currentParent?.id || '';
  const isReadOnly = Boolean(isPast && !isAdmin);
  const isCancelled = practice.status === 'cancelled';
  const canDrive = currentParent?.canDrive !== false;
  const myPlayer = players.find((pl) => pl.id === myPlayerId);
  const effectivePlayers = getEffectivePlayers(practice, players, allPlayers);
  const guestRiders = Array.isArray(practice.guestRiders) ? practice.guestRiders : [];
  const manualGuestIds = Array.isArray(practice.guestIds) ? practice.guestIds : [];
  const poolGuests = allPlayers.filter((pl) => pl.isGuest);
  const availablePoolGuests = poolGuests.filter(
    (pl) => !effectivePlayers.some((ep) => ep.id === pl.id)
  );
  const shortNames = shortPlayerNames || getShortPlayerNames(players);
  const shortNameOf = (pl) => {
    if (pl?.isGuest) return pl.name || 'Guest';
    return shortNames[pl?.id] || pl?.name || 'Player';
  };

  const { mode: carpoolMode, toEnabled, fromEnabled } = getPracticeCarpoolLegs(practice);
  const hasAnyCarpool = toEnabled || fromEnabled;
  const defaultDriveDir =
    toEnabled && !fromEnabled ? 'to' : !toEnabled && fromEnabled ? 'from' : 'both';

  const { month, dateNum, fullDay } = formatPracticeDate(practice.isoDate);
  const timingLabel = getTimingBadge(practice.isoDate, isFirstUpcoming);
  const goingCount = getGoingPlayers(practice, effectivePlayers).length;
  const isOut = myPlayerId && (practice.absentPlayerIds || []).includes(myPlayerId);

  const toSum = getLegSummary(practice, 'to', effectivePlayers);
  const fromSum = getLegSummary(practice, 'from', effectivePlayers);
  const subTo =
    !isCancelled &&
    toEnabled &&
    (practice.legs?.to || []).some((c) => c.status === 'needs_sub');
  const subFrom =
    !isCancelled &&
    fromEnabled &&
    (practice.legs?.from || []).some((c) => c.status === 'needs_sub');
  const hasAnySub = subTo || subFrom;

  const isSatisfied =
    !isCancelled &&
    (!hasAnyCarpool ||
      ((!toEnabled || toSum.tone === 'success') &&
        (!fromEnabled || fromSum.tone === 'success')));

  const canConsolidate = (() => {
    if (!toEnabled || !fromEnabled) return false;
    const toCars = practice.legs?.to || [];
    const fromCars = practice.legs?.from || [];
    if (toCars.length === 0 || toCars.length !== fromCars.length) return false;
    const serialize = (cars) =>
      cars
        .map((c) => {
          const riders = [...(c.riderIds || [])].sort().join(',');
          return `${c.driverParentId || c.driverName}|${c.seatsTotal}|${c.status || 'confirmed'}|${riders}`;
        })
        .sort()
        .join(';;');
    return serialize(toCars) === serialize(fromCars);
  })();
  const isBothEmpty =
    toEnabled &&
    fromEnabled &&
    (practice.legs?.to || []).length === 0 &&
    (practice.legs?.from || []).length === 0;
  const showConsolidated = canConsolidate && !splitLegs;

  const drivesTo =
    toEnabled && (practice.legs?.to || []).some((c) => c.driverParentId === myParentId);
  const drivesFrom =
    fromEnabled && (practice.legs?.from || []).some((c) => c.driverParentId === myParentId);
  const drivesAllActive =
    hasAnyCarpool && (!toEnabled || drivesTo) && (!fromEnabled || drivesFrom);

  const toConfirmedSeats = (practice.legs?.to || [])
    .filter((c) => c.status !== 'needs_sub')
    .reduce((s, c) => s + (c.seatsTotal || 0), 0);
  const fromConfirmedSeats = (practice.legs?.from || [])
    .filter((c) => c.status !== 'needs_sub')
    .reduce((s, c) => s + (c.seatsTotal || 0), 0);
  const toNeedsDrivers = toEnabled && toConfirmedSeats < goingCount;
  const fromNeedsDrivers = fromEnabled && fromConfirmedSeats < goingCount;
  const needsAnyDrivers = toNeedsDrivers || fromNeedsDrivers;

  const smartDriveDir =
    toEnabled && !fromEnabled
      ? 'to'
      : !toEnabled && fromEnabled
        ? 'from'
        : drivesTo && !drivesFrom
          ? 'from'
          : !drivesTo && drivesFrom
            ? 'to'
            : toNeedsDrivers && !fromNeedsDrivers
              ? 'to'
              : !toNeedsDrivers && fromNeedsDrivers
                ? 'from'
                : defaultDriveDir;

  const driveFlagText =
    drivesTo && drivesFrom
      ? "You're driving Both Ways"
      : drivesTo
        ? "You're driving To Practice"
        : drivesFrom
          ? "You're driving From Practice"
          : null;

  const firstNameOf = (name) => (name || '').trim().split(/\s+/)[0] || name || 'Driver';
  const myRideStatus = (() => {
    if (isCancelled || !hasAnyCarpool || !myPlayerId || isOut) return null;
    const toCar = toEnabled
      ? (practice.legs?.to || []).find((c) => (c.riderIds || []).includes(myPlayerId))
      : null;
    const fromCar = fromEnabled
      ? (practice.legs?.from || []).find((c) => (c.riderIds || []).includes(myPlayerId))
      : null;
    const driverLabel = (car) =>
      car.driverParentId === myParentId ? 'You' : firstNameOf(car.driverName);

    if (toEnabled && !fromEnabled) {
      if (!toCar) return { text: 'Needs ride To', warning: true };
      if (toCar.status === 'needs_sub') return { text: 'Driver needs sub', warning: true };
      return toCar.driverParentId === myParentId
        ? null
        : { text: `To: ${firstNameOf(toCar.driverName)}`, warning: false };
    }
    if (!toEnabled && fromEnabled) {
      if (!fromCar) return { text: 'Needs ride From', warning: true };
      if (fromCar.status === 'needs_sub') return { text: 'Driver needs sub', warning: true };
      return fromCar.driverParentId === myParentId
        ? null
        : { text: `From: ${firstNameOf(fromCar.driverName)}`, warning: false };
    }

    if (toCar && fromCar) {
      if (toCar.status === 'needs_sub' || fromCar.status === 'needs_sub') {
        return { text: 'Driver needs sub', warning: true };
      }
      const sameDriver =
        (toCar.driverParentId || toCar.driverName) ===
        (fromCar.driverParentId || fromCar.driverName);
      if (sameDriver) {
        return toCar.driverParentId === myParentId
          ? null
          : { text: `Riding with ${firstNameOf(toCar.driverName)}`, warning: false };
      }
      return {
        text: `To: ${driverLabel(toCar)} · From: ${driverLabel(fromCar)}`,
        warning: false,
      };
    }
    if (toCar?.status === 'needs_sub' || fromCar?.status === 'needs_sub') {
      return { text: 'Driver needs sub', warning: true };
    }
    if (toCar && !fromCar) return { text: 'Needs ride From', warning: true };
    if (!toCar && fromCar) return { text: 'Needs ride To', warning: true };
    return { text: 'Needs a ride', warning: true };
  })();

  const carpoolPlayerIdSet = new Set(players.map((pl) => pl.id));

  const myCarDriverParentIds = new Set();
  const myCarRiderPlayerIds = new Set();
  ['to', 'from'].forEach((legKey) => {
    (practice.legs?.[legKey] || []).forEach((car) => {
      const validRiders = (car.riderIds || []).filter((id) => carpoolPlayerIdSet.has(id));
      const involved =
        (myParentId && car.driverParentId === myParentId) ||
        (myPlayerId && validRiders.includes(myPlayerId));
      if (involved) {
        if (car.driverParentId) myCarDriverParentIds.add(car.driverParentId);
        validRiders.forEach((pid) => myCarRiderPlayerIds.add(pid));
      }
    });
  });
  const myCarPhones = carpoolParents
    .filter(
      (p) =>
        p.id !== myParentId &&
        p.phone &&
        (myCarDriverParentIds.has(p.id) || myCarRiderPlayerIds.has(p.playerId))
    )
    .map((p) => p.phone);
  const myCarSmsUrl = buildSmsUrl(myCarPhones);

  const renderLegBody = (
    leg,
    { consolidated = false, allowSplit = true, showCombineBtn = false } = {}
  ) => {
    const cars = practice.legs?.[leg] || [];
    const unassigned = getUnassignedPlayers(practice, leg, effectivePlayers);
    const summary = leg === 'to' ? toSum : fromSum;

    const headerBg =
      summary.text === 'Needs Sub'
        ? 'bg-amber-500/15 border-amber-500/30'
        : summary.tone === 'error'
          ? 'bg-rose-500/12 border-rose-500/25'
          : summary.tone === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20'
            : 'bg-slate-800/75 border-slate-700/70';

    return (
      <div>
        <div className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-b ${headerBg}`}>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[13px] font-extrabold uppercase tracking-wide text-slate-50 whitespace-nowrap">
              {consolidated
                ? '⇄ To & From'
                : leg === 'to'
                  ? '→ To Practice'
                  : '← From Practice'}
            </span>
            {!summary.text.endsWith('Need Ride') && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 whitespace-nowrap">
                <span className={`w-2 h-2 rounded-full shrink-0 ${TONE_DOT[summary.tone]}`} />
                {summary.text}
              </span>
            )}
          </div>
          {((consolidated && allowSplit) || showCombineBtn) && (
            <div className="flex items-center gap-1.5 shrink-0">
              {consolidated && allowSplit && (
                <button
                  type="button"
                  onClick={() => setSplitLegs(true)}
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-700/80 transition whitespace-nowrap"
                >
                  To / From ▾
                </button>
              )}
              {showCombineBtn && (
                <button
                  type="button"
                  onClick={() => setSplitLegs(false)}
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-slate-100 border border-slate-700/80 transition whitespace-nowrap"
                >
                  Combine ▴
                </button>
              )}
            </div>
          )}
        </div>

        <div className="px-3.5 py-2.5 space-y-2">
        {unassigned.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-800/80 text-sm">
            <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
              {unassigned.length === 1 ? 'Needs ride:' : 'Need ride:'}
            </span>
            {unassigned.map((pl, idx) => {
              const canAssignThis =
                !isReadOnly &&
                (isAdmin || (pl.isGuest && pl.addedByParentId === myParentId));
              if (canAssignThis) {
                return (
                  <button
                    key={pl.id}
                    onClick={() => onOpenAssignModal(practice.id, leg, pl.id)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-sm font-semibold bg-slate-700/75 hover:bg-blue-600 text-slate-100 transition"
                  >
                    <span>{shortNameOf(pl)}</span>
                    {pl.isGuest && (
                      <span className="px-1 rounded text-[10px] font-bold bg-violet-500/25 text-violet-300">
                        G
                      </span>
                    )}
                    <span>+</span>
                  </button>
                );
              }
              return (
                <span
                  key={pl.id}
                  className={`inline-flex items-center gap-1 text-sm ${
                    pl.id === myPlayerId ? 'font-bold text-slate-100' : 'font-medium text-slate-200'
                  }`}
                >
                  <span>
                    {shortNameOf(pl)}
                    {!pl.isGuest && idx < unassigned.length - 1 ? ',' : ''}
                  </span>
                  {pl.isGuest && (
                    <span className="px-1 rounded text-[10px] font-bold bg-violet-500/20 text-violet-300">
                      G
                    </span>
                  )}
                  {pl.isGuest && idx < unassigned.length - 1 ? <span>,</span> : null}
                </span>
              );
            })}
          </div>
        )}

        <div>
          {cars.length === 0 ? (
            <div className="py-3 text-center text-[13px] text-slate-400">
              No drivers signed up yet
            </div>
          ) : (
            cars.map((car, idx) => (
              <React.Fragment key={car.id}>
                {idx > 0 && (
                  <div className="h-px my-1 bg-gradient-to-r from-transparent via-slate-600/60 to-transparent" />
                )}
                <CarRow
                  practice={practice}
                  leg={leg}
                  car={car}
                  consolidated={consolidated}
                  onSplitLegs={() => setSplitLegs(true)}
                  players={effectivePlayers}
                  shortPlayerNames={shortNames}
                  currentParent={currentParent}
                  isAdmin={isAdmin}
                  isReadOnly={isReadOnly}
                  onJoin={onJoin}
                  onJoinBoth={onJoinBoth}
                  onLeave={onLeave}
                  onToggleNeedSub={onToggleNeedSub}
                  onDropDrive={onDropDrive}
                  onTakeOver={onTakeOver}
                  onUpdateCarSeats={onUpdateCarSeats}
                  onAdminRemoveRider={onAdminRemoveRider}
                  onOpenStopsModal={onOpenStopsModal}
                />
              </React.Fragment>
            ))
          )}
        </div>
        </div>
      </div>
    );
  };

  const notesList = getPracticeNotes(practice);
  const visibleNotes = isCarpoolMember
    ? notesList
    : notesList.filter((n) => Boolean(n.teamWide));

  const adminPracticeActions = isAdmin ? (
    <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -my-0.5">
      <button
        onClick={() => {
          setPracticeDraft({
            isoDate: practice.isoDate,
            timeLabel: practice.timeLabel,
            location: practice.location,
            address: practice.address || '',
            status: practice.status || 'scheduled',
            carpoolMode: practice.carpoolMode || 'both',
          });
          setEditingPractice((v) => !v);
        }}
        className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
        title="Edit / reschedule practice"
      >
        <Pencil className="w-3.5 h-3.5" />
      </button>
      <button
        onClick={() => setConfirmDeleteOpen(true)}
        className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
        title="Remove practice"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  ) : null;

  return (
    <div
      className={`rounded-2xl bg-slate-900 border ${
        isFirstUpcoming && !isCancelled ? 'border-blue-500/55' : 'border-slate-700/80'
      } pt-3.5 px-3.5 sm:pt-4 sm:px-4 ${
        isCarpoolMember ? 'pb-0' : 'pb-3.5 sm:pb-4'
      } space-y-3 min-w-0 overflow-hidden`}
    >
      <div className="-mx-3.5 -mt-3.5 sm:-mx-4 sm:-mt-4 px-3.5 sm:px-4 py-3 bg-slate-800/65 border-b border-slate-700/70 flex items-start gap-2.5 min-w-0">
          <div
            className={`relative w-11 h-11 rounded-xl ${
              isCarpoolMember && isSatisfied
                ? 'bg-emerald-500/15 border border-emerald-500/30'
                : isFirstUpcoming && !isCancelled
                  ? 'bg-blue-500/15 border border-blue-500/30'
                  : 'bg-slate-950 border border-slate-800/80'
            } flex flex-col items-center justify-center shrink-0`}
          >
            <span
              className={`text-[10px] font-bold uppercase tracking-wider leading-none ${
                isCarpoolMember && isSatisfied
                  ? 'text-emerald-400'
                  : isFirstUpcoming && !isCancelled
                    ? 'text-blue-400'
                    : 'text-slate-400'
              }`}
            >
              {month}
            </span>
            <span className="text-lg font-extrabold leading-tight mt-0.5">{dateNum}</span>
            {isCarpoolMember && isSatisfied && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center"
                title={hasAnyCarpool ? 'Carpool covered' : 'No carpool needed'}
              >
                <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 min-w-0">
                <span className="font-bold text-lg leading-tight text-slate-100">
                  {fullDay}
                </span>
                {timingLabel && !isCancelled && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider leading-tight bg-blue-600 text-white whitespace-nowrap">
                    {timingLabel}
                  </span>
                )}
                {isCarpoolMember && isSatisfied && hasAnyCarpool && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[11px] font-semibold leading-tight bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 whitespace-nowrap">
                    All Set
                  </span>
                )}
                {isCarpoolMember && hasAnySub && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold leading-tight bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                    {subTo && subFrom
                      ? 'Needs Sub (Both)'
                      : subTo
                        ? 'Needs Sub (To)'
                        : 'Needs Sub (From)'}
                  </span>
                )}
                {isCarpoolMember && !isCancelled && carpoolMode !== 'both' && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold leading-tight bg-slate-800 text-slate-300 border border-slate-700">
                    {carpoolMode === 'from_only'
                      ? 'Carpool From Only'
                      : carpoolMode === 'to_only'
                        ? 'Carpool To Only'
                        : 'No Carpool'}
                  </span>
                )}
              </div>
              {adminPracticeActions}
            </div>
            <div className="text-[13px] text-slate-400 mt-1">
              {practice.timeLabel}
              {isCarpoolMember && !isCancelled && ` • ${goingCount}/${players.length} going`}
            </div>
          </div>
      </div>

      {isCarpoolMember && !isCancelled && myPlayer && (
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {isReadOnly ? (
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold border ${
                isOut
                  ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-300'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOut ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
              {shortNameOf(myPlayer)}: {isOut ? 'Out' : 'Going'}
            </span>
          ) : (
            <button
              onClick={() => onToggleAttendance(practice.id, myPlayer.id)}
              title="Tap to toggle Going / Out"
              className={`inline-flex items-center gap-1.5 whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold border transition ${
                isOut
                  ? 'bg-rose-500/15 border-rose-500/30 hover:bg-rose-500/25 text-rose-300'
                  : 'bg-slate-800/90 border-slate-700/80 hover:bg-slate-700 text-slate-100'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isOut ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
              {shortNameOf(myPlayer)}: {isOut ? 'Out' : 'Going'}
            </button>
          )}
          {myRideStatus && (
            <span
              className={`text-[13px] font-medium ${
                myRideStatus.warning ? 'text-amber-300' : 'text-slate-300'
              }`}
            >
              {myRideStatus.text}
            </span>
          )}
        </div>
      )}

      {isCancelled && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300">
          Practice Cancelled
        </div>
      )}

      {editingPractice && isAdmin && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdatePractice?.(practice.id, practiceDraft);
            setEditingPractice(false);
          }}
          className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="date"
              required
              value={practiceDraft.isoDate}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, isoDate: e.target.value }))
              }
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              required
              value={practiceDraft.timeLabel}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, timeLabel: e.target.value }))
              }
              placeholder="7:15 – 9:15 PM"
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <select
              value={practiceDraft.status}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, status: e.target.value }))
              }
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="scheduled">Scheduled</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              required
              value={practiceDraft.location}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, location: e.target.value }))
              }
              placeholder="Location"
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={practiceDraft.address}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, address: e.target.value }))
              }
              placeholder="Address"
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
            <select
              value={practiceDraft.carpoolMode}
              onChange={(e) =>
                setPracticeDraft((d) => ({ ...d, carpoolMode: e.target.value }))
              }
              aria-label="Carpool needed"
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="both">Carpool: Both Ways</option>
              <option value="from_only">Carpool: From Practice Only</option>
              <option value="to_only">Carpool: To Practice Only</option>
              <option value="none">No Carpool Needed</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingPractice(false)}
              className="px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-800 text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-2 min-w-0">
        <a
          href={getMapUrl(practice.location, practice.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-400 hover:opacity-80 transition-opacity min-w-0 leading-snug"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="break-words">
            {(practice.location || '').replace(/^DIS\s*\((.+)\)$/i, '$1')}{' '}
            <span className="text-slate-400 font-normal">↗</span>
          </span>
        </a>
        {isCarpoolMember && (
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {!isCancelled && driveFlagText && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-800 text-slate-100">
                {driveFlagText}
              </span>
            )}
            {!isCancelled && !isReadOnly && hasAnyCarpool && canDrive && !drivesAllActive && needsAnyDrivers && (
              <button
                onClick={() => onOpenDriveModal(practice.id, smartDriveDir)}
                className="inline-flex items-center whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
              >
                + I can drive
              </button>
            )}
            {!isCancelled && !isReadOnly && hasAnyCarpool && isAdmin && (!canDrive || drivesAllActive) && needsAnyDrivers && (
              <button
                onClick={() => onOpenDriveModal(practice.id, smartDriveDir)}
                className="inline-flex items-center whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-700/75 hover:bg-slate-700 text-slate-100 transition"
              >
                + Assign driver
              </button>
            )}
          </div>
        )}
      </div>

      {visibleNotes.length > 0 && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 border-l-4 border-l-amber-400 px-3.5 py-2.5 space-y-2 text-sm text-slate-100">
          {visibleNotes.map((note) => {
            const canDelete =
              isCarpoolMember &&
              !isReadOnly &&
              (isAdmin || (note.authorId && note.authorId === myParentId));
            return (
              <div key={note.id} className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <MessageSquare className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 break-words leading-snug">
                    <div className="font-medium">{note.text}</div>
                    {(note.authorName ||
                      (isAdmin && !isReadOnly && onToggleNoteTeamWide) ||
                      (isCarpoolMember && !isAdmin && note.teamWide)) && (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {note.authorName && (
                          <span className="text-xs text-slate-400 font-normal">
                            — {note.authorName}
                          </span>
                        )}
                        {isAdmin && !isReadOnly && onToggleNoteTeamWide && (
                          <button
                            type="button"
                            onClick={() => onToggleNoteTeamWide(practice.id, note.id)}
                            title={
                              note.teamWide
                                ? 'Shown to all parents — tap to make Carpool only'
                                : 'Carpool only — tap to share with all team parents'
                            }
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition whitespace-nowrap ${
                              note.teamWide
                                ? 'bg-blue-500/20 text-blue-300 border-blue-500/40 hover:bg-blue-500/30'
                                : 'bg-transparent text-slate-400 border-slate-700/80 hover:text-slate-200 hover:border-slate-500'
                            }`}
                          >
                            {note.teamWide ? '✓ All Team' : '+ All Team'}
                          </button>
                        )}
                        {isCarpoolMember && !isAdmin && note.teamWide && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                            All Team
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {canDelete && onDeleteNote && (
                  <button
                    onClick={() => onDeleteNote(practice.id, note.id)}
                    className="px-2 py-1 -mr-1 -mt-0.5 min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full text-sm font-bold text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition shrink-0"
                    title="Delete note"
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {isCarpoolMember && !isCancelled && hasAnyCarpool && (
        toEnabled && fromEnabled ? (
          showConsolidated || isBothEmpty ? (
            <div className={`-mx-3.5 sm:mx-0 ${!addingGuest ? 'mb-0! sm:mb-3!' : ''}`}>
              <div
                className={`rounded-none sm:rounded-xl bg-slate-950/55 border-t sm:border overflow-hidden ${
                  showConsolidated && isSatisfied
                    ? 'border-emerald-500/25'
                    : showConsolidated && subTo
                      ? 'border-amber-500/45'
                      : toSum.tone === 'error'
                        ? 'border-rose-500/30'
                        : 'border-slate-800/80'
                }`}
              >
                {renderLegBody('to', { consolidated: true, allowSplit: showConsolidated })}
              </div>
            </div>
          ) : (
            <div className={`-mx-3.5 sm:mx-0 grid grid-cols-1 md:grid-cols-2 gap-2.5 md:gap-4 ${!addingGuest ? 'mb-0! sm:mb-3!' : ''}`}>
              <div
                className={`rounded-none sm:rounded-xl bg-slate-950/55 border-y sm:border overflow-hidden ${
                  subTo
                    ? 'border-amber-500/45'
                    : toSum.tone === 'error'
                      ? 'border-rose-500/30'
                      : 'border-slate-800/80'
                }`}
              >
                {renderLegBody('to', { showCombineBtn: canConsolidate })}
              </div>
              <div
                className={`rounded-none sm:rounded-xl bg-slate-950/55 border-t sm:border overflow-hidden ${
                  subFrom
                    ? 'border-amber-500/45'
                    : fromSum.tone === 'error'
                      ? 'border-rose-500/30'
                      : 'border-slate-800/80'
                }`}
              >
                {renderLegBody('from')}
              </div>
            </div>
          )
        ) : (
          <div className={`-mx-3.5 sm:mx-0 ${!addingGuest ? 'mb-0! sm:mb-3!' : ''}`}>
            <div className="rounded-none sm:rounded-xl bg-slate-950/55 border-t sm:border border-slate-800/80 overflow-hidden">
              {renderLegBody(toEnabled ? 'to' : 'from')}
            </div>
          </div>
        )
      )}

      {addingGuest && (onAddGuest || onTogglePracticeGuest) ? (
        <div className={`space-y-2 ${!isCancelled ? 'pt-2.5 border-t border-slate-800/60' : ''}`}>
          {(guestRiders.length > 0 || manualGuestIds.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="ds-footnote font-semibold text-slate-400">On this practice:</span>
              {manualGuestIds.map((gid) => {
                const gPlayer = poolGuests.find((pl) => pl.id === gid);
                if (!gPlayer) return null;
                return (
                  <span
                    key={gid}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-medium"
                  >
                    {gPlayer.name}
                    {isAdmin && !isReadOnly && onTogglePracticeGuest && (
                      <button
                        type="button"
                        onClick={() => onTogglePracticeGuest(practice.id, gid, false)}
                        title="Remove guest from this practice"
                        aria-label={`Remove guest ${gPlayer.name}`}
                        className="px-1 rounded-full text-slate-400 hover:text-rose-400 font-bold"
                      >
                        ×
                      </button>
                    )}
                  </span>
                );
              })}
              {guestRiders.map((g) => (
                <span
                  key={g.id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 font-medium"
                >
                  {g.name}
                  {isAdmin && !isReadOnly && onRemoveGuest && (
                    <button
                      type="button"
                      onClick={() => onRemoveGuest(practice.id, g.id)}
                      title="Remove guest rider"
                      aria-label={`Remove guest ${g.name}`}
                      className="px-1 rounded-full text-slate-400 hover:text-rose-400 font-bold"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
          {availablePoolGuests.length > 0 && onTogglePracticeGuest && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="ds-footnote font-semibold text-slate-400">From Guest Pool:</span>
              {availablePoolGuests.map((gp) => (
                <button
                  key={gp.id}
                  type="button"
                  onClick={() => {
                    onTogglePracticeGuest(practice.id, gp.id, true);
                    setAddingGuest(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 min-h-[32px] rounded-full text-sm font-semibold bg-slate-700/75 hover:bg-blue-600 text-slate-100 transition"
                >
                  <span>+ {gp.name}</span>
                  <span className="px-1 rounded text-[10px] font-bold bg-violet-500/25 text-violet-300">
                    G
                  </span>
                </button>
              ))}
            </div>
          )}
          {onAddGuest && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!guestDraft.trim()) return;
                onAddGuest(practice.id, guestDraft.trim());
                setGuestDraft('');
                setAddingGuest(false);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                maxLength={50}
                value={guestDraft}
                onChange={(e) => setGuestDraft(e.target.value)}
                placeholder="Or type one-off guest name..."
                className="w-full sm:w-auto sm:flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                autoFocus={availablePoolGuests.length === 0}
              />
              <button
                type="submit"
                className="px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddingGuest(false)}
                className="px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      ) : null}

      {isCarpoolMember && (
      <div
        className={`-mx-3.5 px-3.5 sm:mx-0 sm:px-0 sm:bg-transparent sm:pb-1 ${
          !isCancelled && hasAnyCarpool
            ? `bg-slate-950/55 pt-2 sm:pt-0 ${!addingGuest ? 'mt-0! sm:mt-3!' : ''}`
            : 'bg-transparent pb-1'
        }`}
      >
        <div className="sm:hidden h-px bg-gradient-to-r from-transparent via-slate-600/60 to-transparent" />
        {editingNote ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteDraft.trim()) return;
              onAddNote?.(practice.id, noteDraft, isAdmin && noteTeamWide);
              setNoteDraft('');
              setNoteTeamWide(false);
              setEditingNote(false);
            }}
            className="flex flex-wrap items-center gap-2 py-2.5"
          >
            <input
              type="text"
              maxLength={500}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Add a note for this practice (e.g. pickup spot, early dismissal)..."
              className="w-full sm:w-auto sm:flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              autoFocus
            />
            {isAdmin && (
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-700/80 text-xs font-semibold text-slate-200 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={noteTeamWide}
                  onChange={(e) => setNoteTeamWide(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-slate-600 bg-slate-950 text-blue-600 focus:ring-blue-500"
                />
                All Team
              </label>
            )}
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setNoteTeamWide(false);
                setEditingNote(false);
              }}
              className="px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2 py-2.5">
            {!isReadOnly && onAddNote && (
              <button
                onClick={() => {
                  setNoteDraft('');
                  setEditingNote(true);
                  setAddingGuest(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-transparent hover:bg-slate-800/70 border border-slate-700/80 text-slate-300 hover:text-slate-100 transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                + Note
              </button>
            )}
            {isAdmin && !isReadOnly && !isCancelled && hasAnyCarpool && onAddGuest && guestRiders.length < 10 && (
              <button
                type="button"
                onClick={() => {
                  setGuestDraft('');
                  setAddingGuest(true);
                  setEditingNote(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-transparent hover:bg-slate-800/70 border border-slate-700/80 text-slate-300 hover:text-slate-100 transition"
                title="Add a guest or sibling rider for this practice"
              >
                <UserPlus className="w-3.5 h-3.5" />
                + Guest
              </button>
            )}
            {myCarSmsUrl && (
              <a
                href={myCarSmsUrl}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-transparent hover:bg-slate-800/70 border border-slate-700/80 text-slate-300 hover:text-slate-100 transition"
                title="Text parents in your car for this practice"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Text My Car
              </a>
            )}
          </div>
        )}
      </div>
      )}

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Remove practice?"
        message={`Remove practice on ${fullDay}, ${month} ${dateNum}?`}
        confirmLabel="Remove"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onDeletePractice?.(practice.id);
        }}
      />
    </div>
  );
}
