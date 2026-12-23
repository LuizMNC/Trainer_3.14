"use client";

import React from "react";
import styles from "./PokerTable.module.css";
import {
  formatActionLabelPtBr,
  getActionVisualStyle,
  POSITIONS_8MAX,
  type PlayingCard as Card,
  type LegacyRangeSpot,
} from "@/lib/poker";
import {
  buildFeltGradient,
  DEFAULT_TABLE_APPEARANCE,
  getOpponentScientistName,
  type CardStyleId,
  type ChipStyleId,
  type TableAppearanceConfig,
} from "@/lib/poker/tableAppearance";

interface PokerTableProps {
  spot: LegacyRangeSpot;
  cards: [Card, Card];
  rngValue: number;
  useRng: boolean;
  board?: string[];
  potBbOverride?: number | null;
  anteLabel?: string;
  formatLabel?: string;
  animationKey?: number;
  heroAction?: string | null;
  appearance?: TableAppearanceConfig;
}

const SEAT_COORDS: { top: string; left: string }[] = [
  { top: "83%", left: "50%" }, // 0: Herói (Base central)
  { top: "71%", left: "16%" }, // 1: Esquerda inferior
  { top: "45%", left: "11%" }, // 2: Esquerda média
  { top: "18%", left: "23%" }, // 3: Topo esquerdo
  { top: "12%", left: "50%" }, // 4: Topo central
  { top: "18%", left: "77%" }, // 5: Topo direito
  { top: "45%", left: "89%" }, // 6: Direita média
  { top: "71%", left: "84%" }, // 7: Direita inferior
];

const SUIT_SYMBOL: Record<string, string> = {
  s: "♠",
  h: "♥",
  d: "♦",
  c: "♣",
};

function getCardPalette(styleId: CardStyleId, suit: string): {
  container: string;
  suitColor: string;
  accentRing: string;
} {
  if (styleId === "classic-two") {
    const isRed = suit === "h" || suit === "d";
    return {
      container: "bg-[#FAF8F2] border-[#D7D2C5]",
      suitColor: isRed ? "text-[#C8232C]" : "text-[#17191E]",
      accentRing: "shadow-[0_6px_16px_rgba(0,0,0,0.45)]",
    };
  }
  if (styleId === "dark-gold") {
    const suitColors: Record<string, string> = {
      s: "text-[#E2E8F0]",
      h: "text-[#FB7185]",
      d: "text-[#60A5FA]",
      c: "text-[#34D399]",
    };
    return {
      container: "bg-[#111317] border-[#C9A449]",
      suitColor: suitColors[suit] ?? "text-[#E2E8F0]",
      accentRing: "shadow-[0_6px_18px_rgba(201,164,73,0.22)]",
    };
  }
  if (styleId === "high-contrast") {
    const suitColors: Record<string, string> = {
      s: "text-[#111317]",
      h: "text-[#DC2626]",
      d: "text-[#1D4ED8]",
      c: "text-[#15803D]",
    };
    return {
      container: "bg-white border-[#1E293B]",
      suitColor: suitColors[suit] ?? "text-[#111317]",
      accentRing: "shadow-[0_6px_18px_rgba(0,0,0,0.6)]",
    };
  }
  // Padrão: four-color
  const bgBySuit: Record<string, string> = {
    s: "bg-[#2B3036] border-[#4B535D] text-white",
    h: "bg-[#B82E2E] border-[#E05252] text-white",
    d: "bg-[#2358A6] border-[#4B83D8] text-white",
    c: "bg-[#1F8244] border-[#3EB369] text-white",
  };
  return {
    container: bgBySuit[suit] ?? "bg-[#2B3036] border-[#4B535D] text-white",
    suitColor: "text-white",
    accentRing: "shadow-[0_6px_16px_rgba(0,0,0,0.55)]",
  };
}

function StyledCard({
  rank,
  suit,
  size = "md",
  index = 0,
  cardStyle = "four-color",
}: {
  rank: string;
  suit: string;
  size?: "sm" | "md" | "lg";
  index?: number;
  cardStyle?: CardStyleId;
}) {
  // A mão usa símbolos (♥), enquanto o board usa os códigos do solver (h).
  const code = Object.keys(SUIT_SYMBOL).find((key) => SUIT_SYMBOL[key] === suit) ?? suit;
  const palette = getCardPalette(cardStyle, code);
  return (
    <div
      style={{ "--card-index": index } as React.CSSProperties}
      data-size={size}
      className={`poker-dealt-card ${styles.card} ${palette.container} ${palette.suitColor} ${palette.accentRing}`}
    >
      <span>{rank}</span>
      <span>{SUIT_SYMBOL[code] ?? suit}</span>
    </div>
  );
}

function PokerChipStack({
  chipStyle,
  count = 3,
  compact = false,
}: {
  chipStyle: ChipStyleId;
  count?: number;
  compact?: boolean;
}) {
  const paletteByStyle: Record<
    ChipStyleId,
    { fill: string[]; border: string; inner: string; ring: string }
  > = {
    "casino-clay": {
      fill: ["#DC2626", "#2563EB", "#111827"],
      border: "#F8FAFC",
      inner: "#05070B",
      ring: "border-dashed",
    },
    "neon-pro": {
      fill: ["#05070B", "#0F172A", "#1E1B4B"],
      border: "#3B82F6",
      inner: "#EF4444",
      ring: "border-solid",
    },
    "classic-gold": {
      fill: ["#C9A449", "#FAF3DC", "#9A7421"],
      border: "#FFFBEB",
      inner: "#29200C",
      ring: "border-dotted",
    },
  };

  const theme = paletteByStyle[chipStyle];
  const sizeCls = compact ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <span
      className="inline-flex items-center -space-x-1.5 shrink-0"
      data-chip-style={chipStyle}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <span
          key={idx}
          style={{
            backgroundColor: theme.fill[idx % theme.fill.length],
            borderColor: theme.border,
            boxShadow:
              chipStyle === "neon-pro"
                ? "0 0 6px rgba(34,211,238,0.65)"
                : "0 1px 3px rgba(0,0,0,0.7)",
          }}
          className={`${sizeCls} rounded-full border-[2px] ${theme.ring} flex items-center justify-center`}
        >
          <span
            style={{ backgroundColor: theme.inner }}
            className="w-1.5 h-1.5 rounded-full opacity-80"
          />
        </span>
      ))}
    </span>
  );
}

function buildTableContext(spot: LegacyRangeSpot, potBbOverride?: number | null) {
  const heroIdx = POSITIONS_8MAX.indexOf(
    spot.heroPosition as (typeof POSITIONS_8MAX)[number],
  );
  const safeHeroIdx = heroIdx === -1 ? 5 : heroIdx;

  let villainPos = spot.villainPosition?.trim().toUpperCase() ?? "";
  const spotTypeStr = String(spot.spotType);
  if (!villainPos) {
    if (spotTypeStr === "vs_rfi") {
      const m = spot.id.match(/vs_([a-z0-9+]+)_rfi/i);
      if (m) villainPos = m[1].toUpperCase();
    } else if (spotTypeStr === "vs_limp") {
      villainPos = "SB";
    } else if (spotTypeStr === "vs_shove") {
      villainPos = spot.heroPosition === "BB" ? "SB" : "BTN";
    } else if (
      spotTypeStr === "flop_cbet_ip" ||
      spotTypeStr === "turn_cbet_ip" ||
      spotTypeStr === "bb_vs_cbet"
    ) {
      villainPos = spot.heroPosition === "BTN" ? "BB" : "BTN";
    }
  }

  const villainIdx = villainPos
    ? POSITIONS_8MAX.indexOf(villainPos as (typeof POSITIONS_8MAX)[number])
    : -1;

  let potBb = 2.5;
  if (typeof potBbOverride === "number") {
    potBb = potBbOverride;
  } else if (spot.spotType === "vs_rfi") {
    potBb = 4.6;
  } else if (spot.spotType === "vs_limp") {
    potBb = 3.0;
  } else if (spot.spotType === "vs_shove") {
    potBb = spot.stackBb + 1.5;
  }

  return { safeHeroIdx, villainPos, villainIdx, potBb };
}

type SeatVisualState = {
  kind: "hero" | "villain" | "awaiting" | "folded";
  statusText: string;
  showChips: boolean;
  action?: string;
};

function resolveSeatVisualState(
  idx: number,
  safeHeroIdx: number,
  villainIdx: number,
  spot: LegacyRangeSpot,
  heroAction?: string | null,
): SeatVisualState {
  if (idx === safeHeroIdx) {
    if (heroAction) {
      const formatted = formatActionLabelPtBr(heroAction);
      return {
        kind: heroAction.toLowerCase() === "fold" ? "folded" : "hero",
        statusText: `${spot.stackBb}bb · ${formatted}`,
        showChips: heroAction.toLowerCase() !== "fold",
        action: heroAction,
      };
    }
    return {
      kind: "hero",
      statusText: `${spot.stackBb}bb`,
      showChips: true,
    };
  }

  if (idx === villainIdx) {
    const label =
      spot.spotType === "vs_limp"
        ? "Limp"
        : spot.spotType === "vs_rfi"
          ? "Open"
          : spot.spotType === "vs_shove"
            ? "All-in"
            : "Vilão";
    return {
      kind: "villain",
      statusText: `${spot.stackBb}bb · ${label}`,
      showChips: true,
      action: label === "Vilão" ? undefined : label,
    };
  }

  const spotTypeStr = String(spot.spotType);
  const isPreflop =
    spotTypeStr === "rfi" ||
    spotTypeStr === "vs_rfi" ||
    spotTypeStr === "vs_limp" ||
    spotTypeStr === "push_fold" ||
    spotTypeStr === "vs_shove";

  if (isPreflop && idx > safeHeroIdx) {
    return {
      kind: "awaiting",
      statusText: `${spot.stackBb}bb · Aguarda`,
      showChips: true,
    };
  }

  return {
    kind: "folded",
    statusText: "Fold",
    showChips: false,
    action: "Fold",
  };
}

function buildActionBreadcrumbs(
  spot: LegacyRangeSpot,
  villainPos: string,
  board: string[],
  potBb: number,
  heroAction?: string | null,
) {
  const steps: { pos: string; action: string; active?: boolean; isStreet?: boolean }[] = [];
  if (spot.spotType === "rfi" || spot.spotType === "push_fold") {
    steps.push({ pos: "MESA", action: "Fold até Herói" });
  } else if (spot.spotType === "vs_rfi") {
    steps.push({ pos: villainPos || "VILÃO", action: "Open Raise" });
  } else if (spot.spotType === "vs_limp") {
    steps.push({ pos: "SB", action: "Limp 1,0 BB" });
  } else if (spot.spotType === "vs_shove") {
    steps.push({ pos: villainPos || "SB", action: `All-in ${spot.stackBb} BB` });
  } else {
    steps.push({ pos: "BTN", action: "Open Raise" });
    steps.push({ pos: "BB", action: "Call" });
    if (board.length >= 3) {
      steps.push({
        pos: board.length === 3 ? "FLOP" : board.length === 4 ? "TURN" : "RIVER",
        action: `${potBb.toFixed(1)} BB · ${board.join(" ")}`,
        isStreet: true,
      });
    }
    if (spot.heroPosition === "BTN") {
      steps.push({ pos: "BB", action: "Check" });
    } else {
      steps.push({ pos: "BTN", action: "Bet 33% Pote" });
    }
  }
  steps.push({
    pos: spot.heroPosition,
    action: heroAction ? formatActionLabelPtBr(heroAction) : "Sua vez",
    active: true,
  });
  return steps;
}

function actionBadgeStyle(action: string): React.CSSProperties | undefined {
  const visual = getActionVisualStyle(action);
  return visual.role === "neutral" ? undefined : {
    backgroundColor: visual.bg,
    color: visual.text,
    borderColor: visual.border,
  };
}

export function PokerTable({
  spot,
  cards,
  rngValue,
  useRng,
  board = [],
  potBbOverride,
  anteLabel = "Ante 0.125bb",
  formatLabel = "MTT 8-Max",
  animationKey = 0,
  heroAction = null,
  appearance = DEFAULT_TABLE_APPEARANCE,
}: PokerTableProps) {
  const { safeHeroIdx, villainPos, villainIdx, potBb } = buildTableContext(
    spot,
    potBbOverride,
  );
  const parsedBoard = board.map((b) => {
    try {
      return { rank: b.slice(0, -1), suit: b.slice(-1).toLowerCase() };
    } catch {
      return { rank: "?", suit: "s" };
    }
  });
  const breadcrumbs = buildActionBreadcrumbs(
    spot,
    villainPos,
    board,
    potBb,
    heroAction,
  );

  const feltStyle: React.CSSProperties & Record<"--felt" | "--rail", string> = {
    "--felt": buildFeltGradient(appearance.feltColor),
    "--rail": appearance.railColor,
  };

  return (
    <div className={styles.table}>
      {/* Faixa Superior de Sequência da Mão */}
      <div
        className={styles.sequence}
        aria-label="Sequência de ações da mão"
      >
        {breadcrumbs.map((step, i) => (
          <div
            key={`${step.pos}-${i}`}
            style={step.isStreet ? undefined : actionBadgeStyle(step.action)}
            className={styles.step}
            aria-current={step.active ? "step" : undefined}
            data-street={step.isStreet}
          >
            <span>{step.pos}</span>
            <strong>{step.action}</strong>
          </div>
        ))}

        <div className={styles.context}>
          {useRng && (
            <span
              title="Randomizador de estratégias mistas [1..100]"
              className={styles.rng}
            >
              RNG: {rngValue}
            </span>
          )}
          <span>
            {formatLabel} · {anteLabel}
          </span>
        </div>
      </div>

      {/* Palco Principal da Mesa (cor do feltro e aro customizáveis) */}
      <div
        key={animationKey}
        className={`${styles.stage} poker-table-stage relative w-full aspect-[4/3] sm:aspect-[16/10] lg:aspect-[16/9] min-h-[295px] sm:min-h-[370px] lg:min-h-[420px] max-h-[510px] rounded-2xl bg-[#05070B] border border-[#26334A] shadow-2xl overflow-hidden flex items-center justify-center`}
      >
        {/* Oval do Feltro com Cor Personalizável */}
        <div
          style={feltStyle}
          data-felt-color={appearance.feltColor}
          data-preset={appearance.presetId}
          className={`poker-table-felt ${styles.felt}`}
        />
        <div className={styles.center}>
          <div className={styles.matchup}>
            <span aria-hidden="true">TreinerLM</span>
            {villainPos ? `${spot.heroPosition} vs ${villainPos}` : spot.heroPosition} · {spot.stackBb} BB
          </div>
          <div className={styles.pot}>
            <PokerChipStack chipStyle={appearance.chipStyle} count={3} />
            <span>Pote</span>
            <strong>{potBb.toFixed(1)} BB</strong>
          </div>
          {parsedBoard.length > 0 && (
            <div className={styles.board}>
              {parsedBoard.map((c, idx) => (
                <StyledCard
                  key={`${c.rank}${c.suit}-${idx}`}
                  rank={c.rank}
                  suit={c.suit}
                  size="md"
                  index={idx + 2}
                  cardStyle={appearance.cardStyle}
                />
              ))}
            </div>
          )}
        </div>

        {/* 8 Assentos ao Redor da Mesa (Oponentes com nomes de cientistas famosos) */}
        {POSITIONS_8MAX.map((pos, idx) => {
          const offset = (idx - safeHeroIdx + 8) % 8;
          const coord = SEAT_COORDS[offset];
          const isHero = idx === safeHeroIdx;
          const seatState = resolveSeatVisualState(
            idx,
            safeHeroIdx,
            villainIdx,
            spot,
            heroAction,
          );
          const isBtn = pos === "BTN";
          const scientistName = getOpponentScientistName(pos, idx);

          return (
            <div
              key={pos}
              style={{ top: coord.top, left: coord.left }}
              data-offset={offset}
              className={`poker-seat ${styles.seat} ${isHero ? `poker-seat-hero ${styles.hero}` : ""}`}
            >
              <div
                data-awaiting={isHero && !heroAction}
                data-seat-state={seatState.kind}
                className={`poker-seat-label ${styles.label}`}
              >
                {isBtn && <span className={styles.dealer} title="Botão (Dealer)">D</span>}
                <div className={styles.identity}>
                  <span>{isHero ? "Você" : scientistName}</span>
                  <strong>{pos}</strong>
                </div>
                <div className={styles.status}>
                  {seatState.showChips && (
                    <PokerChipStack chipStyle={appearance.chipStyle} count={2} compact />
                  )}
                  <span style={seatState.action ? actionBadgeStyle(seatState.action) : undefined}>
                    {seatState.statusText}
                  </span>
                </div>
              </div>

              {/* Cartas do Herói */}
              {isHero && (
                <div
                  className={`poker-hero-cards ${styles.hand}`}
                  data-folded={heroAction?.toLowerCase() === "fold"}
                >
                  <StyledCard
                    rank={cards[0].rank}
                    suit={cards[0].suit}
                    size="lg"
                    index={0}
                    cardStyle={appearance.cardStyle}
                  />
                  <StyledCard
                    rank={cards[1].rank}
                    suit={cards[1].suit}
                    size="lg"
                    index={1}
                    cardStyle={appearance.cardStyle}
                  />
                </div>
              )}
            </div>
          );
        })}

        {heroAction && (
          <div className={`poker-action-toast ${styles.toast}`} role="status" style={actionBadgeStyle(heroAction)}>
            Sua ação: <strong>{formatActionLabelPtBr(heroAction)}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
