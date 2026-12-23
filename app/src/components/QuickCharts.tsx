"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  cellToHand,
  classifyCellDistributionIntegrity,
  formatActionFrequencyPtBr,
  formatActionLabelPtBr,
  getActionDistributionVisual,
  getActionVisualStyle,
  POSITIONS_8MAX,
  type RangeSpot,
} from "@/lib/poker";
import styles from "./QuickCharts.module.css";

const STORAGE_KEY = "treinerlm_charts_v1";
const hands = Array.from({ length: 169 }, (_, i) => cellToHand(Math.floor(i / 13), i % 13));

function scenario(spot: RangeSpot) {
  if (spot.spotType === "rfi") return "Abertura (RFI)";
  if (spot.spotType === "vs_limp") return `Contra limp do ${spot.villainPosition}`;
  if (spot.spotType === "vs_rfi") return `Contra abertura do ${spot.villainPosition}`;
  return spot.name;
}

function chartCells(spot: RangeSpot) {
  const actions = spot.actions.map((a) => a.name);
  return hands.map((hand) => {
    const dist = spot.matrix[hand];
    const integrity = classifyCellDistributionIntegrity(dist, actions, hand);
    const visual = getActionDistributionVisual(dist ?? {}, actions);
    const invalid = integrity.status === "INVALID";
    const incomplete = invalid || integrity.status.startsWith("INCOMPLETE");
    const label = invalid ? "Sem dados válidos" : Object.entries(dist)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => `${formatActionLabelPtBr(name)} ${formatActionFrequencyPtBr(value)}`)
      .join(", ");
    return { hand, dist, visual, invalid, incomplete, label };
  });
}

interface QuickChartsProps {
  spots: RangeSpot[];
  onTrain: (id: string) => void;
}

export function QuickCharts({ spots, onTrain }: QuickChartsProps) {
  const [spotId, setSpotId] = useState("");
  const [handIndex, setHandIndex] = useState(hands.indexOf("AJs"));
  const [loaded, setLoaded] = useState(false);
  const spot = spots.find((s) => s.id === spotId)
    ?? spots.find((s) => s.stackBb === 30 && s.heroPosition === "BTN" && s.spotType === "rfi")
    ?? spots[0];

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
        if (typeof saved?.id === "string") setSpotId(saved.id);
        if (hands.includes(saved?.hand)) setHandIndex(hands.indexOf(saved.hand));
      } catch {
        // A consulta também funciona com o armazenamento bloqueado.
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded || !spot) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ id: spot.id, hand: hands[handIndex] }));
    } catch {
      // A seleção permanece em memória.
    }
  }, [loaded, spot, handIndex]);

  const cells = useMemo(() => spot ? chartCells(spot) : [], [spot]);
  if (!spot) return <p role="status">Não há tabelas MTT disponíveis.</p>;

  const stacks = Array.from(new Set(spots.map((s) => s.stackBb))).sort((a, b) => a - b);
  const positions = spots.filter((s) => s.stackBb === spot.stackBb);
  const options = positions.filter((s) => s.heroPosition === spot.heroPosition);
  const active = cells[handIndex];
  const choose = (stack: number, position: string) => {
    const available = spots.filter((s) => s.stackBb === stack && s.heroPosition === position);
    const same = available.find((s) =>
      s.spotType === spot.spotType && s.villainPosition === spot.villainPosition);
    const next = same ?? available.find((s) => s.spotType === "rfi") ?? available[0];
    if (next) setSpotId(next.id);
  };

  function moveFocus(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const col = index % 13;
    const directions: Record<string, number> = {
      ArrowLeft: col ? index - 1 : index,
      ArrowRight: col < 12 ? index + 1 : index,
      ArrowUp: index >= 13 ? index - 13 : index,
      ArrowDown: index < 156 ? index + 13 : index,
      Home: index - col,
      End: index - col + 12,
    };
    const next = directions[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const button = event.currentTarget.parentElement?.children[next];
    if (button instanceof HTMLButtonElement) button.focus();
  }

  return (
    <section className={styles.charts} aria-label="Tabelas de pré-flop">
      <div className={styles.tools}>
        <header>
          <h1 className="sr-only">Tabelas</h1>
          <p>Pré-flop · MTT 8-max · Ante 0,125 BB</p>
        </header>
        <div role="group" aria-label="Stack em big blinds" className={styles.group}>
          <span>Stack · BB</span>
          <div className={styles.stacks}>
            {stacks.map((stack) => (
              <button key={stack} type="button" aria-pressed={stack === spot.stackBb}
                aria-label={`${stack} BB`} onClick={() => choose(stack, spot.heroPosition)}>
                {stack}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Sua posição" className={styles.group}>
          <span>Posição</span>
          <div className={styles.positions}>
            {POSITIONS_8MAX.map((pos) => (
              <button key={pos} type="button" aria-pressed={pos === spot.heroPosition}
                disabled={!positions.some((s) => s.heroPosition === pos)}
                onClick={() => choose(spot.stackBb, pos)}>{pos}</button>
            ))}
          </div>
        </div>
        <label className={styles.group}>
          <span>Cenário</span>
          <select aria-label="Cenário" value={spot.id} onChange={(e) => setSpotId(e.target.value)}>
            {options.map((s) => <option key={s.id} value={s.id}>{scenario(s)}</option>)}
          </select>
        </label>
      </div>

      <div className={styles.gridArea}>
        <div className={styles.grid} role="group" aria-label="Matriz de mãos. Use as setas para navegar.">
          {cells.map(({ hand, visual, incomplete, invalid, label }, i) => (
            <button key={hand} type="button" tabIndex={handIndex === i ? 0 : -1}
              aria-label={`${hand}, ${label}${incomplete ? ", dados incompletos" : ""}`}
              aria-pressed={handIndex === i}
              style={{ background: invalid ? "#333" : visual.background, color: visual.text }}
              onFocus={() => setHandIndex(i)} onClick={() => setHandIndex(i)}
              onKeyDown={(event) => moveFocus(event, i)}>
              <span style={{ background: visual.labelBackground }}>{hand}</span>
              {incomplete && <sup aria-hidden="true">*</sup>}
            </button>
          ))}
        </div>
        <p className={styles.note}>
          s = mesmo naipe · o = naipes diferentes
          {cells.some((cell) => cell.incomplete) && <span> · * Dados incompletos</span>}
        </p>
      </div>

      <div className={styles.details}>
        <div role="group" aria-label="Frequências da mão" aria-live="polite" aria-atomic="true">
          <div className={styles.hand}>
            <strong>{active.hand}</strong>
            <span>{spot.heroPosition} · {spot.stackBb} BB</span>
          </div>
          {active.invalid ? <p>Sem dados válidos para esta mão.</p> : (
            <dl>
              {spot.actions.map(({ name }) => (
                <div className={styles.action} key={name}>
                  <dt><i aria-hidden="true" style={{ background: getActionVisualStyle(name).bg }} />
                    {formatActionLabelPtBr(name)}</dt>
                    <dd>{active.incomplete && active.dist[name] == null ? "—" : formatActionFrequencyPtBr(active.dist[name] ?? 0)}</dd>
                </div>
              ))}
            </dl>
          )}
          {!active.invalid && active.visual.incomplete && (
            <p className={styles.note}>
              {active.incomplete ? "Dados incompletos" : "Arredondamento da fonte"} · Soma {formatActionFrequencyPtBr(active.visual.total)}.
            </p>
          )}
        </div>
        <button className={styles.practice} type="button" onClick={() => onTrain(spot.id)}>
          Treinar cenário <ArrowUpRight size={16} aria-hidden="true" />
        </button>
        <p className={styles.note}>Frequências da tabela original · sem EV</p>
      </div>
    </section>
  );
}
