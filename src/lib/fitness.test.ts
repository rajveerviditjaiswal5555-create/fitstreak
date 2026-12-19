import { describe, expect, it } from "vitest";
import { calculateCurrentStreak, calculateWeeklySummary, createSampleActivities, filterActivities, hasThreeDayInactivity, validateActivityDraft } from "./fitness";
import { loadActivities, loadGoal, loadPreferences, saveActivities, saveGoal, savePreferences, STORAGE_KEYS } from "./storage";
import type { Activity, ActivityDraft } from "../types";

const now = new Date(2026, 11, 19, 12);
const draft: ActivityDraft = { date: "2026-12-19", activity: "Walking", minutes: 30, energy: 4 };

function activity(date: string, minutes = 20, id = date): Activity {
  return { id, date, activity: "Walking", minutes, energy: 4, createdAt: `${date}T12:00:00.000Z`, source: "user" };
}

describe("activity validation", () => {
  it("accepts a valid local calendar date and activity", () => {
    expect(validateActivityDraft(draft, now)).toEqual({});
  });

  it("rejects a blank submission with errors for every required field", () => {
    const blank = { date: "", activity: "", minutes: 0, energy: 0 } as unknown as ActivityDraft;
    expect(validateActivityDraft(blank, now)).toEqual({
      date: "Choose the date you were active.",
      activity: "Choose an activity.",
      minutes: "Enter a whole number from 1 to 1,440.",
      energy: "Choose an energy rating from 1 to 5.",
    });
  });

  it.each(["2026-02-30", "not-a-date", "2026-12-20"])("rejects invalid or future dates: %s", (date) => {
    expect(validateActivityDraft({ ...draft, date }, now).date).toBeTruthy();
  });

  it.each([0, -2, 1.5, 1441])("rejects invalid minutes: %s", (minutes) => {
    expect(validateActivityDraft({ ...draft, minutes }, now).minutes).toBeTruthy();
  });

  it("rejects an invalid energy rating", () => {
    expect(validateActivityDraft({ ...draft, energy: 6 }, now).energy).toBeTruthy();
  });
});

describe("weekly calculations", () => {
  it("uses exactly today and the six preceding local dates", () => {
    const result = calculateWeeklySummary(
      [activity("2026-12-12", 99), activity("2026-12-13", 15), activity("2026-12-19", 25)],
      50,
      now,
    );
    expect(result.dates).toEqual(["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
    expect(result.totalMinutes).toBe(40);
    expect(result.activeDays).toBe(2);
    expect(result.remainingMinutes).toBe(10);
    expect(result.progress).toBe(80);
  });

  it("counts multiple activities on one date as one active day", () => {
    const result = calculateWeeklySummary(
      [activity("2026-12-19", 20, "a"), activity("2026-12-19", 30, "b")],
      100,
      now,
    );
    expect(result.totalMinutes).toBe(50);
    expect(result.activeDays).toBe(1);
  });

  it("caps progress and never returns negative remaining minutes", () => {
    const result = calculateWeeklySummary([activity("2026-12-19", 120)], 60, now);
    expect(result.progress).toBe(100);
    expect(result.remainingMinutes).toBe(0);
  });

  it("detects inactivity only across the latest three calendar dates", () => {
    expect(hasThreeDayInactivity([activity("2026-12-16")], now)).toBe(true);
    expect(hasThreeDayInactivity([activity("2026-12-17")], now)).toBe(false);
    expect(hasThreeDayInactivity([activity("2026-12-19")], now)).toBe(false);
  });

  it("calculates a current-day streak and seeds realistic sample records", () => {
    expect(calculateCurrentStreak([activity("2026-12-19"), activity("2026-12-18")], now)).toBe(2);
    expect(createSampleActivities(now)).toHaveLength(9);
  });

  it("combines search, category, and inclusive date filters without changing the source list", () => {
    const original = [activity("2026-12-19", 20, "a"), { ...activity("2026-12-18", 30, "b"), activity: "Running" as const }];
    const result = filterActivities(original, { query: "RUN", activity: "Running", startDate: "2026-12-18", endDate: "2026-12-18" });
    expect(result.map((item) => item.id)).toEqual(["b"]);
    expect(original).toHaveLength(2);
  });
});

describe("persistent data recovery", () => {
  function memoryStorage(initial: Record<string, string> = {}): Storage {
    const values = new Map(Object.entries(initial));
    return {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => { values.set(key, value); },
      removeItem: (key) => { values.delete(key); },
      clear: () => values.clear(),
      key: (index) => [...values.keys()][index] ?? null,
      get length() { return values.size; },
    };
  }

  it("seeds fictional activities when no activity key exists", () => {
    expect(loadActivities(memoryStorage())).toHaveLength(9);
  });

  it("recovers from malformed JSON and filters malformed or duplicate records", () => {
    const malformed = memoryStorage({ [STORAGE_KEYS.activities]: "not-json" });
    expect(loadActivities(malformed)).toHaveLength(9);
    const invalid = { ...activity("not-a-date", 30, "bad"), date: "not-a-date" };
    const duplicate = [activity("2026-12-19", 20, "same"), activity("2026-12-18", 30, "same"), invalid];
    expect(loadActivities(memoryStorage({ [STORAGE_KEYS.activities]: JSON.stringify(duplicate) })).map((item) => item.id)).toEqual(["same"]);
  });

  it("defaults invalid preferences safely", () => {
    expect(loadPreferences(memoryStorage({ [STORAGE_KEYS.preferences]: "{" }))).toEqual({ reduceMotion: false });
  });

  it("survives browser storage access errors", () => {
    const blockedStorage = {
      getItem: () => { throw new Error("storage blocked"); },
      setItem: () => { throw new Error("storage blocked"); },
    } as unknown as Storage;
    expect(loadActivities(blockedStorage)).toHaveLength(9);
    expect(loadGoal(blockedStorage)).toBe(300);
    expect(loadPreferences(blockedStorage)).toEqual({ reduceMotion: false });
    expect(() => saveActivities([], blockedStorage)).not.toThrow();
    expect(() => saveGoal(300, blockedStorage)).not.toThrow();
    expect(() => savePreferences({ reduceMotion: true }, blockedStorage)).not.toThrow();
  });
});
