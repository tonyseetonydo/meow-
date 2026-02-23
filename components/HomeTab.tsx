"use client";

import { Cat, getNeedLevels } from "@/lib/catEngine";
import CatSprite from "./CatSprite";

type Props = {
  atHome: boolean;
  petCats: Cat[];
  tokens: number;
  onFeed: (id: string) => void;
  onClean: (id: string) => void;
  onPlay: (id: string) => void;
  onPet: (id: string) => void;
  onVaccinate: (id: string) => void;
  onCastrate: (id: string) => void;
  onAbsencePlan: (plan: "helper" | "feeder" | "hotel") => void;
};

const NeedBar = ({ label, value, warn }: { label: string; value: number; warn?: boolean }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[10px]">
      <span>{label}</span>
      <span className={warn ? "text-alert" : "text-zinc-200"}>{Math.floor(value)}%</span>
    </div>
    <div className="h-2 rounded bg-zinc-800">
      <div className={`h-full rounded ${warn ? "bg-alert" : "bg-neon"}`} style={{ width: `${value}%` }} />
    </div>
  </div>
);

export default function HomeTab({
  atHome,
  petCats,
  tokens,
  onFeed,
  onClean,
  onPlay,
  onPet,
  onVaccinate,
  onCastrate,
  onAbsencePlan,
}: Props) {
  if (!atHome) {
    return (
      <div className="panel p-4 text-center text-xs">
        <p className="text-zinc-200">You are outside. Come home to care for your pets.</p>
      </div>
    );
  }

  if (!petCats.length) {
    return (
      <div className="panel p-4 text-center text-xs">
        <p>No pet cats yet. Go outside and adopt a stray.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-16">
      {petCats.map((cat) => {
        const needs = getNeedLevels(cat);
        const warnHunger = needs.hunger < 25;
        const warnHygiene = needs.hygiene < 25;
        const warnHappy = needs.happiness < 25;

        return (
          <article key={cat.id} className="panel p-3">
            <div className="flex gap-3">
              <CatSprite cat={cat} size={58} />
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <h3 className="pixel-title text-xs text-neon">{cat.name}</h3>
                  {!cat.isAlive && <span className="text-[10px] text-alert">RIP</span>}
                </div>
                <NeedBar label="Hunger" value={needs.hunger} warn={warnHunger} />
                <NeedBar label="Hygiene" value={needs.hygiene} warn={warnHygiene} />
                <NeedBar label="Happiness" value={needs.happiness} warn={warnHappy} />
              </div>
            </div>

            {cat.isAlive && (
              <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
                <button className="btn-secondary" onClick={() => onFeed(cat.id)} disabled={tokens < 5}>
                  Feed (5)
                </button>
                <button className="btn-secondary" onClick={() => onClean(cat.id)}>
                  Clean (3)
                </button>
                <button className="btn-secondary" onClick={() => onPlay(cat.id)}>
                  Play
                </button>
                <button className="btn-secondary" onClick={() => onPet(cat.id)}>
                  Pet
                </button>
                <button className="btn-secondary" onClick={() => onVaccinate(cat.id)} disabled={tokens < 20 || cat.vaccinated}>
                  Vaccine (20)
                </button>
                <button className="btn-secondary" onClick={() => onCastrate(cat.id)} disabled={tokens < 15 || cat.castrated}>
                  Castrate (15)
                </button>
              </div>
            )}
          </article>
        );
      })}

      <section className="panel p-3 text-[10px]">
        <h4 className="pixel-title text-[11px] text-neon">Long Absence Plans</h4>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button className="btn-secondary" onClick={() => onAbsencePlan("helper")} disabled={tokens < 5}>
            Helper $5/day
          </button>
          <button className="btn-secondary" onClick={() => onAbsencePlan("feeder")} disabled={tokens < 10}>
            Feeder $10
          </button>
          <button className="btn-secondary" onClick={() => onAbsencePlan("hotel")} disabled={tokens < 15}>
            Hotel $15/day
          </button>
        </div>
      </section>
    </div>
  );
}
