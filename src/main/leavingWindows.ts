import type { WebContents } from "electron";

/** How long a quit waits for its windows, so one that no longer answers never holds it. */
export const LEAVING_LIMIT_MS = 2_000;

/**
 * Tells windows the app is quitting, and waits until each has sent what it
 * still held: a choice on a card waiting for Undo
 * (primitives/predicted-changes.md, "The wait before a send"). Asked before the first mate
 * here stops, which is before the windows close.
 */
export class LeavingWindows {
  private readonly waiting = new Map<number, () => void>();

  /** A window answered `inf:window:leaving`. */
  left(windowId: number): void {
    this.waiting.get(windowId)?.();
  }

  async ask(windows: readonly WebContents[], limit = LEAVING_LIMIT_MS): Promise<void> {
    await Promise.all(
      windows.map(
        (contents) =>
          new Promise<void>((resolve) => {
            const { id } = contents;
            const done = () => {
              clearTimeout(timer);
              contents.off("destroyed", done);
              this.waiting.delete(id);
              resolve();
            };
            const timer = setTimeout(done, limit);
            this.waiting.set(id, done);
            contents.once("destroyed", done);
            contents.send("inf:window:leaving", {});
          }),
      ),
    );
  }
}

export const leavingWindows = new LeavingWindows();
