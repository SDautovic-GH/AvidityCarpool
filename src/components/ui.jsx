import React from 'react';

const BUTTON_VARIANTS = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  danger:
    'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold bg-rose-600 hover:bg-rose-500 text-white transition whitespace-nowrap disabled:opacity-50 cursor-pointer',
  warning:
    'inline-flex items-center justify-center gap-1.5 rounded-full font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition whitespace-nowrap disabled:opacity-50 cursor-pointer',
};

const BUTTON_SIZES = {
  md: 'min-h-[34px] px-4 py-2 text-[15px]',
  sm: 'text-sm px-3.5 py-1 min-h-[32px]',
  xs: 'text-xs px-3 py-1 min-h-[28px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const variantCls = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary;
  // .btn-primary and .btn-secondary already provide md defaults in @layer components
  const sizeCls =
    (variant === 'primary' || variant === 'secondary') && size === 'md'
      ? ''
      : BUTTON_SIZES[size] || '';
  return (
    <button
      type={type}
      className={`${variantCls} ${sizeCls} ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}

const BADGE_TONES = {
  primary: 'bg-[var(--btn-primary-bg)] text-white font-bold uppercase tracking-wider leading-tight',
  success: 'bg-emerald-500/15 text-emerald-400 font-semibold leading-none',
  warning: 'bg-amber-500/20 text-amber-300 font-bold leading-tight',
  danger: 'bg-rose-500/15 text-rose-400 font-semibold leading-tight',
  neutral: 'bg-[var(--btn-secondary-bg)] text-[var(--btn-secondary-fg)] font-semibold leading-tight',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
  ...props
}) {
  const toneCls = BADGE_TONES[tone] || BADGE_TONES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap ${toneCls} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}

export function SegmentedControl({
  options = [],
  value,
  onChange,
  ariaLabel,
  className = '',
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex p-0.5 rounded-full bg-slate-900 text-sm font-semibold ${className}`.trim()}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 min-h-[32px] rounded-full transition whitespace-nowrap cursor-pointer ${
              active
                ? 'bg-[var(--btn-primary-bg)] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5" />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
