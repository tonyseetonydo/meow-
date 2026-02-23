"use client";

import { Cat, ageInDays } from "@/lib/catEngine";
import CatSprite from "./CatSprite";

type Props = {
  petCats: Cat[];
  strayCatsInRegion: Cat[];
};

const lineageText = (cat: Cat) => {
  const parts = [] as string[];
  if (cat.lineage.motherId) parts.push(`Mother: ${cat.lineage.motherId}`);
  if (cat.lineage.fatherId) parts.push(`Father: ${cat.lineage.fatherId}`);
  if (cat.lineage.childrenIds.length) parts.push(`Children: ${cat.lineage.childrenIds.length}`);
  return parts.length ? parts.join(" | ") : "No known lineage";
};

export default function MyCatsTab({ petCats, strayCatsInRegion }: Props) {
  const all = [...petCats, ...strayCatsInRegion];

  if (!all.length) {
    return (
      <div className="panel p-4 text-center text-xs">
        <p>No cat records yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-16">
      {all.map((cat) => (
        <article key={cat.id} className="panel p-3">
          <div className="flex gap-3">
            <CatSprite cat={cat} size={56} />
            <div className="flex-1 space-y-1 text-[10px]">
              <div className="flex items-center justify-between">
                <h3 className="pixel-title text-xs text-neon">{cat.name}</h3>
                <span className={cat.isAlive ? "text-zinc-300" : "text-alert"}>{cat.isAlive ? "Alive" : "Deceased"}</span>
              </div>
              <p>
                {cat.personality} • {cat.health} • Friendly {cat.friendliness}/10
              </p>
              <p>Age: {ageInDays(cat)} game-days</p>
              <p className="text-zinc-500">{lineageText(cat)}</p>
              {!cat.isAlive && cat.deathReason && <p className="text-alert">Cause: {cat.deathReason}</p>}
              <div className="rounded border border-zinc-700 bg-zinc-900 p-2">
                <p className="mb-1 text-zinc-400">History</p>
                <ul className="space-y-1">
                  {cat.history.slice(-4).map((h, i) => (
                    <li key={`${cat.id}_${i}`}>• {h}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
