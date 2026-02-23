import { Cat, EncounterEntry } from "./catEngine";

export type HomeLocation = {
  lat: number;
  lng: number;
};

export type RegionalStray = {
  regionKey: string;
  cats: Cat[];
};

export type Inventory = {
  food: number;
  toys: number;
  litter: number;
};

export type MissionProgress = {
  tapsToday: number;
  walkMetersToday: number;
  dayKey: string;
  rewardsClaimed: {
    taps: boolean;
    walk: boolean;
  };
};

export type GameState = {
  homeLocation?: HomeLocation;
  playerNickname: string;
  tokens: number;
  petCats: Cat[];
  strayCats: RegionalStray[];
  lastFedTimes: Record<string, number>;
  lastCleanTimes: Record<string, number>;
  encounterLog: EncounterEntry[];
  inventory: Inventory;
  mission: MissionProgress;
  onboardingComplete: boolean;
  lastEncounterCheckAt?: number;
  knownDistanceMeters: number;
};

export const STORAGE_KEY = "meow-game-state-v1";

const todayKey = () => new Date().toISOString().slice(0, 10);

export const defaultState = (): GameState => ({
  playerNickname: "",
  tokens: 100,
  petCats: [],
  strayCats: [],
  lastFedTimes: {},
  lastCleanTimes: {},
  encounterLog: [],
  inventory: {
    food: 2,
    toys: 1,
    litter: 2,
  },
  mission: {
    tapsToday: 0,
    walkMetersToday: 0,
    dayKey: todayKey(),
    rewardsClaimed: {
      taps: false,
      walk: false,
    },
  },
  onboardingComplete: false,
  lastEncounterCheckAt: Date.now(),
  knownDistanceMeters: 0,
});

export const loadState = (): GameState => {
  if (typeof window === "undefined") return defaultState();

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return defaultState();

  try {
    const parsed = JSON.parse(raw) as GameState;
    const merged = { ...defaultState(), ...parsed };

    if (merged.mission.dayKey !== todayKey()) {
      merged.mission = {
        tapsToday: 0,
        walkMetersToday: 0,
        dayKey: todayKey(),
        rewardsClaimed: { taps: false, walk: false },
      };
    }

    return merged;
  } catch {
    return defaultState();
  }
};

export const saveState = (state: GameState) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const upsertRegion = (regions: RegionalStray[], regionKey: string, updater: (cats: Cat[]) => Cat[]) => {
  const idx = regions.findIndex((r) => r.regionKey === regionKey);
  if (idx === -1) {
    return [...regions, { regionKey, cats: updater([]) }];
  }

  return regions.map((region) =>
    region.regionKey === regionKey
      ? {
          ...region,
          cats: updater(region.cats),
        }
      : region,
  );
};
