import type { Metadata } from "next";
import { Creature } from "@/components/mascot/Creature";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="grid min-h-[80dvh] place-items-center px-[max(5vw,16px)] pt-32 pb-20 text-center">
      <div>
        <div className="flex items-end justify-center gap-2">
          <Creature id="nib" mood="thinking" label="" className="h-16 w-auto -rotate-6" />
          <Creature id="pebble" mood="surprised" label="Pebble, looking surprised" className="h-36 w-auto" />
          <Creature id="puddle" mood="surprised" label="" className="h-14 w-auto rotate-6" />
        </div>
        <p className="mt-6 font-display text-[0.8125rem] font-bold tracking-wide text-purple-deep uppercase">Error 404</p>
        <h1 className="mt-2 text-[clamp(2.2rem,6vw,3.5rem)] leading-[1.05] font-extrabold">Pebble looked everywhere.</h1>
        <p className="mx-auto mt-4 max-w-[28rem] text-lg text-ink-2">Nib and Puddle helped. This page doesn&apos;t exist, or it moved. Let&apos;s get you somewhere friendlier.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <ButtonLink href="/">Back to MIMO</ButtonLink>
          <ButtonLink href="/support/" variant="outline">
            Contact support
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
