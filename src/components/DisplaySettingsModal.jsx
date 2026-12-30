import React, { useEffect, useRef } from 'react';
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';

export const TEXT_SCALE_OPTIONS = [
  { key: 'compact', label: 'Compact', value: 0.8824, hint: '15px body' },
  { key: 'default', label: 'Default', value: 1, hint: '17px body' },
  { key: 'comfortable', label: 'Large', value: 1.1176, hint: '19px body' },
  { key: 'large', label: 'XL', value: 1.2353, hint: '21px body' },
];

export const ZOOM_MIN = 80;
export const ZOOM_MAX = 150;
export const ZOOM_STEP = 5;

export default function DisplaySettingsModal({
  textScaleKey,
  onChangeTextScale,
  zoomPct,
  onChangeZoomPct,
  onClose,
}) {
  const dialogRef = useRef(null);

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
  const isDefault = textScaleKey === 'default' && zoomPct === 100;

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
      aria-label="Display Settings"
      className="fixed inset-0 m-auto p-0 w-[calc(100%-1.5rem)] max-w-md max-h-[84dvh] bg-transparent border-0 overflow-hidden rounded-2xl shadow-2xl"
    >
      <div className="w-full flex flex-col rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 shrink-0 touch-none">
          <h2 className="text-[20px] font-bold tracking-tight text-slate-100 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-400" />
            Display
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close display settings"
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto overscroll-y-contain space-y-4">
          <p className="text-[13px] text-slate-400">
            Customize readability for this device. Changes save automatically.
          </p>

          {/* Grouped settings card — Text Size */}
          <div className="rounded-xl settings-list-card border border-slate-800 overflow-hidden">
            <div className="px-3.5 py-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] font-semibold text-slate-100">
                  Text Size
                </span>
                <span className="text-[13px] text-slate-400 tabular-nums">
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
                      className={`px-2 py-2 rounded-full text-[14px] font-semibold transition whitespace-nowrap cursor-pointer ${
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

            <div className="border-t border-slate-800/80 px-3.5 py-2.5 bg-slate-950/40">
              <p className="text-sm font-medium text-slate-200 leading-snug">
                Tue, Dec 29 · 7:15 – 9:15 PM · Melrose Gym
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Preview scales with both Text Size and App Zoom.
              </p>
            </div>
          </div>

          {/* Grouped settings card — App Zoom */}
          <div className="rounded-xl settings-list-card border border-slate-800 px-3.5 py-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[16px] font-semibold text-slate-100">
                  App Zoom
                </div>
                <div className="text-[13px] text-slate-400">
                  Scales layout, buttons, and spacing
                </div>
              </div>
              <span className="text-[15px] font-bold text-blue-400 tabular-nums">
                {zoomPct}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onChangeZoomPct(Math.max(ZOOM_MIN, zoomPct - ZOOM_STEP))}
                disabled={zoomPct <= ZOOM_MIN}
                aria-label="Zoom out"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-bold text-base flex items-center justify-center shrink-0 transition cursor-pointer"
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
                onClick={() => onChangeZoomPct(Math.min(ZOOM_MAX, zoomPct + ZOOM_STEP))}
                disabled={zoomPct >= ZOOM_MAX}
                aria-label="Zoom in"
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-100 font-bold text-base flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={isDefault}
              onClick={() => {
                onChangeTextScale('default');
                onChangeZoomPct(100);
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
