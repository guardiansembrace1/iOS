import { createDeviceStore } from "./device-store";
import { PLANS, type Plan } from "./plans";

interface StoredProgress {
  planId: string;
  daysDone: number;
}

const store = createDeviceStore<StoredProgress | null>(
  "ge.plan",
  null,
  (value): value is StoredProgress | null =>
    value === null ||
    (typeof value === "object" &&
      typeof (value as StoredProgress).planId === "string" &&
      Number.isInteger((value as StoredProgress).daysDone))
);

export interface PlanProgress {
  plan: Plan;
  daysDone: number;
  finished: boolean;
}

/** The reading plan being followed on this device. */
export function usePlan() {
  const stored = store.useValue();
  const plan = PLANS.find((p) => p.id === stored?.planId);

  const progress: PlanProgress | null =
    stored && plan
      ? { plan, daysDone: stored.daysDone, finished: stored.daysDone >= plan.days }
      : null;

  return {
    progress,
    start: (planId: string) => store.set({ planId, daysDone: 0 }),
    finishDay: () => {
      if (progress && !progress.finished) {
        store.set({ planId: progress.plan.id, daysDone: progress.daysDone + 1 });
      }
    },
  };
}
