import { createSampleActivities } from "./fitness";
import { isValidDateKey } from "./dates";
import { ACTIVITY_TYPES, type Activity, type ActivityType, type AppPreferences } from "../types";

export const STORAGE_KEYS = {
  activities: "fitstreak.activities.v1",
  goal: "fitstreak.weeklyGoal.v1",
  preferences: "fitstreak.preferences.v1",
} as const;

const isActivity = (value: unknown): value is Activity => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<Activity>;
  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    typeof item.date === "string" &&
    isValidDateKey(item.date) &&
    typeof item.activity === "string" &&
    ACTIVITY_TYPES.includes(item.activity as ActivityType) &&
    typeof item.minutes === "number" &&
    Number.isInteger(item.minutes) &&
    item.minutes >= 1 &&
    item.minutes <= 1440 &&
    typeof item.energy === "number" &&
    Number.isInteger(item.energy) &&
    item.energy >= 1 &&
    item.energy <= 5 &&
    typeof item.createdAt === "string" &&
    (item.source === "sample" || item.source === "user")
  );
};

function getStorage(storage?: Storage): Storage | undefined {
  try {
    return storage ?? globalThis.localStorage;
  } catch {
    return undefined;
  }
}

export function loadActivities(storage?: Storage): Activity[] {
  try {
    const target = getStorage(storage);
    if (!target) return createSampleActivities();
    const saved = target.getItem(STORAGE_KEYS.activities);
    if (saved === null) return createSampleActivities();
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter(isActivity).filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  } catch {
    return createSampleActivities();
  }
}

export function loadGoal(storage?: Storage): number {
  try {
    const target = getStorage(storage);
    if (!target) return 300;
    const parsed = Number(target.getItem(STORAGE_KEYS.goal));
    return Number.isInteger(parsed) && parsed >= 30 && parsed <= 10000 ? parsed : 300;
  } catch {
    return 300;
  }
}

export function saveActivities(activities: Activity[], storage?: Storage): void {
  try {
    getStorage(storage)?.setItem(STORAGE_KEYS.activities, JSON.stringify(activities));
  } catch {
    // Storage can be unavailable in private browsing or after the quota is reached.
  }
}

export function saveGoal(goal: number, storage?: Storage): void {
  try {
    getStorage(storage)?.setItem(STORAGE_KEYS.goal, String(goal));
  } catch {
    // Storage can be unavailable in private browsing or after the quota is reached.
  }
}

export function loadPreferences(storage?: Storage): AppPreferences {
  try {
    const target = getStorage(storage);
    if (!target) return { reduceMotion: false };
    const parsed: unknown = JSON.parse(target.getItem(STORAGE_KEYS.preferences) ?? "{}");
    if (typeof parsed === "object" && parsed !== null && "reduceMotion" in parsed && typeof parsed.reduceMotion === "boolean") {
      return { reduceMotion: parsed.reduceMotion };
    }
    return { reduceMotion: false };
  } catch {
    return { reduceMotion: false };
  }
}

export function savePreferences(preferences: AppPreferences, storage?: Storage): void {
  try {
    getStorage(storage)?.setItem(STORAGE_KEYS.preferences, JSON.stringify(preferences));
  } catch {
    // Storage can be unavailable in private browsing or after the quota is reached.
  }
}
