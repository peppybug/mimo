import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "lime" | "ink" | "outline" | "ghost" | "white";
type Size = "md" | "lg";

/*
 * Tactile buttons: a solid bottom edge that the button presses into on click.
 * Only transform and box-shadow animate.
 */
const base =
  "group relative inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold whitespace-nowrap select-none " +
  "transition-[transform,box-shadow,background-color,color,border-color] duration-150 ease-[var(--ease-out)] " +
  "hover:-translate-y-0.5 active:translate-y-[3px] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  lime: "bg-lime text-ink shadow-[0_4px_0_var(--color-lime-press)] hover:shadow-[0_6px_0_var(--color-lime-press)] active:shadow-[0_1px_0_var(--color-lime-press)]",
  ink: "bg-ink text-white shadow-[0_4px_0_#0b0714] hover:shadow-[0_6px_0_#0b0714] active:shadow-[0_1px_0_#0b0714]",
  white: "bg-white text-ink shadow-[0_4px_0_rgb(32_22_51/0.25)] hover:shadow-[0_6px_0_rgb(32_22_51/0.25)] active:shadow-[0_1px_0_rgb(32_22_51/0.25)]",
  outline:
    "border-2 border-line bg-white text-ink shadow-[0_4px_0_var(--color-line)] hover:border-lav-3 hover:shadow-[0_6px_0_var(--color-lav-3)] active:shadow-[0_1px_0_var(--color-lav-3)]",
  ghost: "text-ink-2 hover:translate-y-0 hover:bg-lav hover:text-ink active:translate-y-0",
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 text-[0.875rem]",
  lg: "h-[58px] px-7 text-[0.9375rem] sm:px-8",
};

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function buttonClass({ variant = "lime", size = "md", className = "" }: Omit<Common, "children">) {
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
