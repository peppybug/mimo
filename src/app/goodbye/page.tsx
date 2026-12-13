import type { Metadata } from "next";
import { Creature } from "@/components/mascot/Creature";
import { PageTransition } from "@/components/site/Page";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Account deleted",
  robots: { index: false, follow: false },
};

export default function Goodbye() {
  return (
    <PageTransition>
      <section className="grid min-h-[80dvh] place-items-center px-[max(5vw,16px)] pt-32 pb-20 text-center">
        <div>
          <div className="flex items-end justify-center gap-2">
            <Creature id="pebble" mood="happy" label="" className="h-20 w-auto -rotate-6" />
            <Creature id="mimo" mood="hi" label="Mimo, waving goodbye" className="h-32 w-auto" />
            <Creature id="flick" mood="happy" label="" className="h-20 w-auto rotate-6" />
          </div>
          <h1 className="mt-8 text-[clamp(2.2rem,6vw,3.5rem)] leading-[1.05] font-extrabold">Your account is deleted</h1>
          <p className="mx-auto mt-4 max-w-[30rem] text-lg text-ink-2">
            Your login and profile are gone and you&apos;ve been signed out. Thanks for trying MIMO. The crew will miss you, and you&apos;re
            always welcome back.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/">Back to MIMO</ButtonLink>
            <ButtonLink href="/support/" variant="outline">
              Tell us why
            </ButtonLink>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
