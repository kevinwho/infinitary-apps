import * as m from "@shared/i18n/messages.generated";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useRestLabelWith } from "../core/restLabel";

/** The ring's box and its circle's radius, px. */
const RING = 16;
const RADIUS = 6;
const ROUND = 2 * Math.PI * RADIUS;

/** A long choice ends in an ellipsis here, so the pill never reaches the New badge or the view switch's room. */
const PILL_MAX = 320;

export type UndoPillProps = {
  /** The choice it takes back, in the words of the button that was pressed. */
  choice: string;
  /** The whole wait and how much of it has passed as the pill is drawn, ms. */
  wait: number;
  elapsed: number;
  /** The time stands still: the pointer or the keyboard is on the pill. */
  resting: boolean;
  /** Only "Undo", for a phone's row beside the message box; the choice is still in its label. */
  short?: boolean;
  keys?: string | undefined;
  "aria-keyshortcuts"?: string | undefined;
  onPress: () => void;
  /** The pointer moved on the pill or the keyboard came to it, or both left it. */
  onRest: (on: boolean) => void;
};

/**
 * Undo in the pager's place (design skill CardStack, "Undo"): it names the
 * choice just made, and its ring empties until the choice is sent.
 */
export function UndoPill({
  choice,
  wait,
  elapsed,
  resting,
  short = false,
  keys,
  "aria-keyshortcuts": shortcuts,
  onPress,
  onRest,
}: UndoPillProps) {
  const [pointer, setPointer] = useState(false);
  const [focused, setFocused] = useState(false);
  // The animation keeps its own time from here, stopped while the wait is.
  const [begunAt] = useState(elapsed);
  const rest = useRef(onRest);
  rest.current = onRest;
  const on = pointer || focused;
  useEffect(() => {
    if (!on) return;
    rest.current(true);
    // Also as the pill goes: a pointer that was on it no longer is.
    return () => rest.current(false);
  }, [on]);
  const words = m.phoneCardsSwipeUndoChoice({ choice });
  const label = useRestLabelWith<HTMLButtonElement>(
    words,
    { keys },
    {
      onPointerLeave: () => setPointer(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  );
  const icon: React.SVGProps<SVGSVGElement> = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: { flex: "none" },
  };
  return (
    // Read out as it comes, like the New badge beside it.
    <span aria-live="polite" style={{ display: "inline-flex", minWidth: 0 }}>
      <button
        {...label}
        type="button"
        data-card-undo=""
        // Never `onPointerEnter`: the pill can come up under the pointer that made the press, and a
        // hand left there would hold the choice back for good.
        onPointerMove={() => setPointer(true)}
        aria-label={words}
        aria-keyshortcuts={shortcuts}
        onClick={onPress}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "var(--space-2)",
          height: short ? 44 : 28,
          maxWidth: PILL_MAX,
          padding: "0 var(--space-3)",
          border: "1px solid",
          borderColor: on ? "var(--line-2)" : "var(--line-1)",
          borderRadius: "var(--radius-pill)",
          background: on ? "var(--bg-3)" : "var(--bg-2)",
          color: "var(--fg-1)",
          fontFamily: "var(--font-ui)",
          fontSize: "var(--text-sm)",
          cursor: "pointer",
          transition:
            "background var(--dur-fast) var(--ease-out), border-color var(--dur-fast) var(--ease-out)",
        }}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          strokeWidth={1.75}
          aria-hidden="true"
          {...icon}
        >
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </svg>
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            minWidth: 0,
          }}
        >
          {short ? m.phoneCardsSwipeUndo() : words}
        </span>
        <svg
          width={RING}
          height={RING}
          viewBox={`0 0 ${RING} ${RING}`}
          strokeWidth={2}
          aria-hidden="true"
          {...icon}
        >
          <circle cx={RING / 2} cy={RING / 2} r={RADIUS} stroke="var(--line-2)" />
          <circle
            data-card-undo-ring=""
            cx={RING / 2}
            cy={RING / 2}
            r={RADIUS}
            stroke="var(--accent)"
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`}
            strokeDasharray={ROUND}
            style={
              {
                "--undo-round": `${ROUND}px`,
                animationDuration: `${wait}ms`,
                animationDelay: `${-begunAt}ms`,
                animationPlayState: resting ? "paused" : "running",
              } as React.CSSProperties
            }
          />
        </svg>
      </button>
    </span>
  );
}
