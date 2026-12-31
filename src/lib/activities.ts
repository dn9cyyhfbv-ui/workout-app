import type { ActivityId, Effort } from "./types";

export const ACTIVITIES: { id: ActivityId; label: string; kind: "lift" | "run" | "soccer" }[] = [
  { id: "upper", label: "Upper", kind: "lift" },
  { id: "lower", label: "Lower", kind: "lift" },
  { id: "push", label: "Push", kind: "lift" },
  { id: "pull", label: "Pull", kind: "lift" },
  { id: "chest", label: "Chest", kind: "lift" },
  { id: "back", label: "Back", kind: "lift" },
  { id: "soccer", label: "Soccer", kind: "soccer" },
  { id: "short_run", label: "Short Run", kind: "run" },
  { id: "long_run", label: "Long Run", kind: "run" },
];

export const LIFT_DAYS = ACTIVITIES.filter((item) => item.kind === "lift");

export const ACTIVITY_LABEL: Record<ActivityId, string> = Object.fromEntries(
  ACTIVITIES.map((item) => [item.id, item.label]),
) as Record<ActivityId, string>;

export const EFFORTS: Effort[] = ["easy", "medium", "hard"];

export function isActivityId(value: string): value is ActivityId {
  return ACTIVITIES.some((item) => item.id === value);
}

export function isEffort(value: string): value is Effort {
  return value === "easy" || value === "medium" || value === "hard";
}

export function activityKind(activity: ActivityId): "lift" | "run" | "soccer" {
  return ACTIVITIES.find((item) => item.id === activity)?.kind ?? "lift";
}

export function isLiftDay(activity: ActivityId | null): boolean {
  return activity != null && activityKind(activity) === "lift";
}
