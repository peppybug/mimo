import { Hero } from "@/components/site/Hero";
import { Features } from "@/components/site/Features";
import { MeetMimo } from "@/components/site/MeetMimo";
import { FreeAI } from "@/components/site/FreeAI";
import { FinalCta } from "@/components/site/FinalCta";

export default function Home() {
  return (
    <>
      <Hero />
      <Features />
      <MeetMimo />
      <FreeAI />
      <FinalCta />
    </>
  );
}
