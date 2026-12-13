import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "lime" | "ink" | "outline" | "ghost" | "white";
type Size = "md" | "lg";

/*
 * Flat pill buttons: no edge underneath. Hover lifts slightly, press settles back.
 * Only transform and colours animate.
 */
const base =
  "group relative inline-flex items-center justify-center gap-2 rounded-full font-display font-semibold whitespace-nowrap select-none " +
  "transition-[transform,background-color,color,border-color] duration-150 ease-[var(--ease-out)] " +
  "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  lime: "bg-lime text-ink hover:bg-[#d4ff3d]",
  ink: "bg-ink text-white hover:bg-[#2e2147]",
  white: "bg-white text-ink hover:bg-lav",
  outline: "border-2 border-line bg-white text-ink hover:border-lav-3 hover:bg-lav",
  ghost: "text-ink-2 hover:translate-y-0 hover:bg-lav hover:text-ink",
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
