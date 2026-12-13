export type HotkeyActionId =
  | "CLOCK_TOGGLE"
  | "STOPPAGE_PLUS_ONE"
  | "HOME_GOAL"
  | "AWAY_GOAL"
  | "UNDO_LAST"
  | "TOGGLE_SCOREBUG"
  | "CLEAN_FEED"
  | "CLEAR_BANNERS"
  | "LINEUP_HOME"
  | "LINEUP_AWAY"
  | "LINEUP_BOTH"
  | "SLATE_HALF_TIME"
  | "SLATE_FULL_TIME"
  | "TOGGLE_PENALTY_BUG";

export interface HotkeyDefinition {
  id: HotkeyActionId;
  label: string;
  description: string;
  category: "Clock" | "Scoring" | "Overlays & Clean Feed" | "Events";
  defaultCombo: string;
}

export const HOTKEY_DEFINITIONS: HotkeyDefinition[] = [
  {
    id: "CLOCK_TOGGLE",
    label: "Start / Pause Clock",
    description: "Toggle live match clock running or paused",
    category: "Clock",
    defaultCombo: "Space",
  },
  {
    id: "STOPPAGE_PLUS_ONE",
    label: "Add +1' Stoppage Time",
    description: "Increment added / stoppage time by 1 minute",
    category: "Clock",
    defaultCombo: "Shift+Equal",
  },
  {
    id: "HOME_GOAL",
    label: "Home Team Goal (+1)",
    description: "Log quick goal for the home team",
    category: "Scoring",
    defaultCombo: "Shift+H",
  },
  {
    id: "AWAY_GOAL",
    label: "Away Team Goal (+1)",
    description: "Log quick goal for the away team",
    category: "Scoring",
    defaultCombo: "Shift+A",
  },
  {
    id: "UNDO_LAST",
    label: "Undo Last Event",
    description: "Revert the most recent goal, card, or substitution",
    category: "Events",
    defaultCombo: "Shift+Z",
  },
  {
    id: "TOGGLE_SCOREBUG",
    label: "Show / Hide Scorebug",
    description: "Cleanly animate the main scorebug on or off screen",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+S",
  },
  {
    id: "CLEAN_FEED",
    label: "Clean Feed (Hide All)",
    description: "Hide scorebug, banners, lineups, slates, and penalty tracker",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+C",
  },
  {
    id: "CLEAR_BANNERS",
    label: "Clear Active Lower-Thirds",
    description: "Dismiss active lower-third banner, lineups, and status slates",
    category: "Overlays & Clean Feed",
    defaultCombo: "Escape",
  },
  {
    id: "LINEUP_HOME",
    label: "Toggle Home Lineup XI",
    description: "Show or hide the home team lineup graphic",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+1",
  },
  {
    id: "LINEUP_AWAY",
    label: "Toggle Away Lineup XI",
    description: "Show or hide the away team lineup graphic",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+2",
  },
  {
    id: "LINEUP_BOTH",
    label: "Toggle Both Lineups XI",
    description: "Show or hide both teams' starting lineups side-by-side",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+3",
  },
  {
    id: "SLATE_HALF_TIME",
    label: "Toggle Half-Time Slate",
    description: "Show or hide the Half-Time full broadcast slate",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+T",
  },
  {
    id: "SLATE_FULL_TIME",
    label: "Toggle Full-Time Slate",
    description: "Show or hide the Full-Time broadcast slate",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+F",
  },
  {
    id: "TOGGLE_PENALTY_BUG",
    label: "Toggle Penalty Tracker",
    description: "Show or hide the live penalty shootout graphic",
    category: "Overlays & Clean Feed",
    defaultCombo: "Shift+P",
  },
];

export type HotkeyMap = Record<HotkeyActionId, string>;

export const DEFAULT_HOTKEY_MAP: HotkeyMap = HOTKEY_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.id] = item.defaultCombo;
    return acc;
  },
  {} as HotkeyMap
);

const STORAGE_KEY = "score_studio_hotkeys_v1";

export function loadHotkeys(): HotkeyMap {
  if (typeof window === "undefined") return { ...DEFAULT_HOTKEY_MAP };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HOTKEY_MAP };
    const parsed = JSON.parse(raw) as Partial<HotkeyMap>;
    return { ...DEFAULT_HOTKEY_MAP, ...parsed };
  } catch {
    return { ...DEFAULT_HOTKEY_MAP };
  }
}

export function saveHotkeys(map: HotkeyMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function normalizeMainKey(e: KeyboardEvent): string | null {
  const code = e.code;
  if (
    code === "ShiftLeft" ||
    code === "ShiftRight" ||
    code === "ControlLeft" ||
    code === "ControlRight" ||
    code === "AltLeft" ||
    code === "AltRight" ||
    code === "MetaLeft" ||
    code === "MetaRight"
  ) {
    return null;
  }

  if (code === "Space") return "Space";
  if (code === "Escape") return "Escape";
  if (code === "Enter") return "Enter";
  if (code === "Backspace") return "Backspace";
  if (code === "Equal") return "Equal";
  if (code === "Minus") return "Minus";
  if (code.startsWith("Key") && code.length === 4) {
    return code.slice(3).toUpperCase();
  }
  if (code.startsWith("Digit") && code.length === 6) {
    return code.slice(5);
  }
  if (/^F([1-9]|1[0-2])$/.test(code)) {
    return code;
  }
  if (e.key.length === 1) {
    return e.key.toUpperCase();
  }
  return code;
}

export function keyboardEventToCombo(e: KeyboardEvent): string | null {
  const main = normalizeMainKey(e);
  if (!main) return null;

  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  parts.push(main);
  return parts.join("+");
}

export function formatComboLabel(combo: string): string {
  if (!combo) return "Unbound";
  return combo
    .replace("Equal", "+")
    .replace("Minus", "-")
    .replace("Escape", "Esc");
}
