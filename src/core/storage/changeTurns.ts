import { AsyncLocalStorage } from "node:async_hooks";
import * as m from "@shared/i18n/messages.generated";
import type { AppDatabase } from "./db";

/** Counts saves, since two in one millisecond have no order by the clock. */
let saves = 0;
let turns = 0;

/**
 * A setting change that gave no answer in time lets its line go
 * (`../dispatcher/changeLines.ts`), so a later choice may be saved while it
 * still runs. Every save of a setting comes through `noteSave`, which refuses
 * what such a change would write over a choice newer than its own.
 */
export class ChangeTurn {
  readonly began = saves;
  /** Which change started later, whatever order they save in. */
  readonly order = ++turns;
  private state: "held" | "let-go" | "ended" = "held";

  letGo(): void {
    if (this.state === "held") this.state = "let-go";
  }

  /** Work it started and nobody awaits still runs as this turn, and is never refused. */
  end(): void {
    this.state = "ended";
  }

  get late(): boolean {
    return this.state === "let-go";
  }
}

const running = new AsyncLocalStorage<ChangeTurn>();
const lastSaves = new WeakMap<
  AppDatabase,
  Map<string, { at: number; by: ChangeTurn | undefined }>
>();

export function duringChange<T>(turn: ChangeTurn, work: () => T): T {
  return running.run(turn, work);
}

/** Call in the same step as the write, before it: it throws where the write must not happen. */
export function noteSave(db: AppDatabase, key: string): void {
  let kept = lastSaves.get(db);
  if (!kept) {
    kept = new Map();
    lastSaves.set(db, kept);
  }
  const turn = running.getStore();
  const last = kept.get(key);
  if (turn?.late && last && last.at > turn.began) {
    // A still earlier change's late save is no newer choice; one no change made is.
    if (!last.by || last.by.order > turn.order) throw new Error(m.settingsLateChangeRefused());
  }
  saves += 1;
  kept.set(key, { at: saves, by: turn });
}
