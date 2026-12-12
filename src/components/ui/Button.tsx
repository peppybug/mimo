import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "ink";
type Size = "md" | "lg";

const base =
  "group inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap select-none " +
  "transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-[var(--ease-out)] " +
  "active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-lav-200 text-night-950 hover:bg-lav-50 hover:-translate-y-px " +
    "shadow-[inset_0_-2px_0_rgb(90_68_222/0.35),0_10px_30px_-12px_rgb(194_178_255/0.6)]",
  secondary: "border border-line bg-white/[0.03] text-text hover:bg-white/[0.08] hover:border-lav-300/40",
  ghost: "text-muted hover:text-text hover:bg-white/[0.06]",
  ink: "bg-night-950 text-lav-50 hover:bg-night-800 hover:-translate-y-px shadow-[0_14px_30px_-14px_rgb(5_7_26/0.8)]",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-14 px-7 text-[1.0625rem]",
};

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function buttonClass({ variant = "primary", size = "md", className = "" }: Omit<Common, "children">) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`;
}

export function Button({ variant, size, className, children, ...rest }: Common & ComponentProps<"button">) {
  return (
    <button type="button" className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, children, ...rest }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </Link>
  );
}
