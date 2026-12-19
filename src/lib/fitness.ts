import { dayKeyOffset, isValidDateKey, lastSevenDateKeys, todayKey } from "./dates";
import { ACTIVITY_TYPES, type Activity, type ActivityDraft, type ActivityType } from "../types";

export interface ValidationErrors {
  date?: string;
  activity?: string;
  minutes?: string;
  energy?: string;
}

export interface WeeklySummary {
  dates: string[];
  totalMinutes: number;
  activeDays: number;
  remainingMinutes: number;
  progress: number;
  trend: Array<{ date: string; minutes: number }>;
  distribution: Array<{ activity: ActivityType; minutes: number }>;
}

export interface ActivityFilters {
  query?: string;
  activity?: string;
  startDate?: string;
  endDate?: string;
}

export function filterActivities(activities: Activity[], filters: ActivityFilters): Activity[] {
  const query = filters.query?.trim().toLocaleLowerCase() ?? "";
  return activities.filter((item) =>
    (!query || item.activity.toLocaleLowerCase().includes(query)) &&
    (!filters.activity || filters.activity === "All activities" || item.activity === filters.activity) &&
    (!filters.startDate || item.date >= filters.startDate) &&
    (!filters.endDate || item.date <= filters.endDate),
  );
}

export function validateActivityDraft(
  draft: ActivityDraft,
  now = new Date(),
): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!draft.date) errors.date = "Choose the date you were active.";
  else if (!isValidDateKey(draft.date)) errors.date = "Enter a real calendar date.";
  else if (draft.date > todayKey(now)) errors.date = "Activity dates can’t be in the future.";

  if (!ACTIVITY_TYPES.includes(draft.activity)) errors.activity = "Choose an activity.";
  if (!Number.isFinite(draft.minutes) || !Number.isInteger(draft.minutes) || draft.minutes < 1 || draft.minutes > 1440) {
    errors.minutes = "Enter a whole number from 1 to 1,440.";
  }
  if (!Number.isInteger(draft.energy) || draft.energy < 1 || draft.energy > 5) {
    errors.energy = "Choose an energy rating from 1 to 5.";
  }
  return errors;
}

export function calculateWeeklySummary(
  activities: Activity[],
  goal: number,
  now = new Date(),
): WeeklySummary {
  const dates = lastSevenDateKeys(now);
  const dateSet = new Set(dates);
  const inWindow = activities.filter(
    (activity) =>
      isValidDateKey(activity.date) &&
      dateSet.has(activity.date) &&
      Number.isFinite(activity.minutes) &&
      activity.minutes > 0,
  );
  const byDate = new Map<string, number>();
  const byActivity = new Map<ActivityType, number>();

  for (const activity of inWindow) {
    byDate.set(activity.date, (byDate.get(activity.date) ?? 0) + activity.minutes);
    byActivity.set(activity.activity, (byActivity.get(activity.activity) ?? 0) + activity.minutes);
  }

  const totalMinutes = inWindow.reduce((sum, activity) => sum + activity.minutes, 0);
  const activeDays = byDate.size;
  const safeGoal = Number.isFinite(goal) && goal > 0 ? goal : 300;

  return {
    dates,
    totalMinutes,
    activeDays,
    remainingMinutes: Math.max(0, safeGoal - totalMinutes),
    progress: Math.min(100, Math.round((totalMinutes / safeGoal) * 100)),
    trend: dates.map((date) => ({ date, minutes: byDate.get(date) ?? 0 })),
    distribution: [...byActivity.entries()]
      .map(([activity, minutes]) => ({ activity, minutes }))
      .sort((a, b) => b.minutes - a.minutes),
  };
}

export function hasThreeDayInactivity(
  activities: Activity[],
  now = new Date(),
): boolean {
  const recentDays = new Set([0, -1, -2].map((offset) => dayKeyOffset(offset, now)));
  return !activities.some(
    (activity) => isValidDateKey(activity.date) && recentDays.has(activity.date),
  );
}

export function calculateCurrentStreak(
  activities: Activity[],
  now = new Date(),
): number {
  const activeDates = new Set(
    activities.filter((item) => isValidDateKey(item.date)).map((item) => item.date),
  );
  let streak = 0;
  for (let offset = 0; offset >= -365; offset -= 1) {
    const key = dayKeyOffset(offset, now);
    if (!activeDates.has(key)) break;
    streak += 1;
  }
  return streak;
}

export function sortActivitiesNewestFirst(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    const dateOrder = b.date.localeCompare(a.date);
    return dateOrder || b.createdAt.localeCompare(a.createdAt);
  });
}

export function createSampleActivities(now = new Date()): Activity[] {
  const samples: Array<[number, ActivityType, number, number]> = [
    [0, "Walking", 32, 4],
    [0, "Running", 24, 5],
    [-1, "Yoga", 25, 4],
    [-2, "Basketball", 42, 5],
    [-4, "Walking", 35, 3],
    [-5, "Dancing", 30, 5],
    [-6, "Cycling", 40, 4],
    [-9, "Badminton", 38, 4],
    [-11, "Swimming", 28, 3],
  ];
  return samples.map(([offset, activity, minutes, energy], index) => {
    const dateKey = dayKeyOffset(offset, now);
    return {
      id: `sample-${index + 1}`,
      date: dateKey,
      activity,
      minutes,
      energy,
      createdAt: `${dateKey}T12:${String(index).padStart(2, "0")}:00.000Z`,
      source: "sample" as const,
    };
  });
}

export function createActivity(draft: ActivityDraft): Activity {
  return {
    ...draft,
    id: globalThis.crypto?.randomUUID?.() ?? `activity-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    createdAt: new Date().toISOString(),
    source: "user",
  };
}
