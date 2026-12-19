import {
  forwardRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  FlaskConical,
  Loader2,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { UI_DICT, formatNum, localizeText } from '../../data/i18n';
import { sanitizeExternalUrl } from '../../logic/validation';
import type {
  AlumniJourney,
  ArrivalTask,
  Fact,
  Language,
  Source,
  VerificationStatus,
} from '../../types/domain';

/* Button */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading, className = '', children, disabled, ...props }, ref) => {
    const base =
      'inline-flex items-center justify-center gap-2 font-medium rounded-[10px] transition-colors duration-150 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-[#237A52] text-white hover:bg-[#1D6846] border border-transparent',
      secondary: 'bg-white text-[#14352A] border border-[#D5E8DC] hover:bg-[#EEF7F1]',
      ghost: 'bg-transparent text-[#237A52] hover:bg-[#EEF7F1] border border-transparent',
      danger: 'bg-[#B3362F] text-white hover:bg-[#962B25] border border-transparent',
    };
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'text-sm px-3 py-1.5 min-h-[36px]',
      md: 'text-sm px-4 py-2 min-h-[42px]',
      lg: 'text-base px-5 py-2.5 min-h-[48px]',
    };
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';

/* Inputs */
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className = '', ...props }, ref) => (
    <input
      ref={ref}
      className={`w-full rounded-[10px] border border-[#D5E8DC] bg-white px-3.5 py-2.5 text-sm text-[#14352A] placeholder:text-[#4F6B5E]/70 min-h-[44px] focus:border-[#237A52] focus:outline-none ${className}`}
      {...props}
    />
  ),
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className = '', ...props }, ref) => (
    <textarea
      ref={ref}
      className={`w-full rounded-[10px] border border-[#D5E8DC] bg-white px-3.5 py-2.5 text-sm text-[#14352A] placeholder:text-[#4F6B5E]/70 min-h-[96px] focus:border-[#237A52] focus:outline-none ${className}`}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className = '', children, ...props }, ref) => (
    <select
      ref={ref}
      className={`w-full rounded-[10px] border border-[#D5E8DC] bg-white px-3.5 py-2.5 text-sm text-[#14352A] min-h-[44px] focus:border-[#237A52] focus:outline-none cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';

/* SegmentedControl */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (val: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 rounded-[10px] bg-[#EEF7F1] p-1 border border-[#D5E8DC] ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className={`px-3 py-1.5 text-sm font-medium rounded-[8px] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[34px] ${
              active
                ? 'bg-white text-[#14352A] shadow-[0_1px_2px_rgba(20,53,42,0.08)]'
                : 'text-[#4F6B5E] hover:text-[#14352A]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* Checkbox */
export function Checkbox({
  checked,
  onChange,
  label,
  className = '',
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  className?: string;
}) {
  return (
    <label className={`inline-flex items-start gap-2.5 cursor-pointer select-none min-h-[36px] ${className}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors ${
          checked
            ? 'bg-[#237A52] border-[#237A52] text-white'
            : 'bg-white border-[#A9DBBE] hover:border-[#237A52]'
        }`}
      >
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
      </button>
      <span className="text-sm text-[#14352A] leading-snug">{label}</span>
    </label>
  );
}

/* Switch */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
        checked ? 'bg-[#237A52] border-[#237A52]' : 'bg-[#D5E8DC] border-[#D5E8DC]'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-0.5 rtl:-translate-x-0.5'
        }`}
      />
    </button>
  );
}

/* Chip & Verification Badge */
export function Chip({
  children,
  active,
  onClick,
  className = '',
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          active
            ? 'bg-[#237A52] text-white border-[#237A52]'
            : 'bg-white text-[#14352A] border-[#D5E8DC] hover:bg-[#EEF7F1]'
        } ${className}`}
      >
        {children}
      </button>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#EEF7F1] text-[#14352A] whitespace-nowrap shrink-0 ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({
  status,
  language,
  corroboratingCount,
  isSample,
  urduNumerals = false,
}: {
  status: VerificationStatus;
  language: Language;
  corroboratingCount?: number;
  isSample?: boolean;
  urduNumerals?: boolean;
}) {
  const dict = UI_DICT[language].status;

  const badgeMap: Record<
    VerificationStatus,
    { label: string; classes: string; Icon: typeof ShieldCheck }
  > = {
    verified: {
      label: dict.verified,
      classes: 'bg-[#E3F3E9] text-[#237A52]',
      Icon: ShieldCheck,
    },
    alumni_reported: {
      label:
        corroboratingCount && corroboratingCount > 0
          ? `${dict.alumni_reported} (${formatNum(corroboratingCount, language, urduNumerals)})`
          : dict.alumni_reported,
      classes: 'bg-[#E8F3F8] text-[#2F6F8F]',
      Icon: Users,
    },
    needs_review: {
      label: dict.needs_review,
      classes: 'bg-[#FFF6E0] text-[#B7791F]',
      Icon: Clock,
    },
    disputed: {
      label: dict.disputed,
      classes: 'bg-[#FDECEA] text-[#B3362F]',
      Icon: AlertTriangle,
    },
  };

  const { label, classes, Icon } = badgeMap[status];
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap shrink-0 ${classes}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        {label}
      </span>
      {isSample && (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium bg-[#ECEFED] text-[#4F6B5E] whitespace-nowrap shrink-0">
          <FlaskConical className="h-3 w-3 shrink-0" strokeWidth={1.75} />
          {dict.sample}
        </span>
      )}
    </span>
  );
}

/* Card */
export function Card({
  children,
  className = '',
  soft = false,
}: {
  children: ReactNode;
  className?: string;
  soft?: boolean;
}) {
  return (
    <div
      className={`rounded-[12px] border border-[#D5E8DC] p-5 sm:p-6 ${
        soft ? 'bg-[#EEF7F1]' : 'bg-white shadow-[0_1px_2px_rgba(20,53,42,0.06)]'
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* Tabs */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (val: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex items-center gap-1 overflow-x-auto border-b border-[#D5E8DC] pb-px"
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              active
                ? 'border-[#237A52] text-[#237A52]'
                : 'border-transparent text-[#4F6B5E] hover:text-[#14352A]'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className="text-xs text-[#4F6B5E] tabular-nums">({tab.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* Accordion */
export function AccordionItem({
  title,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-[#D5E8DC] last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 py-3.5 text-start text-sm font-semibold text-[#14352A] hover:text-[#237A52] cursor-pointer min-h-[44px]"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#4F6B5E] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
        />
      </button>
      {open && <div className="pb-4 text-sm text-[#4F6B5E]">{children}</div>}
    </div>
  );
}

/* Modal (bottom sheet on mobile) */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-[#14352A]/35 backdrop-blur-[2px] p-0 md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} max-h-[88vh] overflow-y-auto rounded-t-[20px] md:rounded-[12px] bg-white border border-[#D5E8DC] shadow-[0_8px_24px_rgba(20,53,42,0.14)]`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[#D5E8DC]" />
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#D5E8DC] bg-white px-5 py-3.5">
          <h2 className="text-base font-semibold text-[#14352A]">{title}</h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[#4F6B5E] hover:bg-[#EEF7F1] cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* SideDrawer */
export function SideDrawer({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="no-print fixed inset-0 z-[75] flex justify-end bg-[#14352A]/30 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-white border-s border-[#D5E8DC] shadow-[0_8px_24px_rgba(20,53,42,0.14)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#D5E8DC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#14352A]">{title}</h2>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[#4F6B5E] hover:bg-[#EEF7F1] cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

/* Tooltip */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full mb-2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 whitespace-nowrap rounded-[8px] bg-[#14352A] px-2.5 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 z-30"
      >
        {text}
      </span>
    </span>
  );
}

/* ProgressRing & ProgressBar */
export function ProgressRing({
  percent,
  size = 84,
  stroke = 7,
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E3F3E9" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#237A52"
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-300"
        />
      </svg>
      <span className="absolute text-sm font-semibold text-[#14352A] tabular-nums">
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}

export function ProgressBar({ percent, tone = 'green' }: { percent: number; tone?: 'green' | 'warning' | 'danger' }) {
  const clamped = Math.max(0, Math.min(100, percent));
  const color =
    tone === 'danger' ? 'bg-[#B3362F]' : tone === 'warning' ? 'bg-[#B7791F]' : 'bg-[#237A52]';
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E3F3E9]">
      <div className={`h-full rounded-full transition-all duration-300 ${color}`} style={{ width: `${clamped}%` }} />
    </div>
  );
}

/* Stepper */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2 w-full">
      {steps.map((label, idx) => {
        const done = idx < current;
        const active = idx === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 min-w-0">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                done || active
                  ? 'bg-[#237A52] text-white'
                  : 'bg-[#EEF7F1] text-[#4F6B5E] border border-[#D5E8DC]'
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : idx + 1}
            </span>
            <span className={`hidden sm:inline text-xs truncate ${active ? 'font-semibold text-[#14352A]' : 'text-[#4F6B5E]'}`}>
              {label}
            </span>
            {idx < steps.length - 1 && (
              <span className={`h-px flex-1 ${done ? 'bg-[#237A52]' : 'bg-[#D5E8DC]'}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/* Timeline */
export function Timeline({ items }: { items: { period: string; label: string }[] }) {
  return (
    <ol className="space-y-3 border-s border-[#D5E8DC] ps-4 ms-2">
      {items.map((item, i) => (
        <li key={`${item.period}-${i}`} className="relative">
          <span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#3FAE7A] border-2 border-white" />
          <p className="text-xs font-medium text-[#4F6B5E] tabular-nums">{item.period}</p>
          <p className="text-sm text-[#14352A]">{item.label}</p>
        </li>
      ))}
    </ol>
  );
}

/* EmptyState, ErrorState, Skeleton, Avatar */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#CBE9D6] bg-[#F1F9F4]/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#237A52] border border-[#D5E8DC]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#14352A]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#4F6B5E]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[#E8B1AD] bg-[#FDECEA] p-5 text-[#8B241F]">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.75} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return <div className={`animate-pulse rounded-[8px] bg-[#E3F3E9] ${className}`} />;
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  const sz =
    size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-10 w-10 text-sm';
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#E3F3E9] font-semibold text-[#237A52] border border-[#CBE9D6] ${sz}`}
      aria-hidden="true"
    >
      {initials || 'S'}
    </span>
  );
}

/* Breadcrumbs */
export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-sm text-[#4F6B5E] mb-3">
      {items.map((item, idx) => (
        <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180 opacity-60" strokeWidth={1.75} />}
          {item.to ? (
            <Link to={item.to} className="hover:text-[#237A52] transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="text-[#14352A] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

/* Pagination */
export function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-3">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-[#4F6B5E] tabular-nums">
        Page {page} / {totalPages}
      </span>
      <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </div>
  );
}

/* PageHeader */
export function PageHeader({
  breadcrumbs,
  title,
  subtitle,
  action,
}: {
  breadcrumbs: { label: string; to?: string }[];
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <Breadcrumbs items={breadcrumbs} />
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-tight text-[#14352A] leading-tight">
            {title}
          </h1>
          <p className="mt-1.5 text-base text-[#4F6B5E] max-w-[68ch]">{subtitle}</p>
        </div>
        {action && <div className="shrink-0 flex flex-wrap items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}

/* Domain Cards: CitationChip, SourceCard, FactCard, AlumniCard, TaskCard */
export function CitationChip({
  index,
  onClick,
  label,
}: {
  index: number;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? `Open citation ${index}`}
      className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 mx-0.5 rounded-full bg-[#E3F3E9] text-[#237A52] text-xs font-semibold hover:bg-[#237A52] hover:text-white transition-colors tabular-nums cursor-pointer align-middle"
    >
      {index}
    </button>
  );
}

export function SourceCard({ source, language }: { source: Source; language: Language }) {
  const safeHref = sanitizeExternalUrl(source.url);
  return (
    <div className="rounded-[12px] border border-[#D5E8DC] bg-[#F7FBF8] p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#14352A] leading-snug">{source.title}</p>
          <p className="text-xs text-[#4F6B5E] mt-0.5">{source.publisher}</p>
        </div>
        {source.isSample && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ECEFED] px-2 py-0.5 text-xs text-[#4F6B5E] shrink-0">
            <FlaskConical className="h-3 w-3" />
            {UI_DICT[language].status.sample}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4F6B5E]">
        <span className="capitalize">{source.type}</span>
        <span aria-hidden="true">·</span>
        <span className="tabular-nums">
          {UI_DICT[language].common.lastVerified}: {source.lastVerified}
        </span>
      </div>
      {safeHref && (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#237A52] hover:underline"
        >
          <span>{safeHref}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        </a>
      )}
    </div>
  );
}

export function FactCard({
  fact,
  sources,
  language,
  urduNumerals,
  onOpenSource,
}: {
  fact: Fact;
  sources: Source[];
  language: Language;
  urduNumerals?: boolean;
  onOpenSource?: (factId: string, sourceIds: string[]) => void;
}) {
  const linkedSources = sources.filter((s) => fact.sourceIds.includes(s.id));
  return (
    <div className="rounded-[12px] border border-[#D5E8DC] bg-white p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge
          status={fact.status}
          language={language}
          corroboratingCount={fact.corroboratingCount}
          isSample={fact.isSample}
          urduNumerals={urduNumerals}
        />
        <span className="text-xs text-[#4F6B5E] tabular-nums">{fact.lastVerified}</span>
      </div>
      <p className="text-sm text-[#14352A] leading-relaxed">{localizeText(fact.statement, language)}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4F6B5E]">
        <span>{linkedSources.map((s) => s.publisher).join(' · ') || 'No source attached'}</span>
        {onOpenSource && linkedSources.length > 0 && (
          <button
            type="button"
            onClick={() => onOpenSource(fact.id, fact.sourceIds)}
            className="font-medium text-[#237A52] hover:underline cursor-pointer"
          >
            {UI_DICT[language].common.sources} ({linkedSources.length})
          </button>
        )}
      </div>
    </div>
  );
}

export function AlumniCard({
  alumni,
  matchPct,
  sharedChips,
  differenceSummary,
  language,
  isSaved,
  isCompared,
  onSave,
  onCompare,
  onRequestIntro,
}: {
  alumni: AlumniJourney;
  matchPct: number;
  sharedChips: string[];
  differenceSummary: string;
  language: Language;
  isSaved: boolean;
  isCompared: boolean;
  onSave: () => void;
  onCompare: () => void;
  onRequestIntro: () => void;
}) {
  const d = UI_DICT[language].alumni;
  return (
    <Card className="flex flex-col gap-4 h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar name={alumni.displayName} />
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[#14352A] truncate">{alumni.displayName}</h3>
            <p className="text-xs text-[#4F6B5E] truncate">
              {alumni.university} · {alumni.city}
            </p>
          </div>
        </div>
        <span className="text-sm font-semibold text-[#237A52] tabular-nums shrink-0">{matchPct}%</span>
      </div>

      <StatusBadge status={alumni.status} language={language} isSample={alumni.isSample} />

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-[#4F6B5E]">{d.whyMatch}</p>
        <div className="flex flex-wrap gap-1.5">
          {sharedChips.length > 0 ? (
            sharedChips.map((chip) => <Chip key={chip}>{chip}</Chip>)
          ) : (
            <span className="text-xs text-[#4F6B5E]">General corridor context</span>
          )}
        </div>
      </div>

      <p className="text-xs text-[#4F6B5E]">
        <strong className="text-[#14352A] font-medium">{d.howDiffers}:</strong> {differenceSummary}
      </p>

      <div className="border-t border-[#D5E8DC] pt-3">
        <p className="text-xs font-semibold text-[#4F6B5E] mb-2">{d.costs}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#14352A] tabular-nums">
          <span>Tuition: {alumni.costRanges.tuitionPerYear}</span>
          <span>Living: {alumni.costRanges.livingPerMonth}</span>
        </div>
      </div>

      <div className="mt-auto">
        <AccordionItem title={d.timeline}>
          <Timeline
            items={alumni.timeline.map((step) => ({
              period: step.period,
              label: localizeText(step.label, language),
            }))}
          />
          <p className="text-xs font-semibold text-[#14352A] mt-3 mb-1">{d.lessons}</p>
          <ul className="list-disc ps-4 space-y-1 text-xs text-[#4F6B5E]">
            {alumni.lessons.map((l, i) => (
              <li key={i}>{localizeText(l, language)}</li>
            ))}
          </ul>
        </AccordionItem>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D5E8DC]">
        <Button variant={isSaved ? 'secondary' : 'ghost'} size="sm" onClick={onSave}>
          {isSaved ? UI_DICT[language].common.saved : UI_DICT[language].common.save}
        </Button>
        <Button variant={isCompared ? 'primary' : 'secondary'} size="sm" onClick={onCompare}>
          {isCompared ? `✓ ${d.compare}` : d.compare}
        </Button>
        <Button variant="secondary" size="sm" onClick={onRequestIntro} className="ms-auto">
          {d.requestIntro}
        </Button>
      </div>
    </Card>
  );
}

export function TaskCard({
  task,
  dueDateLabel,
  isCompleted,
  isOverdue,
  isUpcoming,
  language,
  onToggle,
  onOpenSources,
}: {
  task: ArrivalTask;
  dueDateLabel: string;
  isCompleted: boolean;
  isOverdue: boolean;
  isUpcoming: boolean;
  language: Language;
  onToggle: () => void;
  onOpenSources: (sourceIds: string[]) => void;
}) {
  const dict = UI_DICT[language];
  return (
    <div
      className={`rounded-[12px] border p-4 transition-colors ${
        isCompleted
          ? 'border-[#CBE9D6] bg-[#F1F9F4]/60'
          : isOverdue
            ? 'border-[#E8B1AD] bg-[#FDECEA]/40'
            : 'border-[#D5E8DC] bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          <Checkbox checked={isCompleted} onChange={onToggle} label="" />
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3
              className={`text-sm font-semibold ${
                isCompleted ? 'line-through text-[#4F6B5E]' : 'text-[#14352A]'
              }`}
            >
              {localizeText(task.title, language)}
            </h3>
            <span className="text-xs text-[#4F6B5E] tabular-nums flex items-center gap-1.5">
              <span>{dueDateLabel}</span>
              {isOverdue && (
                <span className="rounded-full bg-[#FDECEA] text-[#B3362F] px-2 py-0.5 font-semibold">
                  {dict.plan.overdue}
                </span>
              )}
              {isUpcoming && !isOverdue && (
                <span className="rounded-full bg-[#FFF6E0] text-[#B7791F] px-2 py-0.5 font-semibold">
                  {dict.plan.upcoming}
                </span>
              )}
            </span>
          </div>
          <p className="text-sm text-[#4F6B5E]">{localizeText(task.description, language)}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#4F6B5E]">
            <span>
              {task.requiredDocuments.length > 0
                ? task.requiredDocuments.map((d) => localizeText(d, language)).join(' · ')
                : ''}
            </span>
            {task.sourceIds.length > 0 && (
              <button
                type="button"
                onClick={() => onOpenSources(task.sourceIds)}
                className="font-medium text-[#237A52] hover:underline cursor-pointer"
              >
                {dict.common.sources} ({task.sourceIds.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* SearchWithSuggestions */
export function SearchWithSuggestions({
  value,
  onChange,
  onSubmit,
  suggestions,
  placeholder,
  buttonLabel,
  large = false,
}: {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (val: string) => void;
  suggestions: string[];
  placeholder: string;
  buttonLabel: string;
  large?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const filtered = suggestions
    .filter((s) => !value.trim() || s.toLowerCase().includes(value.toLowerCase()))
    .slice(0, 5);

  return (
    <div className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) {
            setFocused(false);
            onSubmit(value.trim());
          }
        }}
        className={`flex items-center gap-2 rounded-[12px] border border-[#D5E8DC] bg-white shadow-[0_8px_24px_rgba(20,53,42,0.06)] ${
          large ? 'p-2' : 'p-1.5'
        }`}
      >
        <Search className="h-5 w-5 text-[#4F6B5E] ms-2 shrink-0" strokeWidth={1.75} />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 160)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={`flex-1 min-w-0 bg-transparent text-[#14352A] placeholder:text-[#4F6B5E]/70 focus:outline-none ${
            large ? 'text-base py-2.5' : 'text-sm py-2'
          }`}
        />
        <Button type="submit" size={large ? 'lg' : 'md'}>
          {buttonLabel}
        </Button>
      </form>
      {focused && filtered.length > 0 && (
        <ul
          role="listbox"
          className="absolute inset-x-0 top-full mt-1.5 z-30 rounded-[12px] border border-[#D5E8DC] bg-white shadow-[0_8px_24px_rgba(20,53,42,0.08)] overflow-hidden"
        >
          {filtered.map((item) => (
            <li key={item}>
              <button
                type="button"
                onMouseDown={() => {
                  onChange(item);
                  onSubmit(item);
                  setFocused(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#14352A] hover:bg-[#EEF7F1] cursor-pointer"
              >
                <Search className="h-3.5 w-3.5 text-[#4F6B5E] shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
