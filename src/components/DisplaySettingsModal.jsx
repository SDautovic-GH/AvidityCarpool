import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Contrast,
  LayoutGrid,
  LogOut,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import { getNotificationPermission, isPushConfigured } from '../utils/push';

export const TEXT_SCALE_OPTIONS = [
  { key: 'compact', label: 'Compact', value: 0.8824 },
  { key: 'default', label: 'Default', value: 1 },
  { key: 'comfortable', label: 'Large', value: 1.1176 },
  { key: 'large', label: 'XL', value: 1.2353 },
];

export const THEME_OPTIONS = [
  { key: 'system', label: 'Auto' },
  { key: 'light', label: 'Light' },
  { key: 'dark', label: 'Dark' },
];

export const MAPS_OPTIONS = [
  { key: 'auto', label: 'Auto' },
  { key: 'apple', label: 'Apple Maps' },
  { key: 'google', label: 'Google Maps' },
  { key: 'waze', label: 'Waze' },
];

export const VIEW_OPTIONS = [
  { key: 'cards', label: 'Cards' },
  { key: 'scan', label: 'Scan' },
];

export const ZOOM_MIN = 80;
export const ZOOM_MAX = 150;
export const ZOOM_STEP = 5;

function PillSelectRow({ label, hint, value, onChange, options, ariaLabel }) {
  return (
    <div className="settings-row">
      <div className="min-w-0">
        <div className="settings-row-label">{label}</div>
        {hint && <div className="settings-row-hint">{hint}</div>}
      </div>
      <div className="settings-pill-select-wrap">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label={ariaLabel || label}
          className="appearance-none settings-pill-select"
        >
          {options.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5" />
      </div>
    </div>
  );
}

function ToggleRow({ label, hint, checked, disabled = false, onToggle }) {
  return (
    <div className="settings-row">
      <div className="min-w-0">
        <div className="settings-row-label">{label}</div>
        {hint && <div className="settings-row-hint">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition cursor-pointer disabled:opacity-40 ${
          checked ? 'bg-emerald-500' : 'bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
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
  userEmail = '',
  onOpenGuide,
  onSignOut,
  onClose,
}) {
  const dialogRef = useRef(null);
  const [section, setSection] = useState('appearance');
  const [mobileLevel, setMobileLevel] = useState('root');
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

  const selectSection = (id) => {
    setSection(id);
    setMobileLevel('detail');
  };

  const navGroups = [
    {
      label: 'Preferences',
      items: [
        { id: 'appearance', label: 'Appearance', icon: Contrast },
        { id: 'defaults', label: 'Practices & Maps', icon: LayoutGrid },
        ...(isCarpoolMember || isAdmin
          ? [{ id: 'notifications', label: 'Notifications', icon: Bell }]
          : []),
      ],
    },
    {
      label: 'System',
      items: [{ id: 'account', label: 'General & Account', icon: Settings }],
    },
  ];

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
      aria-label="Settings"
      className="settings-dialog"
    >
      <div className="settings-dialog-inner" data-mobile-level={mobileLevel}>
        {/* Header */}
        <div className="settings-header">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileLevel('root')}
              className="settings-back-btn items-center gap-1 px-2.5 py-1.5 rounded-full text-[15px] font-medium text-blue-400 hover:bg-slate-800/70 transition cursor-pointer"
              aria-label="Back to Settings"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Settings</span>
            </button>
            <h2 className="settings-header-title">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-full border border-slate-700/80 flex items-center justify-center text-slate-300 hover:bg-slate-800 hover:text-slate-100 transition cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-blue-500/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: 2-pane desktop / 2-level drill-down mobile */}
        <div className="settings-body">
          <nav className="settings-nav" aria-label="Settings sections">
            <div className="settings-nav-groups">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <div className="settings-nav-group-label">{group.label}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectSection(item.id)}
                          aria-current={active ? 'page' : undefined}
                          className="settings-nav-item"
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="settings-nav-item-label">
                              {item.label}
                            </span>
                          </span>
                          <ChevronRight className="settings-nav-chevron w-4 h-4 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="settings-nav-footer">Avidity Carpool</div>
          </nav>

          <div className="settings-detail">
            {section === 'appearance' && (
              <div key="appearance" className="settings-pane-fade">
                <h3 className="settings-detail-title">Appearance</h3>
                <p className="settings-detail-subtitle">
                  Theme, zoom, and typography.
                </p>

                <div className="rounded-xl settings-list-card divide-y divide-slate-800/70 overflow-hidden">
                  <PillSelectRow
                    label="Theme"
                    value={themeMode}
                    onChange={onChangeThemeMode}
                    options={THEME_OPTIONS}
                  />

                  {/* App Zoom with inline stepper + full-width slider */}
                  <div className="px-4 py-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="settings-row-label">App Zoom</span>
                      <div className="settings-zoom-stepper">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeZoomPct(Math.max(ZOOM_MIN, zoomPct - ZOOM_STEP))
                          }
                          disabled={zoomPct <= ZOOM_MIN}
                          aria-label="Zoom out"
                          className="w-7 h-7 rounded-full hover:bg-slate-800/70 disabled:opacity-35 text-slate-300 font-semibold text-base flex items-center justify-center cursor-pointer transition"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeZoomPct(100)}
                          title="Reset zoom to 100%"
                          className="px-2 text-[14px] font-semibold text-blue-400 tabular-nums cursor-pointer"
                        >
                          {zoomPct}%
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeZoomPct(Math.min(ZOOM_MAX, zoomPct + ZOOM_STEP))
                          }
                          disabled={zoomPct >= ZOOM_MAX}
                          aria-label="Zoom in"
                          className="w-7 h-7 rounded-full hover:bg-slate-800/70 disabled:opacity-35 text-slate-300 font-semibold text-base flex items-center justify-center cursor-pointer transition"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={ZOOM_MIN}
                      max={ZOOM_MAX}
                      step={ZOOM_STEP}
                      value={zoomPct}
                      onChange={(e) => onChangeZoomPct(Number(e.target.value))}
                      aria-label="App Zoom percentage"
                      className="settings-range"
                    />
                  </div>

                  <PillSelectRow
                    label="Text Size"
                    value={textScaleKey}
                    onChange={onChangeTextScale}
                    options={TEXT_SCALE_OPTIONS}
                  />
                </div>
              </div>
            )}

            {section === 'defaults' && (
              <div key="defaults" className="settings-pane-fade">
                <h3 className="settings-detail-title">Practices &amp; Maps</h3>
                <p className="settings-detail-subtitle">
                  Default list view and navigation app for routes and stops.
                </p>

                <div className="rounded-xl settings-list-card divide-y divide-slate-800/70 overflow-hidden">
                  <PillSelectRow
                    label="Practices View"
                    hint="Choose Cards for detail or Scan for quick overview"
                    value={viewMode}
                    onChange={onChangeViewMode}
                    options={VIEW_OPTIONS}
                  />

                  <PillSelectRow
                    label="Default Maps App"
                    hint="Used for practice gyms, tournaments, and pickup stops"
                    value={mapsApp}
                    onChange={onChangeMapsApp}
                    options={MAPS_OPTIONS}
                  />
                </div>
              </div>
            )}

            {section === 'notifications' && (
              <div key="notifications" className="settings-pane-fade">
                <h3 className="settings-detail-title">Notifications</h3>
                <p className="settings-detail-subtitle">
                  Urgent Needs Sub alerts and 6:00 PM night-before reminders.
                </p>

                <div className="rounded-xl settings-list-card divide-y divide-slate-800/70 overflow-hidden">
                  <div className="settings-row">
                    <div className="min-w-0">
                      <div className="settings-row-label">This Device</div>
                      <div className="settings-row-hint">
                        Browser push notification permission
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[12px] font-semibold border whitespace-nowrap ${permissionBadge.cls}`}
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
                      hint="Mute or unmute push alerts for your account"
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

            {section === 'account' && (
              <div key="account" className="settings-pane-fade">
                <h3 className="settings-detail-title">General &amp; Account</h3>
                <p className="settings-detail-subtitle">
                  Help guide, local display defaults, and session controls.
                </p>

                <div className="rounded-xl settings-list-card divide-y divide-slate-800/70 overflow-hidden">
                  {userEmail && (
                    <div className="settings-row">
                      <div className="min-w-0">
                        <div className="settings-row-label">Signed In As</div>
                        <div className="settings-row-hint truncate">{userEmail}</div>
                      </div>
                    </div>
                  )}

                  {onOpenGuide && (
                    <div className="settings-row">
                      <div className="min-w-0">
                        <div className="settings-row-label">User Guide</div>
                        <div className="settings-row-hint">
                          Quick walkthrough of driving, riding, and alerts
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenGuide();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[14px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-100 transition whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                        Open Guide
                      </button>
                    </div>
                  )}

                  <div className="settings-row">
                    <div className="min-w-0">
                      <div className="settings-row-label">Reset Preferences</div>
                      <div className="settings-row-hint">
                        Restore Auto theme, 100% zoom, and default views
                      </div>
                    </div>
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
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[14px] font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 transition whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>

                  {onSignOut && (
                    <div className="settings-row">
                      <div className="min-w-0">
                        <div className="settings-row-label">Sign Out</div>
                        <div className="settings-row-hint">
                          End your session on this device
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSignOut();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[14px] font-semibold bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 transition whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
