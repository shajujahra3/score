import type { CustomScenesMap } from "./custom-layers";

export type ThemePresetType =
  | "FIFA_MODERN"
  | "CHAMPIONS_DARK"
  | "CLEAN_MINIMAL"
  | "BROADCAST_BOLD";

export type SponsorPlacementType =
  | "SCOREBUG_CORNER"
  | "LOWER_THIRD"
  | "LINEUP_FOOTER"
  | "ROTATING_STRIP";

export type MatchStatusType = "SCHEDULED" | "LIVE" | "PAUSED" | "FINISHED";

export type MatchPhaseType =
  | "PRE_MATCH"
  | "FIRST_HALF"
  | "HALF_TIME"
  | "SECOND_HALF"
  | "EXTRA_TIME_1"
  | "EXTRA_TIME_BREAK"
  | "EXTRA_TIME_2"
  | "PENALTIES"
  | "FULL_TIME";

export type MatchEventTypeValue =
  | "GOAL"
  | "OWN_GOAL"
  | "PENALTY_GOAL"
  | "PENALTY_MISS"
  | "YELLOW_CARD"
  | "SECOND_YELLOW_RED"
  | "RED_CARD"
  | "SUBSTITUTION"
  | "PERIOD_START"
  | "PERIOD_END"
  | "SCORE_OVERRIDE"
  | "SPORT_ACTION";

export type PenaltyKickResultType = "SCORED" | "MISSED" | "SAVED";

export type ScorebugPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-center";

export type OverlayCornerPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export type AnimationStyle = "broadcast" | "snappy" | "cinematic" | "minimal";

export type BackgroundMode =
  | "transparent"
  | "green"
  | "black"
  | "solid"
  | "gradient";

export interface LowerThirdColors {
  bgColor: string;
  bgSecondaryColor: string;
  textColor: string;
  subtitleColor: string;
  badgeBgColor: string;
  badgeTextColor: string;
  borderColor: string;
}

export interface LogoOverlayConfig {
  enabled: boolean;
  url: string | null;
  position: OverlayCornerPosition;
  width: number;
  opacity: number;
  offsetX: number;
  offsetY: number;
}

export interface TournamentLogoConfig extends LogoOverlayConfig {
  showInSlates: boolean;
  showInlineScorebug: boolean;
}

export interface BackgroundImageConfig {
  enabled: boolean;
  url: string | null;
  opacity: number;
  fit: "cover" | "contain" | "fill";
}

export interface TemplateLayout {
  scorebugPosition: ScorebugPosition;
  scale: number;
  cornerRadius: number;
  fontFamily: "barlow" | "inter" | "cairo" | "mono";
  animationStyle: AnimationStyle;
  accentColor: string;
  surfaceColor: string;
  textColor: string;
  clockColor: string;
  stoppageColor: string;
  scoreBoxBgColor: string;
  scoreBoxTextColor: string;
  borderColor: string;
  lowerThird: LowerThirdColors;
  backgroundMode: BackgroundMode;
  backgroundColor: string;
  backgroundGradient: string;
  backgroundImage: BackgroundImageConfig;
  channelLogo: LogoOverlayConfig;
  tournamentLogo: TournamentLogoConfig;
  visibility: {
    scorebug: boolean;
    clock: boolean;
    stoppage: boolean;
    teamLogos: boolean;
    redCards: boolean;
    penalties: boolean;
    sponsorBug: boolean;
    sponsorStrip: boolean;
    matchTitle: boolean;
  };
  sponsorSettings: {
    assignedSponsorIds: number[];
    showCornerBug: boolean;
    showRotatingStrip: boolean;
    rotationIntervalSec: number;
  };
  customScenes?: CustomScenesMap;
}

export const DEFAULT_TEMPLATE_LAYOUT: TemplateLayout = {
  scorebugPosition: "top-left",
  scale: 1,
  cornerRadius: 10,
  fontFamily: "barlow",
  animationStyle: "broadcast",
  accentColor: "#38BDF8",
  surfaceColor: "#0B1120",
  textColor: "#F8FAFC",
  clockColor: "#FACC15",
  stoppageColor: "#EF4444",
  scoreBoxBgColor: "#1E293B",
  scoreBoxTextColor: "#FFFFFF",
  borderColor: "#38BDF8",
  lowerThird: {
    bgColor: "#0B1120",
    bgSecondaryColor: "#111D38",
    textColor: "#FFFFFF",
    subtitleColor: "#CBD5E1",
    badgeBgColor: "#38BDF8",
    badgeTextColor: "#090D16",
    borderColor: "#38BDF8",
  },
  backgroundMode: "transparent",
  backgroundColor: "#00FF00",
  backgroundGradient:
    "linear-gradient(135deg, #020617 0%, #0F172A 50%, #1E293B 100%)",
  backgroundImage: {
    enabled: false,
    url: null,
    opacity: 1,
    fit: "cover",
  },
  channelLogo: {
    enabled: false,
    url: null,
    position: "top-right",
    width: 140,
    opacity: 0.92,
    offsetX: 54,
    offsetY: 42,
  },
  tournamentLogo: {
    enabled: false,
    url: null,
    position: "bottom-left",
    width: 120,
    opacity: 0.95,
    offsetX: 54,
    offsetY: 42,
    showInSlates: true,
    showInlineScorebug: false,
  },
  visibility: {
    scorebug: true,
    clock: true,
    stoppage: true,
    teamLogos: true,
    redCards: true,
    penalties: true,
    sponsorBug: false,
    sponsorStrip: false,
    matchTitle: true,
  },
  sponsorSettings: {
    assignedSponsorIds: [],
    showCornerBug: false,
    showRotatingStrip: false,
    rotationIntervalSec: 10,
  },
};

export interface GoalBannerData {
  type: "GOAL";
  id: string;
  eventId?: number;
  teamId: number;
  teamName: string;
  teamShortName: string;
  teamLogoUrl: string | null;
  teamPrimaryColor: string;
  teamSecondaryColor: string;
  scorerName: string;
  jerseyNumber?: number | null;
  assistName?: string | null;
  minuteLabel: string;
  goalVariant: "GOAL" | "OWN_GOAL" | "PENALTY_GOAL";
  homeScore: number;
  awayScore: number;
  triggeredAt: string;
  durationMs: number;
}

export interface CardBannerData {
  type: "CARD";
  id: string;
  eventId?: number;
  teamId: number;
  teamName: string;
  teamShortName: string;
  teamLogoUrl: string | null;
  teamPrimaryColor: string;
  playerName: string;
  jerseyNumber?: number | null;
  cardType: "YELLOW_CARD" | "SECOND_YELLOW_RED" | "RED_CARD";
  minuteLabel: string;
  triggeredAt: string;
  durationMs: number;
}

export interface SubstitutionBannerData {
  type: "SUBSTITUTION";
  id: string;
  eventId?: number;
  teamId: number;
  teamName: string;
  teamShortName: string;
  teamLogoUrl: string | null;
  teamPrimaryColor: string;
  playerInName: string;
  playerInNumber?: number | null;
  playerOutName: string;
  playerOutNumber?: number | null;
  minuteLabel: string;
  triggeredAt: string;
  durationMs: number;
}

export type CustomBannerKind =
  | "STADIUM"
  | "COMMENTATOR"
  | "GUEST"
  | "NEXT_MATCH"
  | "LIVESTREAM"
  | "ANNOUNCEMENT";

export interface CustomBannerData {
  type: "CUSTOM";
  id: string;
  kind?: CustomBannerKind;
  badge?: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
  pinned?: boolean;
  triggeredAt: string;
  durationMs: number;
}

export interface SponsorBannerData {
  type: "SPONSOR_BANNER";
  id: string;
  sponsorId?: number;
  sponsorName: string;
  logoUrl: string;
  badge?: string;
  tagline?: string;
  bannerMode: "CARD" | "FULL_IMAGE";
  accentColor?: string;
  pinned?: boolean;
  triggeredAt: string;
  durationMs: number;
}

export type ActiveBanner =
  | GoalBannerData
  | CardBannerData
  | SubstitutionBannerData
  | CustomBannerData
  | SponsorBannerData;

export type LineupOverlayMode = "NONE" | "HOME" | "AWAY" | "BOTH";

export type StatusSlateMode =
  | "NONE"
  | "KICK_OFF"
  | "HALF_TIME"
  | "EXTRA_TIME"
  | "PENALTIES"
  | "FULL_TIME";

export interface MatchOverlayState {
  activeBanner: ActiveBanner | null;
  lineupMode: LineupOverlayMode;
  statusSlate: StatusSlateMode;
  showPenaltyTracker: boolean;
  showScorebugOverride?: boolean | null;
  showSponsorBugOverride?: boolean | null;
  showSponsorStripOverride?: boolean | null;
  backgroundOverride?: {
    mode: BackgroundMode;
    color?: string;
    gradient?: string;
  } | null;
}

export const DEFAULT_OVERLAY_STATE: MatchOverlayState = {
  activeBanner: null,
  lineupMode: "NONE",
  statusSlate: "NONE",
  showPenaltyTracker: false,
  showScorebugOverride: null,
  showSponsorBugOverride: null,
  showSponsorStripOverride: null,
  backgroundOverride: null,
};

export interface TeamDTO {
  id: number;
  sportId: number;
  name: string;
  shortName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
}

export interface PlayerDTO {
  id: number;
  teamId: number;
  jerseyNumber: number;
  name: string;
  displayName: string | null;
  position: string;
  photoUrl: string | null;
  isActive: boolean;
}

export interface LineupEntryDTO {
  id: number;
  matchId: number;
  teamId: number;
  playerId: number;
  jerseyNumber: number;
  isStarter: boolean;
  isOnPitch: boolean;
  formationX: number | null;
  formationY: number | null;
  yellowCards: number;
  redCard: boolean;
  subbedInMinute: number | null;
  subbedOutMinute: number | null;
  player: PlayerDTO;
}

export interface MatchEventDTO {
  id: number;
  matchId: number;
  teamId: number | null;
  playerId: number | null;
  secondaryPlayerId: number | null;
  eventType: MatchEventTypeValue;
  minute: number;
  stoppageMinute: number;
  period: string;
  notes: string | null;
  isUndone: boolean;
  createdAt: string;
  team?: TeamDTO | null;
  player?: PlayerDTO | null;
  secondaryPlayer?: PlayerDTO | null;
}

export interface PenaltyKickDTO {
  id: number;
  matchId: number;
  teamId: number;
  playerId: number | null;
  roundNumber: number;
  kickOrder: number;
  result: PenaltyKickResultType;
  createdAt: string;
  player?: PlayerDTO | null;
}

export interface SponsorDTO {
  id: number;
  name: string;
  logoUrl: string;
  placement: SponsorPlacementType;
  displayDurationSec: number;
  isActive: boolean;
}

export interface TemplateDTO {
  id: number;
  sportId: number;
  sport?: { id: number; slug: string; name: string };
  name: string;
  themePreset: ThemePresetType;
  layoutJson: TemplateLayout;
  isDefault: boolean;
}

export interface HydratedMatch {
  id: number;
  sportId: number;
  sportSlug: string;
  sportName: string;
  ownerId?: number | null;
  templateId: number | null;
  title: string;
  venue: string | null;
  homeTeamId: number;
  awayTeamId: number;
  homeScore: number;
  awayScore: number;
  homePenalties: number;
  awayPenalties: number;
  status: MatchStatusType;
  phase: MatchPhaseType;
  halfDurationMinutes: number;
  extraTimeDurationMinutes: number;
  clockSeconds: number;
  stoppageMinutes: number;
  clockRunning: boolean;
  clockStartedAt: string | null;
  overlayState: MatchOverlayState;
  sportState?: Record<string, unknown> | null;
  homeTeam: TeamDTO;
  awayTeam: TeamDTO;
  template: TemplateDTO | null;
  lineups: LineupEntryDTO[];
  events: MatchEventDTO[];
  penaltyKicks: PenaltyKickDTO[];
  sponsors: SponsorDTO[];
  homeRedCards: number;
  awayRedCards: number;
  serverTime: string;
}

export function normalizeTemplateLayout(raw: unknown): TemplateLayout {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_TEMPLATE_LAYOUT };
  const obj = raw as Partial<TemplateLayout>;
  return {
    ...DEFAULT_TEMPLATE_LAYOUT,
    ...obj,
    lowerThird: {
      ...DEFAULT_TEMPLATE_LAYOUT.lowerThird,
      ...(obj.lowerThird ?? {}),
    },
    backgroundImage: {
      ...DEFAULT_TEMPLATE_LAYOUT.backgroundImage,
      ...(obj.backgroundImage ?? {}),
    },
    channelLogo: {
      ...DEFAULT_TEMPLATE_LAYOUT.channelLogo,
      ...(obj.channelLogo ?? {}),
    },
    tournamentLogo: {
      ...DEFAULT_TEMPLATE_LAYOUT.tournamentLogo,
      ...(obj.tournamentLogo ?? {}),
    },
    visibility: {
      ...DEFAULT_TEMPLATE_LAYOUT.visibility,
      ...(obj.visibility ?? {}),
    },
    sponsorSettings: {
      ...DEFAULT_TEMPLATE_LAYOUT.sponsorSettings,
      ...(obj.sponsorSettings ?? {}),
    },
    customScenes: obj.customScenes ?? {},
  };
}

export function normalizeOverlayState(raw: unknown): MatchOverlayState {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_OVERLAY_STATE };
  const obj = raw as Partial<MatchOverlayState>;
  return {
    ...DEFAULT_OVERLAY_STATE,
    ...obj,
  };
}
