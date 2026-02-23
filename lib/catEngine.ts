export type CatPersonality =
  | "Gentle"
  | "Feisty"
  | "Shy"
  | "Playful"
  | "Aloof"
  | "Smart"
  | "Dumb"
  | "Anxious";

export type CatHealth = "Robust" | "Average" | "Fragile";
export type CatPattern = "solid" | "striped" | "spotted" | "calico";

export type CatAppearance = {
  coatColor: string;
  eyeColor: string;
  pattern: CatPattern;
  seed: number;
};

export type Cat = {
  id: string;
  name: string;
  isPet: boolean;
  isAlive: boolean;
  personality: CatPersonality;
  health: CatHealth;
  friendliness: number;
  appearance: CatAppearance;
  bornAtGame: number;
  createdAtReal: number;
  castrated: boolean;
  vaccinated: boolean;
  sickSinceGame?: number;
  lastFedAtReal: number;
  lastCleanAtReal: number;
  lastPlayedAtReal: number;
  lastPettedAtReal: number;
  lastVetVisitAtReal?: number;
  lastBredAtGame?: number;
  lineage: {
    motherId?: string;
    fatherId?: string;
    childrenIds: string[];
  };
  deathReason?: string;
  diedAtGame?: number;
  history: string[];
};

export type EncounterEntry = {
  id: string;
  catId: string;
  type: "encounter" | "adopt" | "feed" | "play" | "death" | "sick";
  atReal: number;
  note: string;
};

const COAT_COLORS = ["#f5a623", "#d08b5b", "#8b5e3c", "#2c2c2c", "#ece2d0", "#c97d60"];
const EYE_COLORS = ["#87f542", "#5ed3f3", "#ffd166", "#b388eb"];
const PERSONALITIES: CatPersonality[] = ["Gentle", "Feisty", "Shy", "Playful", "Aloof", "Smart", "Dumb", "Anxious"];
const HEALTHS: CatHealth[] = ["Robust", "Average", "Fragile"];
const PATTERNS: CatPattern[] = ["solid", "striped", "spotted", "calico"];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const gameNow = () => Date.now() * 5;

export const randomId = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

const hashSeed = (seed: number, salt: number) => {
  const x = Math.sin(seed * 999 + salt * 31) * 10000;
  return x - Math.floor(x);
};

export const generateAppearance = (seed: number): CatAppearance => {
  const coatColor = COAT_COLORS[Math.floor(hashSeed(seed, 1) * COAT_COLORS.length)];
  const eyeColor = EYE_COLORS[Math.floor(hashSeed(seed, 2) * EYE_COLORS.length)];
  const pattern = PATTERNS[Math.floor(hashSeed(seed, 3) * PATTERNS.length)];
  return { coatColor, eyeColor, pattern, seed };
};

export const createCat = (name: string, isPet: boolean, parentIds?: { motherId?: string; fatherId?: string }): Cat => {
  const seed = Math.floor(Math.random() * 10_000_000);
  const nowReal = Date.now();
  return {
    id: randomId("cat"),
    name,
    isPet,
    isAlive: true,
    personality: PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)],
    health: HEALTHS[Math.floor(Math.random() * HEALTHS.length)],
    friendliness: 1 + Math.floor(Math.random() * 10),
    appearance: generateAppearance(seed),
    bornAtGame: gameNow(),
    createdAtReal: nowReal,
    castrated: false,
    vaccinated: false,
    lastFedAtReal: nowReal,
    lastCleanAtReal: nowReal,
    lastPlayedAtReal: nowReal,
    lastPettedAtReal: nowReal,
    lastBredAtGame: gameNow(),
    lineage: {
      ...parentIds,
      childrenIds: [],
    },
    history: ["Arrived in the world"],
  };
};

export const getNeedLevels = (cat: Cat) => {
  const now = Date.now();
  const hungerElapsed = now - cat.lastFedAtReal;
  const cleanElapsed = now - cat.lastCleanAtReal;
  const happyElapsed = now - Math.max(cat.lastPlayedAtReal, cat.lastPettedAtReal);
  return {
    hunger: Math.max(0, Math.min(100, 100 - (hungerElapsed / (8 * HOUR)) * 100)),
    hygiene: Math.max(0, Math.min(100, 100 - (cleanElapsed / DAY) * 100)),
    happiness: Math.max(0, Math.min(100, 100 - (happyElapsed / (12 * HOUR)) * 100)),
  };
};

const healthRiskMultiplier = (health: CatHealth) => {
  if (health === "Robust") return 0.6;
  if (health === "Fragile") return 1.6;
  return 1;
};

const seasonalColdRisk = () => {
  const month = new Date().getMonth();
  const winter = month === 11 || month <= 1;
  return winter ? 0.008 : 0.002;
};

const markDead = (cat: Cat, reason: string): Cat => ({
  ...cat,
  isAlive: false,
  diedAtGame: gameNow(),
  deathReason: reason,
  history: [...cat.history, `Passed away: ${reason}`],
});

export const shouldEncounterStray = (elapsedMs: number) => {
  if (elapsedMs <= 0) return false;
  const chancePerMs = 0.15 / 60000;
  const probability = 1 - Math.exp(-chancePerMs * elapsedMs);
  return Math.random() < probability;
};

export const tickPetCat = (cat: Cat) => {
  if (!cat.isAlive) return cat;

  const nowReal = Date.now();
  const nowGame = gameNow();

  if (nowReal - cat.lastFedAtReal > 72 * HOUR) {
    return markDead(cat, "Starved (unfed for over 72 hours)");
  }

  const accidentMs = nowGame - cat.bornAtGame;
  const accidentProbability = 1 - Math.exp((-0.005 * accidentMs) / DAY);
  if (Math.random() < accidentProbability * 0.005) {
    return markDead(cat, "Accident");
  }

  if (cat.sickSinceGame && nowGame - cat.sickSinceGame > 5 * DAY) {
    return markDead(cat, "Untreated sickness");
  }

  const sicknessBasePerMs = 0.05 / (7 * DAY);
  const sicknessProb = 1 - Math.exp(-sicknessBasePerMs * (30 * 1000) * healthRiskMultiplier(cat.health));
  if (!cat.sickSinceGame && Math.random() < sicknessProb) {
    return {
      ...cat,
      sickSinceGame: nowGame,
      history: [...cat.history, "Became sick"],
    };
  }

  return cat;
};

export const tickStrayCat = (cat: Cat) => {
  if (!cat.isAlive) return cat;

  const nowReal = Date.now();
  const nowGame = gameNow();

  if (nowReal - cat.lastFedAtReal > 96 * HOUR) {
    return markDead(cat, "Starvation");
  }

  if (Math.random() < seasonalColdRisk() * healthRiskMultiplier(cat.health)) {
    return markDead(cat, "Severe cold exposure");
  }

  const accidentProbability = 1 - Math.exp((-0.01 * (30 * 1000) * 5) / DAY);
  if (Math.random() < accidentProbability) {
    return markDead(cat, "Street accident");
  }

  return cat;
};

export const maybeBreedStrays = (strays: Cat[]) => {
  const intervalGameMs = 48 * HOUR;
  const nowGame = gameNow();
  const newborns: Cat[] = [];
  const updated = strays.map((cat) => {
    if (!cat.isAlive || cat.castrated) return cat;
    const sinceBreed = nowGame - (cat.lastBredAtGame ?? cat.bornAtGame);
    if (sinceBreed < intervalGameMs) return cat;

    if (Math.random() < 0.4) {
      const kitten = createCat("Kitten", false, { motherId: cat.id });
      kitten.history.push(`Born to ${cat.name}`);
      newborns.push(kitten);
      return {
        ...cat,
        lastBredAtGame: nowGame,
        lineage: {
          ...cat.lineage,
          childrenIds: [...cat.lineage.childrenIds, kitten.id],
        },
        history: [...cat.history, `Had a kitten: ${kitten.id}`],
      };
    }

    return {
      ...cat,
      lastBredAtGame: nowGame,
    };
  });

  return [...updated, ...newborns];
};

export const ageInDays = (cat: Cat) => Math.floor((gameNow() - cat.bornAtGame) / DAY);
