import { Creature, type Mood } from "@/components/mascot/Creature";
import { CREATURES, type CreatureId } from "@/components/mascot/creatures";

/**
 * A crew or family member perched on the top edge of a card.
 * Put it inside a `relative` parent and leave some room above that parent.
 */
export function Peek({
  who,
  mood = "happy",
  className = "right-6",
  size = "w-16 sm:w-20",
  tilt = 0,
}: {
  who: CreatureId;
  mood?: Mood;
  className?: string;
  size?: string;
  tilt?: number;
}) {
  return (
    <div aria-hidden className={`pointer-events-none absolute bottom-[calc(100%-1.5rem)] z-10 ${className}`} style={{ rotate: `${tilt}deg` }}>
      <Creature id={who} mood={mood} label="" className={`h-auto ${size}`} />
    </div>
  );
}

/** Everybody, in a row, with name tags. */
export function FamilyRow({ ids, className = "" }: { ids: CreatureId[]; className?: string }) {
  return (
    <ul className={`mx-auto flex max-w-[46rem] flex-wrap justify-center gap-x-2 gap-y-6 sm:gap-x-4 ${className}`}>
      {ids.map((id, n) => (
        <li key={id} className="group flex w-[4.5rem] flex-col items-center gap-2 sm:w-[5.5rem]">
          <div className="animate-bob" style={{ animationDelay: `${-n * 0.7}s` }}>
            <Creature
              id={id}
              mood={n % 3 === 1 ? "hi" : "happy"}
              label=""
              className="h-14 w-auto transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-1 group-hover:-rotate-6 sm:h-16"
            />
          </div>
          <span className="font-display text-[0.75rem] font-bold text-ink-2">{CREATURES[id].name}</span>
        </li>
      ))}
    </ul>
  );
}

export const EVERYONE: CreatureId[] = Object.keys(CREATURES) as CreatureId[];
