import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";

/** Placeholder layout for legal pages until the real documents are written. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="px-[max(5vw,16px)] pt-40 pb-32">
      <div className="mx-auto max-w-[42rem]">
        <h1 className="text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.05] font-extrabold text-ink">{title}</h1>
        <div className="mt-8 space-y-4 text-lg text-ink-2">{children}</div>
        <ButtonLink href="/" variant="outline" className="mt-10">
          Back to MIMO
        </ButtonLink>
      </div>
    </section>
  );
}
