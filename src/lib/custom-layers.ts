export type CustomSceneId =
  | "scorebug"
  | "kickoff"
  | "halftime"
  | "fulltime"
  | "extratime"
  | "penalties"
  | "goal"
  | "card"
  | "substitution"
  | "custom"
  | "sponsor";

export type CustomLayerType = "image" | "text" | "logo" | "shape" | "widget";

export type TextBindingKey =
  | "static"
  | "home_score"
  | "away_score"
  | "home_name"
  | "home_short"
  | "away_name"
  | "away_short"
  | "clock"
  | "stoppage"
  | "phase_label"
  | "phase_short"
  | "home_penalties"
  | "away_penalties"
  | "home_red_cards"
  | "away_red_cards"
  | "match_title"
  | "venue"
  | "event_badge"
  | "event_title"
  | "event_subtitle"
  | "event_minute"
  | "event_jersey"
  | "event_team_name"
  | "sub_in_name"
  | "sub_in_number"
  | "sub_out_name"
  | "sub_out_number";

export type LogoBindingKey =
  | "home_logo"
  | "away_logo"
  | "event_team_logo"
  | "tournament_logo"
  | "channel_logo"
  | "sponsor_logo";

export type WidgetBindingKey =
  | "home_penalty_dots"
  | "away_penalty_dots"
  | "home_red_card_pips"
  | "away_red_card_pips";

export type DynamicColorBinding =
  | "custom"
  | "home_primary"
  | "home_secondary"
  | "away_primary"
  | "away_secondary"
  | "event_team_primary";

export type LayerBindingKey =
  | TextBindingKey
  | LogoBindingKey
  | WidgetBindingKey;

export interface CustomLayer {
  id: string;
  name: string;
  type: CustomLayerType;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  opacity: number;
  rotation: number;
  visible: boolean;
  locked: boolean;

  // Data binding
  binding?: LayerBindingKey;
  staticText?: string;
  hideWhenEmpty?: boolean;

  // Image properties
  imageUrl?: string | null;
  objectFit?: "contain" | "cover" | "fill";

  // Text properties
  fontFamily?: "barlow" | "cairo" | "inter" | "mono";
  fontSize?: number;
  fontWeight?: number;
  color?: string;
  textAlign?: "left" | "center" | "right";
  uppercase?: boolean;
  letterSpacing?: number;
  textShadow?: boolean;

  // Box / Shape properties
  bgColor?: string;
  colorBinding?: DynamicColorBinding;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
}

export interface CustomSceneConfig {
  enabled: boolean;
  layers: CustomLayer[];
}

export type CustomScenesMap = Partial<Record<CustomSceneId, CustomSceneConfig>>;

export const CUSTOM_SCENE_META: Array<{
  id: CustomSceneId;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: "scorebug",
    label: "Scorebug",
    shortLabel: "Scorebug",
    description: "Main live score, team names/logos, clock & extra time",
  },
  {
    id: "kickoff",
    label: "Kick-Off Slate",
    shortLabel: "Kick-Off",
    description: "Pre-match / Kick-Off matchup graphic",
  },
  {
    id: "halftime",
    label: "Half-Time Slate",
    shortLabel: "Half-Time",
    description: "Half-Time score slate",
  },
  {
    id: "fulltime",
    label: "Full-Time Slate",
    shortLabel: "Full-Time",
    description: "Full-Time final score graphic",
  },
  {
    id: "extratime",
    label: "Extra-Time Slate",
    shortLabel: "Extra Time",
    description: "Extra-Time interval / kickoff slate",
  },
  {
    id: "penalties",
    label: "Penalty Shootout",
    shortLabel: "Penalties",
    description: "Live penalty shootout score & kick dots tracker",
  },
  {
    id: "goal",
    label: "Goal Banner",
    shortLabel: "Goal",
    description: "Goal scorer, assist, minute & updated score lower-third",
  },
  {
    id: "card",
    label: "Card Banner",
    shortLabel: "Card",
    description: "Yellow / 2nd Yellow / Red card lower-third",
  },
  {
    id: "substitution",
    label: "Substitution",
    shortLabel: "Sub",
    description: "Player IN / Player OUT substitution graphic",
  },
  {
    id: "custom",
    label: "Custom Lower-Third",
    shortLabel: "Lower-3rd",
    description: "Stadium, Commentator, Watch Live & custom titles",
  },
  {
    id: "sponsor",
    label: "Sponsor Banner",
    shortLabel: "Sponsor",
    description: "Custom sponsor logo & promotional banner",
  },
];

export const TEXT_BINDING_OPTIONS: Array<{
  value: TextBindingKey;
  label: string;
  group: string;
}> = [
  { value: "home_score", label: "Score A (Home Score)", group: "Scores & Teams" },
  { value: "away_score", label: "Score B (Away Score)", group: "Scores & Teams" },
  { value: "home_name", label: "Team A Full Name", group: "Scores & Teams" },
  { value: "home_short", label: "Team A Short Tag (KUW)", group: "Scores & Teams" },
  { value: "away_name", label: "Team B Full Name", group: "Scores & Teams" },
  { value: "away_short", label: "Team B Short Tag (FCB)", group: "Scores & Teams" },
  { value: "clock", label: "Match Clock (67:24)", group: "Clock & Phase" },
  { value: "stoppage", label: "Extra / Stoppage Time (+3')", group: "Clock & Phase" },
  { value: "phase_label", label: "Match Phase Full (2ND HALF)", group: "Clock & Phase" },
  { value: "phase_short", label: "Match Phase Short (2H)", group: "Clock & Phase" },
  { value: "home_penalties", label: "Penalty Score A", group: "Penalties & Cards" },
  { value: "away_penalties", label: "Penalty Score B", group: "Penalties & Cards" },
  { value: "home_red_cards", label: "Team A Red Cards Count", group: "Penalties & Cards" },
  { value: "away_red_cards", label: "Team B Red Cards Count", group: "Penalties & Cards" },
  { value: "match_title", label: "Match / Tournament Title", group: "Match Info" },
  { value: "venue", label: "Stadium / Venue", group: "Match Info" },
  { value: "event_badge", label: "Event / Banner Badge (GOAL!)", group: "Event / Lower-Third" },
  { value: "event_title", label: "Scorer / Player / Banner Title", group: "Event / Lower-Third" },
  { value: "event_subtitle", label: "Assist / Subtitle", group: "Event / Lower-Third" },
  { value: "event_minute", label: "Event Minute (67')", group: "Event / Lower-Third" },
  { value: "event_jersey", label: "Player Jersey (#9)", group: "Event / Lower-Third" },
  { value: "event_team_name", label: "Event Team Name", group: "Event / Lower-Third" },
  { value: "sub_in_name", label: "Sub IN Player Name", group: "Substitution" },
  { value: "sub_in_number", label: "Sub IN Jersey (#19)", group: "Substitution" },
  { value: "sub_out_name", label: "Sub OUT Player Name", group: "Substitution" },
  { value: "sub_out_number", label: "Sub OUT Jersey (#11)", group: "Substitution" },
  { value: "static", label: "Static Custom Text", group: "Custom" },
];

export const LOGO_BINDING_OPTIONS: Array<{
  value: LogoBindingKey;
  label: string;
}> = [
  { value: "home_logo", label: "Team A Logo (Home)" },
  { value: "away_logo", label: "Team B Logo (Away)" },
  { value: "event_team_logo", label: "Event Team Logo" },
  { value: "tournament_logo", label: "Tournament Logo" },
  { value: "channel_logo", label: "Channel Logo" },
  { value: "sponsor_logo", label: "Active Sponsor Logo" },
];

export const WIDGET_BINDING_OPTIONS: Array<{
  value: WidgetBindingKey;
  label: string;
}> = [
  { value: "home_penalty_dots", label: "Team A Penalty Kicks (✓/✕)" },
  { value: "away_penalty_dots", label: "Team B Penalty Kicks (✓/✕)" },
  { value: "home_red_card_pips", label: "Team A Red Card Pips" },
  { value: "away_red_card_pips", label: "Team B Red Card Pips" },
];

export function makeLayerId(prefix: string = "layer"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Generates an editable layer-by-layer starter blueprint for any broadcast scene
 * so operators can drag, resize, recolor, or swap in a custom PNG background plate immediately.
 */
export function createStarterBlueprint(sceneId: CustomSceneId): CustomLayer[] {
  const base = (
    idx: number,
    partial: Omit<CustomLayer, "id" | "zIndex" | "opacity" | "rotation" | "visible" | "locked"> & {
      opacity?: number;
      rotation?: number;
    }
  ): CustomLayer => ({
    id: makeLayerId(sceneId),
    zIndex: idx,
    opacity: partial.opacity ?? 1,
    rotation: partial.rotation ?? 0,
    visible: true,
    locked: false,
    ...partial,
  });

  if (sceneId === "scorebug") {
    return [
      base(1, {
        name: "Scorebug Base Plate",
        type: "shape",
        x: 56,
        y: 44,
        width: 780,
        height: 68,
        bgColor: "#0B1120E8",
        colorBinding: "custom",
        borderColor: "#38BDF880",
        borderWidth: 2,
        borderRadius: 12,
      }),
      base(2, {
        name: "Team A Color Bar",
        type: "shape",
        x: 56,
        y: 44,
        width: 12,
        height: 68,
        bgColor: "#1D4ED8",
        colorBinding: "home_primary",
        borderRadius: 6,
      }),
      base(3, {
        name: "Team A Logo",
        type: "logo",
        binding: "home_logo",
        x: 78,
        y: 54,
        width: 48,
        height: 48,
        objectFit: "contain",
      }),
      base(4, {
        name: "Team A Short",
        type: "text",
        binding: "home_short",
        x: 132,
        y: 48,
        width: 110,
        height: 60,
        fontFamily: "barlow",
        fontSize: 34,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "left",
        uppercase: true,
        textShadow: true,
      }),
      base(5, {
        name: "Score A",
        type: "text",
        binding: "home_score",
        x: 246,
        y: 50,
        width: 68,
        height: 56,
        fontFamily: "barlow",
        fontSize: 42,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 8,
        textAlign: "center",
        textShadow: true,
      }),
      base(6, {
        name: "Score B",
        type: "text",
        binding: "away_score",
        x: 322,
        y: 50,
        width: 68,
        height: 56,
        fontFamily: "barlow",
        fontSize: 42,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 8,
        textAlign: "center",
        textShadow: true,
      }),
      base(7, {
        name: "Team B Short",
        type: "text",
        binding: "away_short",
        x: 400,
        y: 48,
        width: 110,
        height: 60,
        fontFamily: "barlow",
        fontSize: 34,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "right",
        uppercase: true,
        textShadow: true,
      }),
      base(8, {
        name: "Team B Logo",
        type: "logo",
        binding: "away_logo",
        x: 518,
        y: 54,
        width: 48,
        height: 48,
        objectFit: "contain",
      }),
      base(9, {
        name: "Team B Color Bar",
        type: "shape",
        x: 576,
        y: 44,
        width: 12,
        height: 68,
        bgColor: "#B91C1C",
        colorBinding: "away_primary",
        borderRadius: 6,
      }),
      base(10, {
        name: "Match Clock",
        type: "text",
        binding: "clock",
        x: 598,
        y: 48,
        width: 145,
        height: 60,
        fontFamily: "mono",
        fontSize: 32,
        fontWeight: 800,
        color: "#FACC15",
        textAlign: "center",
        textShadow: true,
      }),
      base(11, {
        name: "Extra / Stoppage (+)",
        type: "text",
        binding: "stoppage",
        x: 748,
        y: 54,
        width: 76,
        height: 48,
        fontFamily: "mono",
        fontSize: 24,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#EF4444",
        borderRadius: 8,
        textAlign: "center",
        hideWhenEmpty: true,
      }),
    ];
  }

  if (
    sceneId === "kickoff" ||
    sceneId === "halftime" ||
    sceneId === "fulltime" ||
    sceneId === "extratime"
  ) {
    const labelMap: Record<string, string> = {
      kickoff: "KICK OFF",
      halftime: "HALF TIME",
      fulltime: "FULL TIME",
      extratime: "EXTRA TIME",
    };
    return [
      base(1, {
        name: "Slate Backdrop Card",
        type: "shape",
        x: 360,
        y: 330,
        width: 1200,
        height: 400,
        bgColor: "#0B1120F0",
        colorBinding: "custom",
        borderColor: "#38BDF8",
        borderWidth: 3,
        borderRadius: 20,
      }),
      base(2, {
        name: "Slate Status Header",
        type: "text",
        binding: "static",
        staticText: labelMap[sceneId],
        x: 610,
        y: 356,
        width: 700,
        height: 54,
        fontFamily: "barlow",
        fontSize: 34,
        fontWeight: 900,
        color: "#FACC15",
        letterSpacing: 6,
        textAlign: "center",
        uppercase: true,
      }),
      base(3, {
        name: "Tournament / Match Title",
        type: "text",
        binding: "match_title",
        x: 460,
        y: 412,
        width: 1000,
        height: 36,
        fontFamily: "inter",
        fontSize: 20,
        fontWeight: 700,
        color: "#CBD5E1",
        textAlign: "center",
      }),
      base(4, {
        name: "Team A Logo",
        type: "logo",
        binding: "home_logo",
        x: 450,
        y: 480,
        width: 140,
        height: 140,
        objectFit: "contain",
      }),
      base(5, {
        name: "Team A Name",
        type: "text",
        binding: "home_name",
        x: 390,
        y: 632,
        width: 260,
        height: 48,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "center",
        uppercase: true,
      }),
      base(6, {
        name: "Score A",
        type: "text",
        binding: "home_score",
        x: 730,
        y: 495,
        width: 160,
        height: 120,
        fontFamily: "barlow",
        fontSize: 92,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 16,
        textAlign: "center",
      }),
      base(7, {
        name: "Score Divider",
        type: "text",
        binding: "static",
        staticText: "-",
        x: 910,
        y: 505,
        width: 100,
        height: 100,
        fontFamily: "barlow",
        fontSize: 72,
        fontWeight: 900,
        color: "#38BDF8",
        textAlign: "center",
      }),
      base(8, {
        name: "Score B",
        type: "text",
        binding: "away_score",
        x: 1030,
        y: 495,
        width: 160,
        height: 120,
        fontFamily: "barlow",
        fontSize: 92,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 16,
        textAlign: "center",
      }),
      base(9, {
        name: "Team B Logo",
        type: "logo",
        binding: "away_logo",
        x: 1330,
        y: 480,
        width: 140,
        height: 140,
        objectFit: "contain",
      }),
      base(10, {
        name: "Team B Name",
        type: "text",
        binding: "away_name",
        x: 1270,
        y: 632,
        width: 260,
        height: 48,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "center",
        uppercase: true,
      }),
    ];
  }

  if (sceneId === "penalties") {
    return [
      base(1, {
        name: "Penalty Tracker Plate",
        type: "shape",
        x: 420,
        y: 800,
        width: 1080,
        height: 210,
        bgColor: "#0B1120F2",
        colorBinding: "custom",
        borderColor: "#FACC15",
        borderWidth: 2,
        borderRadius: 16,
      }),
      base(2, {
        name: "Header Badge",
        type: "text",
        binding: "static",
        staticText: "PENALTY SHOOTOUT",
        x: 720,
        y: 814,
        width: 480,
        height: 36,
        fontFamily: "barlow",
        fontSize: 22,
        fontWeight: 900,
        color: "#FACC15",
        letterSpacing: 5,
        textAlign: "center",
        uppercase: true,
      }),
      base(3, {
        name: "Team A Logo",
        type: "logo",
        binding: "home_logo",
        x: 455,
        y: 862,
        width: 44,
        height: 44,
        objectFit: "contain",
      }),
      base(4, {
        name: "Team A Short",
        type: "text",
        binding: "home_short",
        x: 512,
        y: 862,
        width: 130,
        height: 44,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "left",
      }),
      base(5, {
        name: "Penalty Score A",
        type: "text",
        binding: "home_penalties",
        x: 650,
        y: 860,
        width: 66,
        height: 48,
        fontFamily: "barlow",
        fontSize: 36,
        fontWeight: 900,
        color: "#FACC15",
        bgColor: "#1E293B",
        borderRadius: 8,
        textAlign: "center",
      }),
      base(6, {
        name: "Team A Kick Dots",
        type: "widget",
        binding: "home_penalty_dots",
        x: 740,
        y: 864,
        width: 720,
        height: 42,
      }),
      base(7, {
        name: "Team B Logo",
        type: "logo",
        binding: "away_logo",
        x: 455,
        y: 930,
        width: 44,
        height: 44,
        objectFit: "contain",
      }),
      base(8, {
        name: "Team B Short",
        type: "text",
        binding: "away_short",
        x: 512,
        y: 930,
        width: 130,
        height: 44,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "left",
      }),
      base(9, {
        name: "Penalty Score B",
        type: "text",
        binding: "away_penalties",
        x: 650,
        y: 928,
        width: 66,
        height: 48,
        fontFamily: "barlow",
        fontSize: 36,
        fontWeight: 900,
        color: "#FACC15",
        bgColor: "#1E293B",
        borderRadius: 8,
        textAlign: "center",
      }),
      base(10, {
        name: "Team B Kick Dots",
        type: "widget",
        binding: "away_penalty_dots",
        x: 740,
        y: 932,
        width: 720,
        height: 42,
      }),
    ];
  }

  // Goal / Card / Substitution / Custom / Sponsor Lower-Third Blueprint
  return [
    base(1, {
      name: "Lower-Third Plate",
      type: "shape",
      x: 340,
      y: 850,
      width: 1240,
      height: 150,
      bgColor: "#0B1120F2",
      colorBinding: "custom",
      borderColor: "#38BDF8",
      borderWidth: 2,
      borderRadius: 16,
    }),
    base(2, {
      name: "Accent Team Stripe",
      type: "shape",
      x: 340,
      y: 850,
      width: 16,
      height: 150,
      bgColor: "#38BDF8",
      colorBinding: sceneId === "custom" || sceneId === "sponsor" ? "custom" : "event_team_primary",
      borderRadius: 8,
    }),
    base(3, {
      name: sceneId === "sponsor" ? "Sponsor Logo" : "Event Team Logo",
      type: "logo",
      binding: sceneId === "sponsor" ? "sponsor_logo" : "event_team_logo",
      x: 382,
      y: 874,
      width: 104,
      height: 104,
      objectFit: "contain",
    }),
    base(4, {
      name: "Event Badge",
      type: "text",
      binding: "event_badge",
      x: 514,
      y: 868,
      width: 280,
      height: 36,
      fontFamily: "barlow",
      fontSize: 22,
      fontWeight: 900,
      color: "#090D16",
      bgColor: "#FACC15",
      borderRadius: 8,
      textAlign: "center",
      uppercase: true,
    }),
    base(5, {
      name: "Main Title / Scorer",
      type: "text",
      binding: "event_title",
      x: 514,
      y: 908,
      width: 820,
      height: 50,
      fontFamily: "barlow",
      fontSize: 42,
      fontWeight: 900,
      color: "#FFFFFF",
      textAlign: "left",
      textShadow: true,
    }),
    base(6, {
      name: "Subtitle / Assist",
      type: "text",
      binding: "event_subtitle",
      x: 514,
      y: 956,
      width: 820,
      height: 32,
      fontFamily: "inter",
      fontSize: 21,
      fontWeight: 600,
      color: "#CBD5E1",
      textAlign: "left",
      hideWhenEmpty: true,
    }),
    base(7, {
      name: "Event Minute",
      type: "text",
      binding: "event_minute",
      x: 1380,
      y: 882,
      width: 165,
      height: 84,
      fontFamily: "mono",
      fontSize: 46,
      fontWeight: 900,
      color: "#FACC15",
      textAlign: "center",
      hideWhenEmpty: true,
    }),
  ];
}
