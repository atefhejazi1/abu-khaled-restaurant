// Shared UI: Button, Card, Badge, and field styles. Every screen uses these,
// so colors and sizes stay in one place. Colors come from @theme in
// app/globals.css.

import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from "react";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember";

// ---------- Button ----------

export type ButtonVariant = "primary" | "secondary" | "success" | "danger";
/** md 44px, lg 56px, xl 72px (kitchen, usable with gloves). */
export type ButtonSize = "md" | "lg" | "xl";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-ember text-white hover:bg-ember-dark active:bg-ember-dark",
  secondary: "border-2 border-field bg-surface text-ink hover:bg-bg active:bg-line",
  success: "bg-success text-white hover:bg-success-dark active:bg-success-dark",
  danger: "bg-danger text-white hover:bg-danger-dark active:bg-danger-dark",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-base",
  lg: "min-h-14 px-5 text-lg",
  xl: "min-h-18 px-6 text-2xl",
};

export type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
};

/** Button classes, also for a <Link> that should look like a button. */
export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
  className = "",
}: ButtonStyle = {}): string {
  return [
    "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-colors",
    "disabled:cursor-not-allowed disabled:opacity-50",
    FOCUS,
    VARIANTS[variant],
    SIZES[size],
    block ? "w-full" : "",
    className,
  ].join(" ");
}

export function Button({
  variant,
  size,
  block,
  className,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyle) {
  return (
    <button type={type} className={buttonClass({ variant, size, block, className })} {...rest} />
  );
}

// ---------- Card ----------

export type CardTone = "plain" | "new" | "preparing" | "ready";

const CARD_TONES: Record<CardTone, string> = {
  plain: "border border-line bg-surface",
  new: "border-2 border-tint-new-line bg-tint-new",
  preparing: "border-2 border-tint-preparing-line bg-tint-preparing",
  ready: "border-2 border-tint-ready-line bg-tint-ready",
};

export function Card({
  as: Tag = "div",
  tone = "plain",
  className = "",
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & {
  as?: "div" | "li" | "section";
  tone?: CardTone;
  children: ReactNode;
}) {
  return (
    <Tag className={`rounded-2xl p-4 shadow-sm ${CARD_TONES[tone]} ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

// ---------- Badge ----------

export type BadgeTone = "neutral" | "accent" | "success" | "danger" | "ink";

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: "bg-surface text-ink border border-line",
  accent: "bg-ember-soft text-ember-dark",
  success: "bg-success-soft text-success-dark",
  danger: "bg-danger-soft text-danger-dark",
  ink: "bg-ink text-white",
};

export function Badge({
  tone = "neutral",
  large = false,
  className = "",
  children,
}: {
  tone?: BadgeTone;
  large?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-bold ${
        large ? "px-3 py-1 text-base" : "px-2.5 py-0.5 text-sm"
      } ${BADGE_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

// ---------- Fields and notices ----------

/** Text input classes: 44px high, border at 4.5:1 on white. */
export function fieldClass(invalid = false, className = ""): string {
  return `min-h-11 w-full rounded-xl border-2 bg-surface px-3 text-ink placeholder:text-muted ${FOCUS} ${
    invalid ? "border-danger" : "border-field"
  } ${className}`;
}

export function Field(
  props: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean },
) {
  const { invalid, className, ...rest } = props;
  return <input className={fieldClass(invalid, className)} {...rest} />;
}

export type NoticeTone = "danger" | "accent";

const NOTICE_TONES: Record<NoticeTone, string> = {
  danger: "bg-danger-soft text-danger-dark",
  accent: "bg-ember-soft text-ember-dark",
};

export function Notice({
  tone = "danger",
  className = "",
  children,
}: {
  tone?: NoticeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="alert" className={`rounded-xl p-4 ${NOTICE_TONES[tone]} ${className}`}>
      {children}
    </div>
  );
}
