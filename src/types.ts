export const ACTIVITY_TYPES = [
  "Walking",
  "Running",
  "Cycling",
  "Swimming",
  "Football",
  "Basketball",
  "Badminton",
  "Yoga",
  "Dancing",
  "Other",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export type ActivitySource = "sample" | "user";

export interface Activity {
  id: string;
  date: string;
  activity: ActivityType;
  minutes: number;
  energy: number;
  createdAt: string;
  source: ActivitySource;
}

export interface ActivityDraft {
  date: string;
  activity: ActivityType;
  minutes: number;
  energy: number;
}

export interface AppPreferences {
  reduceMotion: boolean;
}

export type Page = "Dashboard" | "History" | "Goals" | "Insights" | "Settings";
