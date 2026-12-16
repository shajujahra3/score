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
  | "sub_out_number"
  // Cricket live bindings
  | "cricket_batting_short"
  | "cricket_bowling_short"
  | "cricket_innings_label"
  | "cricket_partnership"
  | "cricket_score_wickets"
  | "cricket_overs"
  | "cricket_crr"
  | "cricket_rrr"
  | "cricket_target"
  | "cricket_striker"
  | "cricket_non_striker"
  | "cricket_bowler"
  | "cricket_over_balls"
  // Racket & Net sports (Padel / Badminton / Volleyball)
  | "sets_home"
  | "sets_away"
  | "games_home"
  | "games_away"
  | "points_home"
  | "points_away"
  | "server_label"
  | "set_history"
  | "sport_alert_badge"
  | "volleyball_timeouts_home"
  | "volleyball_timeouts_away"
  // Basketball live bindings
  | "bball_quarter"
  | "bball_clock"
  | "shot_clock"
  | "fouls_home"
  | "fouls_away"
  | "bonus_home"
  | "bonus_away"
  | "timeouts_home"
  | "timeouts_away"
  | "bball_possession_label";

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
  | "away_red_card_pips"
  | "cricket_over_dots"
  | "serve_indicator_home"
  | "serve_indicator_away"
  | "bball_foul_pips_home"
  | "bball_foul_pips_away"
  | "bball_timeout_pips_home"
  | "bball_timeout_pips_away"
  | "bball_possession_arrow";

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
  // Cricket
  { value: "cricket_batting_short", label: "Cricket Batting Team Short (MUM)", group: "Cricket" },
  { value: "cricket_bowling_short", label: "Cricket Bowling Team Short (LHR)", group: "Cricket" },
  { value: "cricket_innings_label", label: "Cricket Innings (1ST / 2ND INNINGS)", group: "Cricket" },
  { value: "cricket_partnership", label: "Cricket Partnership (P'SHIP 42(29))", group: "Cricket" },
  { value: "cricket_score_wickets", label: "Cricket Score/Wickets (142/4)", group: "Cricket" },
  { value: "cricket_overs", label: "Cricket Overs (16.3)", group: "Cricket" },
  { value: "cricket_crr", label: "Cricket CRR (8.61)", group: "Cricket" },
  { value: "cricket_rrr", label: "Cricket RRR (9.20)", group: "Cricket" },
  { value: "cricket_target", label: "Cricket Target / Chase Info", group: "Cricket" },
  { value: "cricket_striker", label: "Cricket Striker (Name* 42(28))", group: "Cricket" },
  { value: "cricket_non_striker", label: "Cricket Non-Striker (Name 18(14))", group: "Cricket" },
  { value: "cricket_bowler", label: "Cricket Bowler (Name 2-24 (3.3))", group: "Cricket" },
  { value: "cricket_over_balls", label: "Cricket This Over Text (1 4 W 0 6)", group: "Cricket" },
  // Padel / Badminton / Volleyball
  { value: "sets_home", label: "Sets Won A", group: "Padel / Badminton / Volleyball" },
  { value: "sets_away", label: "Sets Won B", group: "Padel / Badminton / Volleyball" },
  { value: "games_home", label: "Padel Games A", group: "Padel / Badminton / Volleyball" },
  { value: "games_away", label: "Padel Games B", group: "Padel / Badminton / Volleyball" },
  { value: "points_home", label: "Current Points A (40 / 21)", group: "Padel / Badminton / Volleyball" },
  { value: "points_away", label: "Current Points B (30 / 18)", group: "Padel / Badminton / Volleyball" },
  { value: "server_label", label: "Serving Side Tag", group: "Padel / Badminton / Volleyball" },
  { value: "set_history", label: "Completed Sets (6-4 | 3-6)", group: "Padel / Badminton / Volleyball" },
  { value: "sport_alert_badge", label: "Alert Badge (SET POINT / GOLDEN PT)", group: "Padel / Badminton / Volleyball" },
  { value: "volleyball_timeouts_home", label: "Volleyball Timeouts A (TO 2)", group: "Padel / Badminton / Volleyball" },
  { value: "volleyball_timeouts_away", label: "Volleyball Timeouts B (TO 1)", group: "Padel / Badminton / Volleyball" },
  // Basketball
  { value: "bball_quarter", label: "Basketball Quarter (Q3 / OT)", group: "Basketball" },
  { value: "bball_clock", label: "Basketball Countdown Clock", group: "Basketball" },
  { value: "shot_clock", label: "Basketball Shot Clock (24)", group: "Basketball" },
  { value: "fouls_home", label: "Basketball Team A Fouls", group: "Basketball" },
  { value: "fouls_away", label: "Basketball Team B Fouls", group: "Basketball" },
  { value: "bonus_home", label: "Basketball Team A BONUS", group: "Basketball" },
  { value: "bonus_away", label: "Basketball Team B BONUS", group: "Basketball" },
  { value: "timeouts_home", label: "Basketball Team A Timeouts", group: "Basketball" },
  { value: "timeouts_away", label: "Basketball Team B Timeouts", group: "Basketball" },
  { value: "bball_possession_label", label: "Basketball Possession Tag", group: "Basketball" },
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
  sport?: string;
}> = [
  { value: "home_penalty_dots", label: "[Football] Team A Penalty Kicks (✓/✕)", sport: "soccer" },
  { value: "away_penalty_dots", label: "[Football] Team B Penalty Kicks (✓/✕)", sport: "soccer" },
  { value: "home_red_card_pips", label: "[Football] Team A Red Card Pips", sport: "soccer" },
  { value: "away_red_card_pips", label: "[Football] Team B Red Card Pips", sport: "soccer" },
  { value: "cricket_over_dots", label: "[Cricket] This Over Colored Ball Dots", sport: "cricket" },
  { value: "serve_indicator_home", label: "[Racket/Net] Side A Serve Indicator Dot", sport: "set" },
  { value: "serve_indicator_away", label: "[Racket/Net] Side B Serve Indicator Dot", sport: "set" },
  { value: "bball_foul_pips_home", label: "[Basketball] Team A Foul Pips (5 + Bonus)", sport: "basketball" },
  { value: "bball_foul_pips_away", label: "[Basketball] Team B Foul Pips (5 + Bonus)", sport: "basketball" },
  { value: "bball_timeout_pips_home", label: "[Basketball] Team A Timeout Bars", sport: "basketball" },
  { value: "bball_timeout_pips_away", label: "[Basketball] Team B Timeout Bars", sport: "basketball" },
  { value: "bball_possession_arrow", label: "[Basketball] Possession Arrow (◀ / ▶)", sport: "basketball" },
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

export function getSceneMetaForSport(sportSlug: string): Array<{
  id: CustomSceneId;
  label: string;
  shortLabel: string;
  description: string;
}> {
  if (!sportSlug || sportSlug === "soccer") {
    return CUSTOM_SCENE_META;
  }

  if (sportSlug === "cricket") {
    return [
      { id: "scorebug", label: "Cricket Scorebug", shortLabel: "Scorebug", description: "Runs/Wickets, Overs, CRR/RRR, Striker/Bowler & Over Dots" },
      { id: "kickoff", label: "Match Start / Toss Slate", shortLabel: "Match Start", description: "Pre-match / Toss matchup graphic" },
      { id: "halftime", label: "Innings Break Slate", shortLabel: "Innings Break", description: "1st Innings summary & target chase slate" },
      { id: "fulltime", label: "Match Result Slate", shortLabel: "Full-Time", description: "Final Cricket result & score summary" },
      { id: "custom", label: "Boundary / Wicket / Info Banner", shortLabel: "Event / Lower-3rd", description: "SIX!, FOUR!, WICKET!, Stadium & custom Cricket lower-thirds" },
      { id: "sponsor", label: "Sponsor Banner", shortLabel: "Sponsor", description: "Dedicated sponsor card or full-width lower strip" },
    ];
  }

  if (sportSlug === "padel" || sportSlug === "badminton" || sportSlug === "volleyball") {
    const label =
      sportSlug === "padel"
        ? "Padel"
        : sportSlug === "badminton"
          ? "Badminton"
          : "Volleyball";
    return [
      { id: "scorebug", label: `${label} Scorebug`, shortLabel: "Scorebug", description: "Live Sets, Games/Points, Serve Dot & Alert Badge" },
      { id: "kickoff", label: "Court Intro Slate", shortLabel: "Match Start", description: "Pre-match court matchup graphic" },
      { id: "halftime", label: "Set Break Slate", shortLabel: "Set Break", description: "Between-sets score & set history slate" },
      { id: "fulltime", label: "Match Result Slate", shortLabel: "Full-Time", description: "Final sets & score history graphic" },
      { id: "custom", label: "Set Point / Timeout / Info Banner", shortLabel: "Event / Lower-3rd", description: "SET POINT, MATCH POINT, TIMEOUT & custom lower-thirds" },
      { id: "sponsor", label: "Sponsor Banner", shortLabel: "Sponsor", description: "Dedicated sponsor card or full-width lower strip" },
    ];
  }

  if (sportSlug === "basketball") {
    return [
      { id: "scorebug", label: "Basketball Scorebug", shortLabel: "Scorebug", description: "Quarter, Countdown Clock, 24s Shot Clock, Fouls, Bonus & Timeouts" },
      { id: "kickoff", label: "Tip-Off Slate", shortLabel: "Tip-Off", description: "Pre-game Tip-Off matchup graphic" },
      { id: "halftime", label: "Half-Time / Quarter Slate", shortLabel: "Half-Time", description: "Quarter / Half-Time score slate" },
      { id: "fulltime", label: "Final Score Slate", shortLabel: "Final", description: "Full-Time final score graphic" },
      { id: "custom", label: "3-Pointer / Timeout / Info Banner", shortLabel: "Event / Lower-3rd", description: "3-POINTER!, TIMEOUT, Foul & custom arena lower-thirds" },
      { id: "sponsor", label: "Sponsor Banner", shortLabel: "Sponsor", description: "Dedicated sponsor card or full-width lower strip" },
    ];
  }

  return CUSTOM_SCENE_META;
}

export function createSportScorebugBlueprint(sportSlug: string): CustomLayer[] {
  const mk = (
    idx: number,
    partial: Omit<
      CustomLayer,
      "id" | "zIndex" | "opacity" | "rotation" | "visible" | "locked"
    >
  ): CustomLayer => ({
    id: makeLayerId(`sp-${idx}`),
    zIndex: idx,
    opacity: 1,
    rotation: 0,
    visible: true,
    locked: false,
    ...partial,
  });

  if (sportSlug === "cricket") {
    return [
      mk(1, {
        name: "Cricket Bottom Bar Plate",
        type: "shape",
        x: 160,
        y: 944,
        width: 1600,
        height: 98,
        bgColor: "#0B1120F0",
        colorBinding: "custom",
        borderColor: "#38BDF8",
        borderWidth: 2,
        borderRadius: 12,
      }),
      mk(2, {
        name: "Batting Team Accent Box",
        type: "shape",
        x: 160,
        y: 944,
        width: 340,
        height: 98,
        colorBinding: "home_primary",
        borderRadius: 12,
      }),
      mk(3, {
        name: "Batting Team Logo",
        type: "logo",
        binding: "home_logo",
        x: 176,
        y: 965,
        width: 56,
        height: 56,
      }),
      mk(4, {
        name: "Batting Short",
        type: "text",
        binding: "cricket_batting_short",
        x: 240,
        y: 950,
        width: 110,
        height: 30,
        fontFamily: "barlow",
        fontSize: 22,
        fontWeight: 900,
        color: "#E2E8F0",
        textAlign: "left",
        uppercase: true,
      }),
      mk(5, {
        name: "Runs / Wickets",
        type: "text",
        binding: "cricket_score_wickets",
        x: 240,
        y: 974,
        width: 155,
        height: 56,
        fontFamily: "barlow",
        fontSize: 50,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "left",
        textShadow: true,
      }),
      mk(6, {
        name: "Overs",
        type: "text",
        binding: "cricket_overs",
        x: 390,
        y: 988,
        width: 104,
        height: 34,
        fontFamily: "mono",
        fontSize: 22,
        fontWeight: 800,
        color: "#FACC15",
        textAlign: "left",
      }),
      mk(7, {
        name: "Striker Live",
        type: "text",
        binding: "cricket_striker",
        x: 524,
        y: 954,
        width: 340,
        height: 38,
        fontFamily: "barlow",
        fontSize: 26,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "left",
      }),
      mk(8, {
        name: "Non-Striker Live",
        type: "text",
        binding: "cricket_non_striker",
        x: 524,
        y: 994,
        width: 340,
        height: 34,
        fontFamily: "barlow",
        fontSize: 22,
        fontWeight: 600,
        color: "#CBD5E1",
        textAlign: "left",
      }),
      mk(9, {
        name: "Target / CRR Info",
        type: "text",
        binding: "cricket_target",
        x: 880,
        y: 954,
        width: 360,
        height: 34,
        fontFamily: "barlow",
        fontSize: 23,
        fontWeight: 800,
        color: "#38BDF8",
        textAlign: "left",
      }),
      mk(10, {
        name: "This Over Ball Dots (Widget)",
        type: "widget",
        binding: "cricket_over_dots",
        x: 880,
        y: 992,
        width: 360,
        height: 38,
      }),
      mk(11, {
        name: "Current Bowler",
        type: "text",
        binding: "cricket_bowler",
        x: 1260,
        y: 954,
        width: 476,
        height: 38,
        fontFamily: "barlow",
        fontSize: 26,
        fontWeight: 800,
        color: "#F8FAFC",
        textAlign: "right",
      }),
      mk(12, {
        name: "Innings & Partnership",
        type: "text",
        binding: "cricket_partnership",
        x: 1260,
        y: 996,
        width: 476,
        height: 30,
        fontFamily: "barlow",
        fontSize: 20,
        fontWeight: 700,
        color: "#FACC15",
        textAlign: "right",
      }),
    ];
  }

  if (sportSlug === "padel" || sportSlug === "badminton" || sportSlug === "volleyball") {
    const isPadel = sportSlug === "padel";
    const isVolley = sportSlug === "volleyball";
    return [
      mk(1, {
        name: "Set Scorebug Plate",
        type: "shape",
        x: 52,
        y: 44,
        width: isPadel ? 660 : isVolley ? 620 : 570,
        height: 118,
        bgColor: "#0B1120F0",
        colorBinding: "custom",
        borderColor: "#38BDF8",
        borderWidth: 2,
        borderRadius: 12,
      }),
      mk(2, {
        name: "Side A Bar",
        type: "shape",
        x: 52,
        y: 44,
        width: 10,
        height: 59,
        colorBinding: "home_primary",
      }),
      mk(3, {
        name: "Side B Bar",
        type: "shape",
        x: 52,
        y: 103,
        width: 10,
        height: 59,
        colorBinding: "away_primary",
      }),
      mk(4, {
        name: "Serve Dot A (Widget)",
        type: "widget",
        binding: "serve_indicator_home",
        x: 72,
        y: 59,
        width: 24,
        height: 24,
      }),
      mk(5, {
        name: "Serve Dot B (Widget)",
        type: "widget",
        binding: "serve_indicator_away",
        x: 72,
        y: 118,
        width: 24,
        height: 24,
      }),
      mk(6, {
        name: "Side A Name",
        type: "text",
        binding: "home_name",
        x: 102,
        y: 52,
        width: 270,
        height: 40,
        fontFamily: "barlow",
        fontSize: 28,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "left",
        uppercase: true,
      }),
      mk(7, {
        name: "Side B Name",
        type: "text",
        binding: "away_name",
        x: 102,
        y: 111,
        width: 270,
        height: 40,
        fontFamily: "barlow",
        fontSize: 28,
        fontWeight: 800,
        color: "#FFFFFF",
        textAlign: "left",
        uppercase: true,
      }),
      mk(8, {
        name: "Sets A",
        type: "text",
        binding: "sets_home",
        x: 388,
        y: 52,
        width: 64,
        height: 40,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 900,
        color: "#CBD5E1",
        textAlign: "center",
        bgColor: "#1E293B",
        borderRadius: 6,
      }),
      mk(9, {
        name: "Sets B",
        type: "text",
        binding: "sets_away",
        x: 388,
        y: 111,
        width: 64,
        height: 40,
        fontFamily: "barlow",
        fontSize: 32,
        fontWeight: 900,
        color: "#CBD5E1",
        textAlign: "center",
        bgColor: "#1E293B",
        borderRadius: 6,
      }),
      ...(isPadel
        ? [
            mk(10, {
              name: "Games A",
              type: "text",
              binding: "games_home",
              x: 464,
              y: 52,
              width: 72,
              height: 40,
              fontFamily: "barlow",
              fontSize: 34,
              fontWeight: 900,
              color: "#38BDF8",
              textAlign: "center",
            }),
            mk(11, {
              name: "Games B",
              type: "text",
              binding: "games_away",
              x: 464,
              y: 111,
              width: 72,
              height: 40,
              fontFamily: "barlow",
              fontSize: 34,
              fontWeight: 900,
              color: "#38BDF8",
              textAlign: "center",
            }),
          ]
        : []),
      mk(12, {
        name: "Points A",
        type: "text",
        binding: "points_home",
        x: isPadel ? 548 : 472,
        y: 52,
        width: 120,
        height: 42,
        fontFamily: "barlow",
        fontSize: 36,
        fontWeight: 900,
        color: "#FACC15",
        textAlign: "center",
      }),
      mk(13, {
        name: "Points B",
        type: "text",
        binding: "points_away",
        x: isPadel ? 548 : 472,
        y: 111,
        width: 120,
        height: 42,
        fontFamily: "barlow",
        fontSize: 36,
        fontWeight: 900,
        color: "#FACC15",
        textAlign: "center",
      }),
      mk(14, {
        name: "Alert Badge (Set/Match/Golden Pt)",
        type: "text",
        binding: "sport_alert_badge",
        x: 52,
        y: 168,
        width: 240,
        height: 32,
        fontFamily: "barlow",
        fontSize: 20,
        fontWeight: 900,
        color: "#090D16",
        bgColor: "#FACC15",
        borderRadius: 6,
        textAlign: "center",
        hideWhenEmpty: true,
      }),
      mk(15, {
        name: "Completed Sets History",
        type: "text",
        binding: "set_history",
        x: 304,
        y: 168,
        width: 280,
        height: 32,
        fontFamily: "mono",
        fontSize: 19,
        fontWeight: 700,
        color: "#CBD5E1",
        bgColor: "#0B1120D8",
        borderRadius: 6,
        textAlign: "center",
        hideWhenEmpty: true,
      }),
    ];
  }

  if (sportSlug === "basketball") {
    return [
      mk(1, {
        name: "Basketball Arena Plate",
        type: "shape",
        x: 380,
        y: 942,
        width: 1160,
        height: 98,
        bgColor: "#0B1120F2",
        colorBinding: "custom",
        borderColor: "#F97316",
        borderWidth: 2,
        borderRadius: 12,
      }),
      mk(2, {
        name: "Home Color Bar",
        type: "shape",
        x: 380,
        y: 942,
        width: 12,
        height: 98,
        colorBinding: "home_primary",
      }),
      mk(3, {
        name: "Away Color Bar",
        type: "shape",
        x: 1528,
        y: 942,
        width: 12,
        height: 98,
        colorBinding: "away_primary",
      }),
      mk(4, {
        name: "Home Logo",
        type: "logo",
        binding: "home_logo",
        x: 404,
        y: 963,
        width: 56,
        height: 56,
      }),
      mk(5, {
        name: "Home Short",
        type: "text",
        binding: "home_short",
        x: 468,
        y: 950,
        width: 130,
        height: 44,
        fontFamily: "barlow",
        fontSize: 38,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "left",
        uppercase: true,
      }),
      mk(6, {
        name: "Home Foul Pips (Widget)",
        type: "widget",
        binding: "bball_foul_pips_home",
        x: 468,
        y: 998,
        width: 140,
        height: 22,
      }),
      mk(7, {
        name: "Home Timeouts (Widget)",
        type: "widget",
        binding: "bball_timeout_pips_home",
        x: 468,
        y: 1020,
        width: 140,
        height: 14,
      }),
      mk(8, {
        name: "Home Score",
        type: "text",
        binding: "home_score",
        x: 616,
        y: 956,
        width: 124,
        height: 68,
        fontFamily: "barlow",
        fontSize: 54,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 10,
        textAlign: "center",
      }),
      mk(9, {
        name: "Quarter",
        type: "text",
        binding: "bball_quarter",
        x: 760,
        y: 948,
        width: 120,
        height: 30,
        fontFamily: "barlow",
        fontSize: 24,
        fontWeight: 900,
        color: "#F97316",
        textAlign: "center",
      }),
      mk(10, {
        name: "Possession Arrow (Widget)",
        type: "widget",
        binding: "bball_possession_arrow",
        x: 882,
        y: 948,
        width: 90,
        height: 30,
      }),
      mk(11, {
        name: "Countdown Clock",
        type: "text",
        binding: "bball_clock",
        x: 756,
        y: 980,
        width: 210,
        height: 50,
        fontFamily: "mono",
        fontSize: 40,
        fontWeight: 900,
        color: "#FACC15",
        textAlign: "center",
      }),
      mk(12, {
        name: "Shot Clock (24s)",
        type: "text",
        binding: "shot_clock",
        x: 978,
        y: 956,
        width: 98,
        height: 68,
        fontFamily: "mono",
        fontSize: 44,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#B91C1C",
        borderRadius: 10,
        textAlign: "center",
      }),
      mk(13, {
        name: "Away Score",
        type: "text",
        binding: "away_score",
        x: 1180,
        y: 956,
        width: 124,
        height: 68,
        fontFamily: "barlow",
        fontSize: 54,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 10,
        textAlign: "center",
      }),
      mk(14, {
        name: "Away Short",
        type: "text",
        binding: "away_short",
        x: 1316,
        y: 950,
        width: 130,
        height: 44,
        fontFamily: "barlow",
        fontSize: 38,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "right",
        uppercase: true,
      }),
      mk(15, {
        name: "Away Foul Pips (Widget)",
        type: "widget",
        binding: "bball_foul_pips_away",
        x: 1308,
        y: 998,
        width: 140,
        height: 22,
      }),
      mk(16, {
        name: "Away Timeouts (Widget)",
        type: "widget",
        binding: "bball_timeout_pips_away",
        x: 1308,
        y: 1020,
        width: 140,
        height: 14,
      }),
      mk(17, {
        name: "Away Logo",
        type: "logo",
        binding: "away_logo",
        x: 1460,
        y: 963,
        width: 56,
        height: 56,
      }),
    ];
  }

  return createStarterBlueprint("scorebug");
}

export function createSportStarterBlueprint(
  sceneId: CustomSceneId,
  sportSlug: string
): CustomLayer[] {
  if (!sportSlug || sportSlug === "soccer") {
    return createStarterBlueprint(sceneId);
  }

  if (sceneId === "scorebug") {
    return createSportScorebugBlueprint(sportSlug);
  }

  const mk = (
    idx: number,
    partial: Omit<
      CustomLayer,
      "id" | "zIndex" | "opacity" | "rotation" | "visible" | "locked"
    >
  ): CustomLayer => ({
    id: makeLayerId(`${sportSlug}-${sceneId}-${idx}`),
    zIndex: idx,
    opacity: 1,
    rotation: 0,
    visible: true,
    locked: false,
    ...partial,
  });

  // Match Slates (Kickoff / Innings Break / Set Break / Halftime / Full-Time)
  if (sceneId === "kickoff" || sceneId === "halftime" || sceneId === "fulltime") {
    const titleText =
      sportSlug === "cricket"
        ? sceneId === "kickoff"
          ? "MATCH START · LIVE CRICKET"
          : sceneId === "halftime"
            ? "INNINGS BREAK"
            : "MATCH RESULT"
        : sportSlug === "basketball"
          ? sceneId === "kickoff"
            ? "TIP-OFF LIVE"
            : sceneId === "halftime"
              ? "HALF-TIME"
              : "FINAL SCORE"
          : sceneId === "kickoff"
            ? "COURT MATCHUP"
            : sceneId === "halftime"
              ? "SET BREAK"
              : "FINAL MATCH RESULT";

    const accent =
      sportSlug === "basketball"
        ? "#F97316"
        : sportSlug === "cricket"
          ? "#10B981"
          : "#38BDF8";

    if (sportSlug === "cricket") {
      return [
        mk(1, {
          name: "Cricket Slate Backdrop",
          type: "shape",
          x: 340,
          y: 310,
          width: 1240,
          height: 410,
          bgColor: "#0B1120F2",
          colorBinding: "custom",
          borderColor: accent,
          borderWidth: 3,
          borderRadius: 20,
        }),
        mk(2, {
          name: "Slate Header Badge",
          type: "text",
          binding: "static",
          staticText: titleText,
          x: 680,
          y: 336,
          width: 560,
          height: 44,
          fontFamily: "barlow",
          fontSize: 28,
          fontWeight: 900,
          color: "#090D16",
          bgColor: accent,
          borderRadius: 10,
          textAlign: "center",
          uppercase: true,
        }),
        mk(3, {
          name: "Match Title",
          type: "text",
          binding: "match_title",
          x: 420,
          y: 394,
          width: 1080,
          height: 34,
          fontFamily: "inter",
          fontSize: 22,
          fontWeight: 700,
          color: "#CBD5E1",
          textAlign: "center",
        }),
        mk(4, {
          name: "Home Logo",
          type: "logo",
          binding: "home_logo",
          x: 420,
          y: 468,
          width: 110,
          height: 110,
        }),
        mk(5, {
          name: "Away Logo",
          type: "logo",
          binding: "away_logo",
          x: 1390,
          y: 468,
          width: 110,
          height: 110,
        }),
        mk(6, {
          name: "Runs / Wickets Big",
          type: "text",
          binding: "cricket_score_wickets",
          x: 640,
          y: 454,
          width: 640,
          height: 104,
          fontFamily: "barlow",
          fontSize: 92,
          fontWeight: 900,
          color: "#FFFFFF",
          textAlign: "center",
          textShadow: true,
        }),
        mk(7, {
          name: "Overs & CRR",
          type: "text",
          binding: "cricket_overs",
          x: 640,
          y: 562,
          width: 640,
          height: 44,
          fontFamily: "mono",
          fontSize: 32,
          fontWeight: 800,
          color: "#FACC15",
          textAlign: "center",
        }),
        mk(8, {
          name: "Target / Chase Summary",
          type: "text",
          binding: "cricket_target",
          x: 420,
          y: 632,
          width: 1080,
          height: 44,
          fontFamily: "barlow",
          fontSize: 28,
          fontWeight: 800,
          color: "#38BDF8",
          textAlign: "center",
        }),
      ];
    }

    const isSetSport =
      sportSlug === "padel" ||
      sportSlug === "badminton" ||
      sportSlug === "volleyball";

    return [
      mk(1, {
        name: "Slate Card Plate",
        type: "shape",
        x: 360,
        y: 320,
        width: 1200,
        height: 390,
        bgColor: "#0B1120F2",
        colorBinding: "custom",
        borderColor: accent,
        borderWidth: 3,
        borderRadius: 20,
      }),
      mk(2, {
        name: "Slate Badge",
        type: "text",
        binding: "static",
        staticText: titleText,
        x: 710,
        y: 344,
        width: 500,
        height: 44,
        fontFamily: "barlow",
        fontSize: 28,
        fontWeight: 900,
        color: "#090D16",
        bgColor: accent,
        borderRadius: 10,
        textAlign: "center",
        uppercase: true,
      }),
      mk(3, {
        name: "Team A Name",
        type: "text",
        binding: "home_name",
        x: 410,
        y: 446,
        width: 340,
        height: 54,
        fontFamily: "barlow",
        fontSize: 38,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "center",
        uppercase: true,
      }),
      mk(4, {
        name: "Team B Name",
        type: "text",
        binding: "away_name",
        x: 1170,
        y: 446,
        width: 340,
        height: 54,
        fontFamily: "barlow",
        fontSize: 38,
        fontWeight: 900,
        color: "#FFFFFF",
        textAlign: "center",
        uppercase: true,
      }),
      mk(5, {
        name: isSetSport ? "Sets A" : "Score A",
        type: "text",
        binding: isSetSport ? "sets_home" : "home_score",
        x: 770,
        y: 428,
        width: 150,
        height: 110,
        fontFamily: "barlow",
        fontSize: 88,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 14,
        textAlign: "center",
      }),
      mk(6, {
        name: isSetSport ? "Sets B" : "Score B",
        type: "text",
        binding: isSetSport ? "sets_away" : "away_score",
        x: 1000,
        y: 428,
        width: 150,
        height: 110,
        fontFamily: "barlow",
        fontSize: 88,
        fontWeight: 900,
        color: "#FFFFFF",
        bgColor: "#1E293B",
        borderRadius: 14,
        textAlign: "center",
      }),
      mk(7, {
        name: isSetSport ? "Set History" : "Quarter & Clock",
        type: "text",
        binding: isSetSport ? "set_history" : "bball_quarter",
        x: 560,
        y: 576,
        width: 800,
        height: 48,
        fontFamily: "mono",
        fontSize: 30,
        fontWeight: 800,
        color: "#FACC15",
        textAlign: "center",
      }),
    ];
  }

  // Event / Celebration Lower-Third & Sponsor scenes work great with the shared starter blueprint
  return createStarterBlueprint(sceneId);
}
