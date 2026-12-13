import { Hero } from "@/components/site/Hero";
import { Features } from "@/components/site/Features";
import { MeetMimo } from "@/components/site/MeetMimo";
import { FreeAI } from "@/components/site/FreeAI";
import { FinalCta } from "@/components/site/FinalCta";
import { PageTransition } from "@/components/site/Page";

export default function Home() {
  return (
    <PageTransition>
      <Hero />
      <Features />
      <MeetMimo />
      <FreeAI />
      <FinalCta />
    </PageTransition>
  );
}
