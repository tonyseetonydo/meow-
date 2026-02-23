"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import {
  Cat,
  EncounterEntry,
  createCat,
  maybeBreedStrays,
  randomId,
  shouldEncounterStray,
  tickPetCat,
  tickStrayCat,
} from "@/lib/catEngine";
import { GameState, loadState, saveState, upsertRegion } from "@/lib/gameState";
import { distanceMeters, isAtHome, regionFromLocation, GPSPoint } from "@/lib/location";
import HomeTab from "./HomeTab";
import MyCatsTab from "./MyCatsTab";
import OutsideTab from "./OutsideTab";
import ShopTab from "./ShopTab";

const Onboarding = dynamic(() => import("./Onboarding"), { ssr: false });
const LocationWatcher = dynamic(() => import("./LocationWatcher"), { ssr: false });
const NotificationCenter = dynamic(() => import("./NotificationCenter"), { ssr: false });

type Tab = "home" | "outside" | "mycats" | "shop";

const todayKey = () => new Date().toISOString().slice(0, 10);

const ensureRegionPool = (state: GameState, regionKey: string): GameState => {
  const exists = state.strayCats.some((r) => r.regionKey === regionKey);
  if (exists) return state;

  const count = 2 + Math.floor(Math.random() * 4);
  const cats = Array.from({ length: count }, (_, i) => createCat(`Stray-${i + 1}`, false));

  return {
    ...state,
    strayCats: [...state.strayCats, { regionKey, cats }],
  };
};

export default function GameClient() {
  const [state, setState] = useState<GameState | null>(null);
  const [tab, setTab] = useState<Tab>("home");
  const [location, setLocation] = useState<GPSPoint>();
  const [encounterPing, setEncounterPing] = useState(0);

  useEffect(() => {
    setState(loadState());
  }, []);

  useEffect(() => {
    if (!state) return;
    saveState(state);
  }, [state]);

  const atHome = useMemo(() => isAtHome(state?.homeLocation, location), [state?.homeLocation, location]);
  const currentRegion = useMemo(() => (location ? regionFromLocation(location) : undefined), [location]);

  const nearbyStrays = useMemo(() => {
    if (!state || !currentRegion) return [] as Cat[];
    return state.strayCats.find((r) => r.regionKey === currentRegion)?.cats.filter((c) => c.isAlive) ?? [];
  }, [state, currentRegion]);

  useEffect(() => {
    if (!state) return;

    const id = window.setInterval(() => {
      setState((prev) => {
        if (!prev) return prev;

        let next = { ...prev };

        if (next.mission.dayKey !== todayKey()) {
          next = {
            ...next,
            mission: {
              tapsToday: 0,
              walkMetersToday: 0,
              dayKey: todayKey(),
              rewardsClaimed: { taps: false, walk: false },
            },
          };
        }

        next.petCats = next.petCats.map((c) => tickPetCat(c));
        next.strayCats = next.strayCats.map((region) => {
          const aliveTicked = region.cats.map((c) => tickStrayCat(c));
          return { ...region, cats: maybeBreedStrays(aliveTicked) };
        });

        if (!atHome && currentRegion) {
          next = ensureRegionPool(next, currentRegion);

          const elapsed = Date.now() - (next.lastEncounterCheckAt ?? Date.now());
          if (shouldEncounterStray(elapsed)) {
            const liveCats = next.strayCats.find((r) => r.regionKey === currentRegion)?.cats.filter((c) => c.isAlive) ?? [];
            if (liveCats.length) {
              const pick = liveCats[Math.floor(Math.random() * liveCats.length)];
              const entry: EncounterEntry = {
                id: randomId("enc"),
                catId: pick.id,
                type: "encounter",
                atReal: Date.now(),
                note: `Encountered ${pick.name}`,
              };
              next.encounterLog = [
                entry,
                ...next.encounterLog,
              ].slice(0, 200);
              setEncounterPing(Date.now());
            }
          }
        }

        next.lastEncounterCheckAt = Date.now();
        return next;
      });
    }, 30_000);

    return () => window.clearInterval(id);
  }, [state, atHome, currentRegion]);

  const updatePet = (catId: string, updater: (cat: Cat) => Cat) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        petCats: prev.petCats.map((cat) => (cat.id === catId ? updater(cat) : cat)),
      };
    });
  };

  const updateNearbyStray = (catId: string, updater: (cat: Cat) => Cat) => {
    if (!currentRegion) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        strayCats: upsertRegion(prev.strayCats, currentRegion, (cats) => cats.map((c) => (c.id === catId ? updater(c) : c))),
      };
    });
  };

  const spend = (amount: number) => {
    if (!state || state.tokens < amount) return false;
    setState((prev) => (prev ? { ...prev, tokens: prev.tokens - amount } : prev));
    return true;
  };

  const addTokens = (amount: number) => setState((prev) => (prev ? { ...prev, tokens: prev.tokens + amount } : prev));

  if (!state) {
    return <main className="mx-auto min-h-screen max-w-[375px] p-4 text-sm">Loading...</main>;
  }

  if (!state.onboardingComplete) {
    return (
      <main className="mx-auto min-h-screen max-w-[375px] p-4">
        <Onboarding
          onComplete={({ homeLocation, nickname, firstCatName }) => {
            const firstCat = firstCatName ? createCat(firstCatName, true) : undefined;
            setState((prev) => {
              if (!prev) return prev;
              const next = {
                ...prev,
                homeLocation,
                playerNickname: nickname,
                onboardingComplete: true,
                petCats: firstCat ? [firstCat] : [],
                lastFedTimes: firstCat ? { [firstCat.id]: firstCat.lastFedAtReal } : {},
                lastCleanTimes: firstCat ? { [firstCat.id]: firstCat.lastCleanAtReal } : {},
              };
              return next;
            });
          }}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-[375px] bg-bg px-3 pb-22 pt-3 text-zinc-100">
      <LocationWatcher
        onLocation={(point) => {
          if (location) {
            const d = distanceMeters(location, point);
            setState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                knownDistanceMeters: prev.knownDistanceMeters + d,
                mission: {
                  ...prev.mission,
                  walkMetersToday: prev.mission.walkMetersToday + d,
                },
              };
            });
          }
          setLocation(point);
          if (state.homeLocation && !atHome) {
            const region = regionFromLocation(point);
            setState((prev) => (prev ? ensureRegionPool(prev, region) : prev));
          }
        }}
      />

      <NotificationCenter petCats={state.petCats} encounterPing={encounterPing} />

      <header className="panel mb-3 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="pixel-title text-sm text-neon">Meow!</h1>
            <p className="text-[10px] text-zinc-400">Hi, {state.playerNickname || "friend"}</p>
          </div>
          <div className="text-right">
            <p className="pixel-title text-xs text-token">{state.tokens} tokens</p>
            <p className="text-[10px] text-zinc-500">Time x5 for life events</p>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-zinc-400">
          {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : "Waiting for GPS..."}
          {state.homeLocation && ` | ${atHome ? "At Home" : "Outside"}`}
        </p>
      </header>

      {tab === "home" && (
        <HomeTab
          atHome={atHome}
          petCats={state.petCats}
          tokens={state.tokens}
          onFeed={(id) => {
            const target = state.petCats.find((c) => c.id === id);
            if (!target || !target.isAlive) return;

            setState((prev) => {
              if (!prev) return prev;
              const hasFood = prev.inventory.food > 0;
              if (!hasFood && prev.tokens < 5) return prev;

              const now = Date.now();
              return {
                ...prev,
                tokens: hasFood ? prev.tokens : prev.tokens - 5,
                inventory: {
                  ...prev.inventory,
                  food: hasFood ? prev.inventory.food - 1 : prev.inventory.food,
                },
                lastFedTimes: {
                  ...prev.lastFedTimes,
                  [id]: now,
                },
                petCats: prev.petCats.map((cat) =>
                  cat.id === id
                    ? {
                        ...cat,
                        lastFedAtReal: now,
                        history: [...cat.history, "Fed"],
                      }
                    : cat,
                ),
              };
            });
          }}
          onClean={(id) => {
            setState((prev) => {
              if (!prev) return prev;
              const hasLitter = prev.inventory.litter > 0;
              if (!hasLitter && prev.tokens < 3) return prev;
              const now = Date.now();
              return {
                ...prev,
                tokens: hasLitter ? prev.tokens : prev.tokens - 3,
                inventory: {
                  ...prev.inventory,
                  litter: hasLitter ? prev.inventory.litter - 1 : prev.inventory.litter,
                },
                lastCleanTimes: {
                  ...prev.lastCleanTimes,
                  [id]: now,
                },
                petCats: prev.petCats.map((cat) =>
                  cat.id === id
                    ? {
                        ...cat,
                        lastCleanAtReal: now,
                        history: [...cat.history, "Litter cleaned"],
                      }
                    : cat,
                ),
              };
            });
          }}
          onPlay={(id) => {
            setState((prev) => {
              if (!prev) return prev;
              const now = Date.now();
              return {
                ...prev,
                petCats: prev.petCats.map((cat) =>
                  cat.id === id
                    ? {
                        ...cat,
                        lastPlayedAtReal: now,
                        history: [...cat.history, "Played together"],
                      }
                    : cat,
                ),
              };
            });
          }}
          onPet={(id) => {
            updatePet(id, (cat) => ({ ...cat, lastPettedAtReal: Date.now(), history: [...cat.history, "Petted"] }));
          }}
          onVaccinate={(id) => {
            if (!spend(20)) return;
            updatePet(id, (cat) => ({
              ...cat,
              vaccinated: true,
              sickSinceGame: undefined,
              lastVetVisitAtReal: Date.now(),
              history: [...cat.history, "Vaccinated"],
            }));
          }}
          onCastrate={(id) => {
            if (!spend(15)) return;
            updatePet(id, (cat) => ({ ...cat, castrated: true, history: [...cat.history, "Castrated"] }));
          }}
          onAbsencePlan={(plan) => {
            const costs = { helper: 5, feeder: 10, hotel: 15 };
            if (!spend(costs[plan])) return;
            const now = Date.now();
            setState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                petCats: prev.petCats.map((cat) => ({
                  ...cat,
                  lastFedAtReal: now,
                  lastCleanAtReal: now,
                  history: [...cat.history, `Absence support: ${plan}`],
                })),
              };
            });
          }}
        />
      )}

      {tab === "outside" && (
        <OutsideTab
          atHome={atHome}
          nearbyStrays={nearbyStrays}
          onFeed={(id) => {
            if (!spend(5)) return;
            updateNearbyStray(id, (cat) => ({ ...cat, lastFedAtReal: Date.now(), history: [...cat.history, "Fed by passerby"] }));
          }}
          onPlay={(id) => {
            updateNearbyStray(id, (cat) => ({ ...cat, lastPlayedAtReal: Date.now(), history: [...cat.history, "Played with human"] }));
          }}
          onAdopt={(id) => {
            const cat = nearbyStrays.find((c) => c.id === id);
            if (!cat) return;
            const name = window.prompt("Name your adopted cat:", cat.name)?.trim() || cat.name;

            setState((prev) => {
              if (!prev || !currentRegion) return prev;
              const adopted: Cat = {
                ...cat,
                name,
                isPet: true,
                history: [...cat.history, `Adopted by ${prev.playerNickname || "player"}`],
              };
              const entry: EncounterEntry = {
                id: randomId("enc"),
                catId: id,
                type: "adopt",
                atReal: Date.now(),
                note: `Adopted ${name}`,
              };

              return {
                ...prev,
                petCats: [...prev.petCats, adopted],
                strayCats: upsertRegion(prev.strayCats, currentRegion, (cats) => cats.filter((c) => c.id !== id)),
                encounterLog: [entry, ...prev.encounterLog].slice(0, 200),
              };
            });
          }}
        />
      )}

      {tab === "mycats" && <MyCatsTab petCats={state.petCats} strayCatsInRegion={nearbyStrays} />}

      {tab === "shop" && (
        <ShopTab
          tokens={state.tokens}
          inventory={state.inventory}
          mission={state.mission}
          onBuy={(item) => {
            if (item === "food") {
              if (!spend(5)) return;
              setState((prev) => (prev ? { ...prev, inventory: { ...prev.inventory, food: prev.inventory.food + 1 } } : prev));
            }
            if (item === "toys") {
              if (!spend(10)) return;
              setState((prev) => (prev ? { ...prev, inventory: { ...prev.inventory, toys: prev.inventory.toys + 1 } } : prev));
            }
            if (item === "litter") {
              if (!spend(3)) return;
              setState((prev) => (prev ? { ...prev, inventory: { ...prev.inventory, litter: prev.inventory.litter + 1 } } : prev));
            }
            if (item === "vet") {
              const cost = 20 + Math.floor(Math.random() * 31);
              if (!spend(cost)) return;
              setState((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  petCats: prev.petCats.map((cat) =>
                    cat.sickSinceGame
                      ? {
                          ...cat,
                          sickSinceGame: undefined,
                          lastVetVisitAtReal: Date.now(),
                          history: [...cat.history, `Vet visit (${cost} tokens)`],
                        }
                      : cat,
                  ),
                };
              });
            }
          }}
          onTapMission={() => {
            setState((prev) => {
              if (!prev) return prev;
              return {
                ...prev,
                mission: {
                  ...prev.mission,
                  tapsToday: Math.min(3, prev.mission.tapsToday + 1),
                },
              };
            });
          }}
          onClaimMission={(id) => {
            setState((prev) => {
              if (!prev) return prev;

              if (id === "taps" && prev.mission.tapsToday >= 3 && !prev.mission.rewardsClaimed.taps) {
                return {
                  ...prev,
                  tokens: prev.tokens + 8,
                  mission: {
                    ...prev.mission,
                    rewardsClaimed: { ...prev.mission.rewardsClaimed, taps: true },
                  },
                };
              }

              if (id === "walk" && prev.mission.walkMetersToday >= 500 && !prev.mission.rewardsClaimed.walk) {
                return {
                  ...prev,
                  tokens: prev.tokens + 12,
                  mission: {
                    ...prev.mission,
                    rewardsClaimed: { ...prev.mission.rewardsClaimed, walk: true },
                  },
                };
              }

              return prev;
            });
          }}
        />
      )}

      <nav className="fixed bottom-0 left-1/2 z-20 mx-auto flex w-full max-w-[375px] -translate-x-1/2 border-t border-zinc-700 bg-black/95 px-2 py-2 text-[10px]">
        <button className={`nav-btn ${tab === "home" ? "active" : ""}`} onClick={() => setTab("home")}>
          🏠 Home
        </button>
        <button className={`nav-btn ${tab === "outside" ? "active" : ""}`} onClick={() => setTab("outside")}>
          🐾 Outside
        </button>
        <button className={`nav-btn ${tab === "mycats" ? "active" : ""}`} onClick={() => setTab("mycats")}>
          🐱 My Cats
        </button>
        <button className={`nav-btn ${tab === "shop" ? "active" : ""}`} onClick={() => setTab("shop")}>
          🏪 Shop
        </button>
      </nav>
    </main>
  );
}
