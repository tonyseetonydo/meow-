"use client";

import { Cat } from "@/lib/catEngine";
import CatSprite from "./CatSprite";

type Props = {
  atHome: boolean;
  nearbyStrays: Cat[];
  onFeed: (id: string) => void;
  onPlay: (id: string) => void;
  onAdopt: (id: string) => void;
};

export default function OutsideTab({ atHome, nearbyStrays, onFeed, onPlay, onAdopt }: Props) {
  if (atHome) {
    return (
      <div className="panel p-4 text-center text-xs">
        <h2 className="pixel-title text-sm text-neon">Outside</h2>
        <p className="mt-2">You're home! Head outside to find stray cats.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-16">
      <section className="panel p-3 text-xs">
        <h2 className="pixel-title text-sm text-neon">Nearby Strays</h2>
        <p className="mt-1 text-[10px] text-zinc-400">Regional pool by ~500m grid cell.</p>
      </section>

      {!nearbyStrays.length && (
        <section className="panel p-3 text-xs text-zinc-300">No strays right now. Keep walking and checking back.</section>
      )}

      {nearbyStrays.map((cat) => (
        <article key={cat.id} className="panel p-3">
          <div className="flex gap-3">
            <CatSprite cat={cat} size={58} />
            <div className="flex-1">
              <h3 className="pixel-title text-xs text-neon">{cat.name}</h3>
              <p className="mt-1 text-[10px] text-zinc-300">
                {cat.personality} • Friendly {cat.friendliness}/10 • {cat.health}
              </p>
              <p className="text-[10px] text-zinc-500">Pattern: {cat.appearance.pattern}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
            <button className="btn-secondary" onClick={() => onFeed(cat.id)}>
              Feed
            </button>
            <button className="btn-secondary" onClick={() => onPlay(cat.id)}>
              Play With
            </button>
            <button className="btn-primary" onClick={() => onAdopt(cat.id)}>
              Adopt
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
