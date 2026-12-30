import React, { useEffect, useRef, useState } from 'react';
import { Bell, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { getNotificationPermission, isPushConfigured } from '../utils/push';

export const TEXT_SCALE_OPTIONS = [
  { key: 'compact', label: 'Compact', value: 0.8824, hint: '15px body' },
  { key: 'default', label: 'Default', value: 1, hint: '17px body' },
  { key: 'comfortable', label: 'Large', value: 1.1176, hint: '19px body' },
  { key: 'large', label: 'XL', value: 1.2353, hint: '21px body' },
];

export const THEME_OPTIONS = [
  { key: 'system', label: 'System' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

export const MAPS_OPTIONS = [
  { key: 'auto', label: 'Auto' },
  { key: 'apple', label: 'Apple' },
  { key: 'google', label: 'Google' },
  { key: 'waze', label: 'Waze' },
];

export const VIEW_OPTIONS = [
  { key: 'cards', label: 'Cards' },
  { key: 'scan', label: 'Scan' },
];

export const ZOOM_MIN = 80;
export const ZOOM_MAX = 150;
export const ZOOM_STEP = 5;

function ToggleRow({ label, hint, checked, disabled = false, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold text-slate-100 leading-snug">
          {label}
        </div>
        {hint && (
          <div className="ds-footnote text-slate-400 leading-snug">{hint}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer disabled:opacity-40 ${
          checked ? 'bg-blue-600' : 'bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function DisplaySettingsModal({
  themeMode = 'system',
  onChangeThemeMode,
  textScaleKey = 'default',
  onChangeTextScale,
  zoomPct = 100,
  onChangeZoomPct,
  viewMode = 'cards',
  onChangeViewMode,
  mapsApp = 'auto',
  onChangeMapsApp,
  isCarpoolMember = false,
  isAdmin = false,
  pushEnabled = true,
  onTogglePushEnabled,
  onEnablePushOnDevice,
  seasonNotifications,
  onUpdateSeasonNotifications,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [enablingPush, setEnablingPush] = useState(false);
  const [permission, setPermission] = useState(() => getNotificationPermission());

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const currentScale =
    TEXT_SCALE_OPTIONS.find((opt) => opt.key === textScaleKey) ||
    TEXT_SCALE_OPTIONS[1];

  const isDefault =
    themeMode === 'system' &&
    textScaleKey === 'default' &&
    zoomPct === 100 &&
    viewMode === 'cards' &&
    mapsApp === 'auto';

  const handleEnableDevice = async () => {
    if (!onEnablePushOnDevice) return;
    setEnablingPush(true);
    try {
      await onEnablePushOnDevice();
    } finally {
      setPermission(getNotificationPermission());
      setEnablingPush(false);
    }
  };

  const permissionBadge =
    permission === 'granted'
      ? { text: 'Allowed', cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' }
      : permission === 'denied'
        ? { text: 'Blocked', cls: 'bg-rose-500/15 text-rose-400 border-rose-500/30' }
        : permission === 'unsupported'
          ? { text: 'Unavailable', cls: 'bg-slate-800 text-slate-400 border-slate-700' }
          : { text: 'Not enabled', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };

  const needsSubEnabled = seasonNotifications?.needsSubEnabled !== false;
  const nightBeforeEnabled = seasonNotifications?.nightBeforeEnabled !== false;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-label="Preferences"
      className="fixed inset-0 m-auto p-0 w-[calc(100%-1.5rem)] max-w-md max-h-[86dvh] bg-transparent border-0 overflow-hidden rounded-2xl shadow-2xl"
    >
      <div className="w-full max-h-[86dvh] flex flex-col rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 shrink-0 touch-none">
          <h2 className="text-[20px] font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-400" />
            Preferences
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto overscroll-y-contain space-y-4">
          {/* Appearance */}
          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-bold text-slate-400">
              Appearance
            </div>
            <div className="rounded-xl settings-list-card border border-slate-800 divide-y divide-slate-800/70 overflow-hidden">
              {/* Theme */}
              <div className="px-3.5 py-3 space-y-2">
                <div className="text-[15px] font-semibold text-slate-100">
                  Theme
                </div>
                <div
                  role="radiogroup"
                  aria-label="Theme"
                  className="grid grid-cols-3 gap-1.5"
                >
                  {THEME_OPTIONS.map((opt) => {
                    const active = opt.key === themeMode;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeThemeMode(opt.key)}
                        className={`px-2 py-1.5 rounded-full text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Text Size */}
              <div className="px-3.5 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-slate-100">
                    Text Size
                  </span>
                  <span className="ds-footnote text-slate-400 tabular-nums">
                    {currentScale.label} · {currentScale.hint}
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Text Size"
                  className="grid grid-cols-4 gap-1.5"
                >
                  {TEXT_SCALE_OPTIONS.map((opt) => {
                    const active = opt.key === textScaleKey;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeTextScale(opt.key)}
                        className={`px-1.5 py-1.5 rounded-full text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* App Zoom */}
              <div className="px-3.5 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-slate-100">
                    App Zoom
                  </span>
                  <span className="text-[15px] font-bold text-blue-400 tabular-nums">
                    {zoomPct}%
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeZoomPct(Math.max(ZOOM_MIN, zoomPct - ZOOM_STEP))
                    }
                    disabled={zoomPct <= ZOOM_MIN}
                    aria-label="Zoom out"
                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-bold text-base flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={ZOOM_MIN}
                    max={ZOOM_MAX}
                    step={ZOOM_STEP}
                    value={zoomPct}
                    onChange={(e) => onChangeZoomPct(Number(e.target.value))}
                    aria-label="App Zoom percentage"
                    className="flex-1 accent-blue-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChangeZoomPct(Math.min(ZOOM_MAX, zoomPct + ZOOM_STEP))
                    }
                    disabled={zoomPct >= ZOOM_MAX}
                    aria-label="Zoom in"
                    className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-bold text-base flex items-center justify-center shrink-0 transition cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Defaults */}
          <div className="space-y-1.5">
            <div className="px-1 text-[13px] font-bold text-slate-400">
              Defaults
            </div>
            <div className="rounded-xl settings-list-card border border-slate-800 divide-y divide-slate-800/70 overflow-hidden">
              {/* Practices View */}
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                <span className="text-[15px] font-semibold text-slate-100">
                  Practices View
                </span>
                <div
                  role="radiogroup"
                  aria-label="Default Practices View"
                  className="inline-flex items-center gap-1"
                >
                  {VIEW_OPTIONS.map((opt) => {
                    const active = opt.key === viewMode;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeViewMode(opt.key)}
                        className={`px-3 py-1 rounded-full text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Maps App */}
              <div className="px-3.5 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-semibold text-slate-100">
                    Maps App
                  </span>
                  <span className="ds-footnote text-slate-400">
                    For routes &amp; stops
                  </span>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Default Maps App"
                  className="grid grid-cols-4 gap-1.5"
                >
                  {MAPS_OPTIONS.map((opt) => {
                    const active = opt.key === mapsApp;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeMapsApp(opt.key)}
                        className={`px-1.5 py-1.5 rounded-full text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Notifications */}
          {(isCarpoolMember || isAdmin) && (
            <div className="space-y-1.5">
              <div className="px-1 text-[13px] font-bold text-slate-400 flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-blue-400" />
                Notifications
              </div>
              <div className="rounded-xl settings-list-card border border-slate-800 divide-y divide-slate-800/70 overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-slate-100">
                      This Device
                    </div>
                    <div className="ds-footnote text-slate-400">
                      Browser push permission
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[12px] font-semibold border whitespace-nowrap ${permissionBadge.cls}`}
                    >
                      {permissionBadge.text}
                    </span>
                    {permission === 'default' &&
                      isPushConfigured() &&
                      onEnablePushOnDevice && (
                        <button
                          type="button"
                          disabled={enablingPush}
                          onClick={handleEnableDevice}
                          className="px-3 py-1 rounded-full text-[13px] font-semibold bg-blue-600 hover:opacity-90 disabled:opacity-50 text-white transition whitespace-nowrap cursor-pointer"
                        >
                          {enablingPush ? 'Enabling…' : 'Enable'}
                        </button>
                      )}
                  </div>
                </div>

                {isCarpoolMember && onTogglePushEnabled && (
                  <ToggleRow
                    label="Receive Carpool Alerts"
                    hint="Needs Sub & night-before reminders for me"
                    checked={pushEnabled}
                    onToggle={onTogglePushEnabled}
                  />
                )}

                {isAdmin && onUpdateSeasonNotifications && (
                  <>
                    <ToggleRow
                      label="Season: Needs Sub Alerts"
                      hint="Admin setting for all carpool drivers"
                      checked={needsSubEnabled}
                      onToggle={(next) =>
                        onUpdateSeasonNotifications({
                          needsSubEnabled: next,
                          nightBeforeEnabled,
                        })
                      }
                    />
                    <ToggleRow
                      label="Season: 6 PM Reminders"
                      hint="Admin setting for night-before sweep"
                      checked={nightBeforeEnabled}
                      onToggle={(next) =>
                        onUpdateSeasonNotifications({
                          needsSubEnabled,
                          nightBeforeEnabled: next,
                        })
                      }
                    />
                  </>
                )}
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={isDefault}
              onClick={() => {
                onChangeThemeMode('system');
                onChangeTextScale('default');
                onChangeZoomPct(100);
                onChangeViewMode('cards');
                onChangeMapsApp('auto');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[14px] font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-[14px] font-semibold bg-blue-600 hover:opacity-90 text-white transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
