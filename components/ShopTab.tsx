"use client";

import { Inventory, MissionProgress } from "@/lib/gameState";

type Props = {
  tokens: number;
  inventory: Inventory;
  mission: MissionProgress;
  onBuy: (item: "food" | "toys" | "litter" | "vet") => void;
  onTapMission: () => void;
  onClaimMission: (id: "taps" | "walk") => void;
};

export default function ShopTab({ tokens, inventory, mission, onBuy, onTapMission, onClaimMission }: Props) {
  const tapReady = mission.tapsToday >= 3 && !mission.rewardsClaimed.taps;
  const walkReady = mission.walkMetersToday >= 500 && !mission.rewardsClaimed.walk;

  return (
    <div className="space-y-3 pb-16">
      <section className="panel p-4">
        <h2 className="pixel-title text-sm text-token">Tokens: {tokens}</h2>
        <p className="mt-1 text-[10px] text-zinc-400">Mini tokens only, no real money.</p>
      </section>

      <section className="panel p-3 text-xs">
        <h3 className="pixel-title text-xs text-neon">Inventory</h3>
        <p className="mt-2 text-[10px]">Food: {inventory.food} | Toys: {inventory.toys} | Litter: {inventory.litter}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
          <button className="btn-secondary" onClick={() => onBuy("food")}>
            Food (5)
          </button>
          <button className="btn-secondary" onClick={() => onBuy("toys")}>
            Toy (10)
          </button>
          <button className="btn-secondary" onClick={() => onBuy("litter")}>
            Litter (3)
          </button>
          <button className="btn-secondary" onClick={() => onBuy("vet")}>
            Vet Visit (20)
          </button>
        </div>
      </section>

      <section className="panel p-3 text-xs">
        <h3 className="pixel-title text-xs text-neon">Missions</h3>
        <div className="mt-2 space-y-2 text-[10px]">
          <div className="rounded border border-zinc-700 p-2">
            <p>Tap 3x per day ({mission.tapsToday}/3) reward 8 tokens</p>
            <div className="mt-2 flex gap-2">
              <button className="btn-secondary flex-1" onClick={onTapMission}>
                Tap
              </button>
              <button className="btn-primary flex-1" onClick={() => onClaimMission("taps")} disabled={!tapReady}>
                Claim
              </button>
            </div>
          </div>
          <div className="rounded border border-zinc-700 p-2">
            <p>Walk 500m ({Math.floor(mission.walkMetersToday)}/500m) reward 12 tokens</p>
            <button className="btn-primary mt-2 w-full" onClick={() => onClaimMission("walk")} disabled={!walkReady}>
              Claim
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
