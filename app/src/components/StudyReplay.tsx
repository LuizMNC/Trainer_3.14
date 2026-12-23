"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import records from "@/data/studyHands/hands.json";
import {
  assessHandReplayability, buildReplayFrameSafe, replayEventLabel,
  safeParseCard, STREET_LABELS,
} from "@/lib/poker/handReplay";
import type { CanonicalHand } from "@/lib/poker/handHistorySchema";

const actions = new Set(["Folding", "CheckingOrCalling", "CompletionBettingOrRaisingTo"]);
const hands = records.map(({ hand, handNumber, sourceUrl }) => {
  const checked = assessHandReplayability(hand);
  if (!checked.ok) return null;
  // O primeiro quadro inclui antes, blinds e distribuição. Agrupe a liquidação no último.
  const { events } = checked.hand;
  const first = events.findIndex(event => actions.has(event.kind));
  if (first < 0) return null;
  const steps = [first];
  events.forEach((event, i) => {
    if (actions.has(event.kind) || event.kind === "BoardDealing" || event.kind === "HoleCardsShowingOrMucking") {
      steps.push(i + 1);
    }
  });
  if (steps.at(-1) !== events.length) steps.push(events.length);
  return { hand: checked.hand, handNumber, sourceUrl, steps };
}).filter(item => item !== null);

function seat(hand: CanonicalHand, i: number) {
  const pos = hand.players[i].position;
  // Nesta seleção de cinco, a ordem PHH é SB, BB, UTG, CO, BTN.
  if (pos.status !== "MISSING" && pos.value !== "OTHER") return pos.value;
  if (hand.players.length === 5 && i === 2) return "UTG";
  if (hand.players.length === 5 && i === 3) return "CO";
  return "P" + (i + 1);
}

function card(code: string | null) {
  const parsed = safeParseCard(code);
  return parsed ? parsed.rank + parsed.suit : "▰";
}

// As cinco mãos publicadas usam fichas inteiras.
const chips = (value: string) => BigInt(value).toLocaleString("pt-BR");

export function StudyReplay({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [view, setView] = useState(-1);
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, []);
  const current = hands[index];
  const result = current && buildReplayFrameSafe(current.hand, current.steps[step],
    view < 0 ? { kind: "public" } : { kind: "player", playerIndex: view });
  const frame = result?.ok ? result.frame : null;
  const event = step > 0 ? frame?.event : null;
  const player = event?.playerIndex;
  const last = current ? current.steps.length - 1 : 0;

  return (
    <dialog className="study-replay" ref={dialog} aria-labelledby="replay-title"
      onCancel={e => { e.preventDefault(); onClose(); }}>
      <header>
        <h2 id="replay-title">Mãos reais · WSOP 2023</h2>
        <button type="button" aria-label="Fechar replay" onClick={onClose}><X size={18} /></button>
      </header>
      {current && frame ? <>
        <p>Evento 43 · Dia 5 · NL Hold’em · 5 jogadores</p>
        <div className="replay-controls">
          <select aria-label="Mão da WSOP" value={index} onChange={e => {
            setStep(0); setView(-1); setIndex(Number(e.target.value));
          }}>
            {hands.map((item, i) => <option key={item.handNumber} value={i}>Mão #{item.handNumber}</option>)}
          </select>
          <select aria-label="Perspectiva" value={view} onChange={e => setView(Number(e.target.value))}>
            <option value={-1}>Mesa pública</option>
            {current.hand.players.map((_, i) => <option key={i} value={i}>Ver cartas · {seat(current.hand, i)}</option>)}
          </select>
        </div>
        <section className="replay-board" aria-label="Mesa">
          <span>{STREET_LABELS[frame.snapshot.street]} · Pote {chips(frame.snapshot.potAtoms)}</span>
          <strong>{frame.snapshot.board.map(card).join(" ") || "—"}</strong>
        </section>
        <table>
          <thead><tr><th>Posição</th><th>Cartas</th><th>Stack</th><th>Aposta</th></tr></thead>
          <tbody>{current.hand.players.map((_, i) => {
            const visible = frame.visibleCards[i];
            const hidden = !visible.some(Boolean);
            return <tr key={i} data-folded={frame.snapshot.folded[i]} data-turn={frame.snapshot.actorIndex === i}>
              <th scope="row">{seat(current.hand, i)} {frame.snapshot.actorIndex === i && "←"}</th>
              <td data-hidden-cards={hidden} aria-label={hidden ? "Cartas ocultas" : undefined}>
                {hidden ? "—" : visible.map(card).join(" ")}
              </td>
              <td>{chips(frame.snapshot.stacksAtoms[i])}</td>
              <td>{frame.snapshot.folded[i] ? "Fold" : chips(frame.snapshot.betsAtoms[i])}</td>
            </tr>;
          })}</tbody>
        </table>
        <div role="status" aria-live="polite">
          {frame.atEnd ? frame.awardsAtoms.map((award, i) => award !== "0" &&
            <span key={i}>{seat(current.hand, i)} recebeu {chips(award)} fichas. </span>) : <>
            {player != null && seat(current.hand, player) + " · "}
            {event?.kind === "BoardDealing" ? STREET_LABELS[frame.snapshot.street]
              : event ? replayEventLabel(event) : "Blinds e ante pagos"}
            {event?.amountAtoms && event.amountAtoms !== "0" && " " + chips(event.amountAtoms)}
          </>}
        </div>
        <div className="replay-controls">
          <button type="button" aria-label="Ação anterior" disabled={!step} onClick={() => setStep(step - 1)}><ArrowLeft size={16} /></button>
          <span>{step} / {last}</span>
          <button type="button" onClick={() => setStep(step === last ? 0 : step + 1)}>
            {step === last ? "Rever mão" : "Próxima ação"} <ArrowRight size={16} />
          </button>
        </div>
        <p>Replay sem avaliação GTO. Posições inferidas pela ordem da mão. <a href={current.sourceUrl} target="_blank" rel="noreferrer">Fonte PHH</a></p>
      </> : <p role="alert">Não foi possível abrir esta mão.</p>}
    </dialog>
  );
}
