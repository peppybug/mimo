"use client";

/*
 * Scroll motion primitives. Everything animates once, when it scrolls into view.
 * MotionConfig reducedMotion="user" (Providers) turns the movement off for people
 * who ask for less motion; the fades stay.
 */
import { motion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, type ComponentProps, type ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  /** How far it travels, in px. */
  y?: number;
  /** "rise" slides up; "pop" springs in from smaller; "fade" only fades. */
  kind?: "rise" | "pop" | "fade";
  as?: "div" | "li" | "section" | "article" | "p" | "header";
};

const from = (kind: RevealProps["kind"], y: number) =>
  kind === "pop" ? { opacity: 0, scale: 0.85, y: y * 0.5 } : kind === "fade" ? { opacity: 0 } : { opacity: 0, y };

/** Fades and rises into place when scrolled into view. */
export function Reveal({ children, className, delay = 0, y = 28, kind = "rise", as = "div" }: RevealProps) {
  const M = motion[as];
  return (
    <M
      className={className}
      initial={from(kind, y)}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2, margin: "0px 0px -8% 0px" }}
      transition={kind === "pop" ? { type: "spring", stiffness: 220, damping: 16, delay } : { duration: 0.75, ease, delay }}
    >
      {children}
    </M>
  );
}

/** A container whose <StaggerItem> children reveal one after another. */
export function Stagger({
  children,
  className,
  gap = 0.08,
  as = "div",
  ...rest
}: { children: ReactNode; className?: string; gap?: number; as?: "div" | "ul" | "ol" } & Omit<ComponentProps<"div">, "ref">) {
  const M = motion[as];
  return (
    <M
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.15, margin: "0px 0px -8% 0px" }}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: gap } } }}
      {...(rest as object)}
    >
      {children}
    </M>
  );
}

export function StaggerItem({
  children,
  className,
  kind = "rise",
  as = "div",
}: { children: ReactNode; className?: string; kind?: "rise" | "pop"; as?: "div" | "li" | "p" | "article" }) {
  const M = motion[as];
  return (
    <M
      className={className}
      variants={{
        hidden: kind === "pop" ? { opacity: 0, scale: 0.6, y: 18 } : { opacity: 0, y: 24 },
        shown:
          kind === "pop"
            ? { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 260, damping: 15 } }
            : { opacity: 1, y: 0, transition: { duration: 0.65, ease } },
      }}
    >
      {children}
    </M>
  );
}

/** Moves its children against the scroll for a sense of depth. speed: px of travel across the viewport. */
export function Parallax({ children, className, speed = 60 }: { children: ReactNode; className?: string; speed?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [speed, -speed]);
  return (
    <motion.div ref={ref} style={{ y }} className={className}>
      {children}
    </motion.div>
  );
}

/** Scroll progress of the whole page, smoothed. */
export function usePageProgress(): MotionValue<number> {
  const { scrollYProgress } = useScroll();
  return useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
}

/** A thin lime bar along the top edge that fills as you scroll. */
export function ScrollProgress() {
  const scaleX = usePageProgress();
  return <motion.div aria-hidden style={{ scaleX }} className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-lime" />;
}
