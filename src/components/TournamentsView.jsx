import React, { useState } from 'react';
import { CalendarPlus, MapPin, Pencil, Plus, Sparkles, Trash2, Trophy, X } from 'lucide-react';
import ConfirmModal from './ConfirmModal';
import { exportTournamentIcs } from '../utils/calendar';
import { getMapUrl } from '../utils/maps';
import { DEFAULT_2627_TOURNAMENTS } from '../utils/schedule';

const EMPTY_FORM = {
  existingId: null,
  name: '',
  dateLabel: '',
  sortDate: '',
  location: '',
  address: '',
  notes: '',
};

export default function TournamentsView({
  tournaments,
  isAdmin,
  onSaveTournament,
  onDeleteTournament,
  onSeedTournaments,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  const openAdd = () => {
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (t) => {
    setForm({
      existingId: t.id,
      name: t.name || '',
      dateLabel: t.dateLabel || '',
      sortDate: t.sortDate || '',
      location: t.location || '',
      address: t.address || '',
      notes: t.notes || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.dateLabel.trim() || !form.sortDate.trim()) return;
    setSaving(true);
    try {
      await onSaveTournament(form);
      setFormOpen(false);
      setForm(EMPTY_FORM);
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedTournaments(DEFAULT_2627_TOURNAMENTS);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 border border-slate-800 p-4">
        <div>
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-blue-400" />
            Tournament Schedule
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {tournaments.length} {tournaments.length === 1 ? 'tournament' : 'tournaments'} scheduled
          </p>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            {tournaments.length === 0 && (
              <button
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                {seeding ? 'Loading...' : 'Load 26/27 Tournaments'}
              </button>
            )}
            <button
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 hover:bg-blue-500 text-white transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Tournament
            </button>
          </div>
        )}
      </div>

      {tournaments.length === 0 ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-sm text-slate-400">
          No tournaments added yet.
        </div>
      ) : (
        <div className="space-y-5">
          {(() => {
            const now = new Date();
            const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            const nextId = tournaments.find((t) => (t.sortDate || '') >= todayIso)?.id || null;

            return tournaments.map((t) => {
              const hasLocation = t.location && t.location.toUpperCase() !== 'TBD';
              const [monthPart, ...restParts] = (t.dateLabel || '').split(' ');
              const dayPart = restParts.join(' ');
              const isNext = t.id === nextId;
              const isPast = Boolean(t.sortDate && t.sortDate < todayIso);

              return (
                <div
                  key={t.id}
                  className={`rounded-2xl bg-slate-900 border ${
                    isNext ? 'border-blue-500/55' : 'border-slate-700/80'
                  } ${isPast ? 'opacity-65' : ''} p-3.5 sm:p-4 space-y-3 min-w-0 overflow-hidden`}
                >
                  <div className="-mx-3.5 -mt-3.5 sm:-mx-4 sm:-mt-4 px-3.5 sm:px-4 py-3 bg-slate-800/65 border-b border-slate-700/70 flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-14 h-11 rounded-xl ${
                        isNext
                          ? 'bg-blue-500/15 border border-blue-500/30'
                          : 'bg-slate-950 border border-slate-800/80'
                      } flex flex-col items-center justify-center shrink-0`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider leading-none ${
                          isNext ? 'text-blue-400' : 'text-slate-400'
                        }`}
                      >
                        {monthPart}
                      </span>
                      <span className="text-sm font-extrabold text-slate-100 leading-tight mt-0.5 whitespace-nowrap">
                        {dayPart || 'TBD'}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                          <h3 className="font-bold text-lg leading-tight text-slate-100">
                            {t.name}
                          </h3>
                          {isNext && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider leading-tight bg-blue-600 text-white shrink-0">
                              Next
                            </span>
                          )}
                        </div>

                        {isAdmin && (
                          <div className="flex items-center gap-0.5 shrink-0 -mr-1.5 -my-0.5">
                            <button
                              onClick={() => openEdit(t)}
                              className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition"
                              title="Edit tournament"
                              aria-label="Edit tournament"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setPendingDelete(t)}
                              className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition"
                              title="Delete tournament"
                              aria-label="Delete tournament"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="text-[13px] text-slate-400 mt-1">
                        {t.dateLabel}
                        {t.sortDate ? `, ${t.sortDate.slice(0, 4)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      {t.location ? (
                        hasLocation ? (
                          <a
                            href={getMapUrl(t.location, t.address)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-400 hover:opacity-80 transition-opacity leading-snug"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {t.location}{' '}
                              <span className="text-slate-400 font-normal">↗</span>
                            </span>
                          </a>
                        ) : t.address ? (
                          <a
                            href={getMapUrl(t.address)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-400 hover:opacity-80 transition-opacity leading-snug"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {t.address}{' '}
                              <span className="text-slate-400 font-normal">↗</span>
                            </span>
                          </a>
                        ) : (
                          <span className="text-[13px] text-slate-400">{t.location}</span>
                        )
                      ) : null}
                    </div>

                    <button
                      onClick={() => exportTournamentIcs(t)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-semibold bg-transparent hover:bg-slate-800/70 border border-slate-700/80 text-slate-300 hover:text-slate-100 transition shrink-0"
                      title="Add to calendar (.ics)"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-blue-400" />
                      + Calendar
                    </button>
                  </div>

                  {t.notes && (
                    <div className="rounded-xl bg-slate-950/70 border border-slate-800/90 px-3 py-2 text-[13px] text-slate-300 break-words">
                      {t.notes}
                    </div>
                  )}
                </div>
              );
            });
          })()}
        </div>
      )}

      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4"
          onClick={(e) => e.target === e.currentTarget && setFormOpen(false)}
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto  rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-slate-100">
                {form.existingId ? 'Edit Tournament' : 'Add Tournament'}
              </h3>
              <button
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Tournament Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Wicked Good"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Date Label
                  </label>
                  <input
                    type="text"
                    required
                    value={form.dateLabel}
                    onChange={(e) => setForm((f) => ({ ...f, dateLabel: e.target.value }))}
                    placeholder="Dec 12–13"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Start Date (for sorting)
                  </label>
                  <input
                    type="date"
                    required
                    value={form.sortDate}
                    onChange={(e) => setForm((f) => ({ ...f, sortDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  placeholder="Providence, RI"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Address (optional)
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder="e.g. 1 Sabin St, Providence, RI 02903"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Notes (optional)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Venue, hotel block, or wave time"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-1.5 rounded-full text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-full text-sm font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Remove tournament?"
        message={pendingDelete ? `Remove "${pendingDelete.name}" from the schedule?` : ''}
        confirmLabel="Remove"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          const target = pendingDelete;
          setPendingDelete(null);
          if (target) onDeleteTournament(target.id);
        }}
      />
    </div>
  );
}

