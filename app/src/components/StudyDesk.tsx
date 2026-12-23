"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogOut, Menu, X } from "lucide-react";
import {
  ADAPTIVE_STORAGE_KEY_V2,
  adaptLegacyRangeSpotToCanonical,
  filterConfirmedMttCanonicalSpots,
  filterConfirmedMttLegacySpots,
  isValidSha256Hex,
  type CanonicalSpot,
  type RangeSpot,
} from "@/lib/poker";
import { AccessibilityControls } from "./AccessibilityControls";
import { ComponentErrorBoundary } from "./ComponentErrorBoundary";
import { QuickCharts } from "./QuickCharts";
import { StudioMotionProvider } from "./StudioMotion";
import { TrainerView } from "./TrainerView";

const IMPORTS = "projeto_poker_verified_spots_v1";
const HISTORY = "projeto_poker_history_v1";
const PALETTE_KEY = "treinerlm_palette_v1";
const palettes = ["Grafite", "Oceano", "Âmbar"] as const;
const StudyReplay = React.lazy(() => import("./StudyReplay").then(m => ({ default: m.StudyReplay })));
type View = "treinar" | "tabelas";

function LogoutButton() {
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button type="button" title="Encerrar sessão" onClick={async () => {
        try {
          const response = await fetch("/api/auth/logout", { method: "POST" });
          if (response.ok) window.location.reload();
          else setFailed(true);
        } catch {
          setFailed(true);
        }
      }}><LogOut size={16} aria-hidden /> Sair</button>
      {failed && <p role="alert">Não foi possível sair. Tente novamente.</p>}
    </>
  );
}

function loadList<T>(key: string): T[] {
  const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
  if (!Array.isArray(value)) throw new Error("Formato de histórico desconhecido");
  return value;
}

function record(key: string, item: unknown) {
  try {
    const previous = loadList(key);
    localStorage.setItem(key, JSON.stringify([item, ...previous].slice(0, 500)));
  } catch {
    // Um armazenamento bloqueado ou ilegível nunca deve apagar a sessão anterior.
  }
}

interface DeskProps {
  spots: RangeSpot[];
  realSolvedSpots: CanonicalSpot[];
  authEnabled: boolean;
}

export function StudyDesk({ spots, realSolvedSpots, authEnabled }: DeskProps) {
  const [view, setView] = useState<View>("treinar");
  const [ready, setReady] = useState(false);
  const [imports, setImports] = useState<CanonicalSpot[]>([]);
  const [request, setRequest] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [replay, setReplay] = useState(false);
  const [palette, setPalette] = useState<typeof palettes[number]>("Grafite");
  const [warning, setWarning] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const clearRequest = useCallback(() => setRequest(null), []);

  useEffect(() => {
    function sync() {
      setView(location.hash === "#tabelas" ? "tabelas" : "treinar");
      setReplay(false);
      setMenu(false);
    }
    queueMicrotask(() => {
      sync();
      try {
        const saved = localStorage.getItem(PALETTE_KEY);
        setPalette(palettes.find(value => value === saved) ?? "Grafite");
      } catch { /* A preferência fica em memória. */ }
      try {
        setImports(loadList<CanonicalSpot>(IMPORTS).filter((spot) =>
          spot?.spotId && spot.referenceStrategy &&
          (spot.referenceStrategy.status !== "VERIFIED" ||
           Boolean(spot.referenceStrategy.assumptionsHash &&
             isValidSha256Hex(spot.referenceStrategy.solutionSource?.fileSha256)))));
      } catch {
        setWarning("Não foi possível abrir as importações salvas. As tabelas originais continuam disponíveis.");
      }
      setReady(true);
    });
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    if (!menu) return;
    function outside(event: Event) {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [menu]);

  const charts = useMemo(() => filterConfirmedMttLegacySpots(spots) as RangeSpot[], [spots]);
  const catalog = useMemo(() => {
    const combined = [...realSolvedSpots, ...charts.map(adaptLegacyRangeSpotToCanonical)];
    const ids = new Set(combined.map(spot => spot.spotId));
    for (const spot of imports) {
      if (ids.has(spot.spotId)) continue;
      combined.push(spot);
      ids.add(spot.spotId);
    }
    return filterConfirmedMttCanonicalSpots(combined);
  }, [charts, imports, realSolvedSpots]);

  function addImport(spot: CanonicalSpot) {
    setImports([spot, ...imports.filter(item => item.spotId !== spot.spotId)]);
    try {
      const previous = loadList<CanonicalSpot>(IMPORTS);
      localStorage.setItem(IMPORTS, JSON.stringify([spot, ...previous.filter(item => item.spotId !== spot.spotId)]));
    } catch {
      setWarning("Importação disponível só nesta sessão. Não foi possível salvar no navegador.");
    }
  }

  function navigate(next: View, spot?: string) {
    setRequest(spot ?? null);
    setMenu(false);
    setView(next);
    if (location.hash !== "#" + next) window.history.pushState(null, "", "#" + next);
    window.scrollTo(0, 0);
  }

  return (
    <StudioMotionProvider>
      <div className="desk" data-palette={palette}>
        <header className="desk-header">
          <div className="desk-logo">
            <svg viewBox="0 0 256 256" width="32" height="32" aria-hidden="true">
              <path fill="currentColor" fillRule="evenodd" d="M128 8 221 98C275 151 208 230 144 184Q146 217 175 242H81Q110 217 112 184C48 230 -19 151 35 98Z M65 116Q68 91 96 91H191V112H165V143Q165 157 183 148V168Q141 184 141 146V112H116Q116 146 103 171H77Q93 144 93 112Q81 112 65 116Z" />
            </svg>
            <span>TreinerLM</span>
          </div>
          <nav aria-label="Principal">
            {(["treinar", "tabelas"] as const).map(item => (
              <button type="button" key={item} aria-current={view === item ? "page" : undefined}
                onClick={() => { if (view !== item) navigate(item); }}>
                {item === "treinar" ? "Treinar" : "Tabelas"}
              </button>
            ))}
          </nav>
          <div ref={menuRef} className="desk-menu">
            <button type="button" aria-controls="desk-preferences" aria-label="Preferências"
              ref={trigger} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? <X aria-hidden /> : <Menu aria-hidden />}
            </button>
            <div hidden={!menu} id="desk-preferences">
              <button type="button" aria-haspopup="dialog" className="desk-replay-link"
                onClick={() => { setMenu(false); setReplay(true); }}>Mãos reais · WSOP</button>
              <p>Paleta</p>
              <div className="desk-palettes" role="group" aria-label="Paleta">
                {palettes.map(value => (
                  <button key={value} type="button" aria-pressed={palette === value}
                    data-palette={value} onClick={() => {
                      setPalette(value);
                      try { localStorage.setItem(PALETTE_KEY, value); } catch { /* Apenas nesta sessão. */ }
                    }}>{value}</button>
                ))}
              </div>
              <p>Tamanho da fonte</p>
              <AccessibilityControls />
              <p>Consulte as tabelas durante partidas somente quando o grupo permitir.</p>
              {authEnabled && <LogoutButton />}
            </div>
          </div>
        </header>
        {replay && (
          <React.Suspense fallback={<p role="status">Abrindo mãos…</p>}>
            <StudyReplay onClose={() => { setReplay(false); trigger.current?.focus(); }} />
          </React.Suspense>
        )}
        <main>
          {warning && <p role="status">{warning}</p>}
          <ComponentErrorBoundary title="Não foi possível abrir esta área." resetKey={view}>
            {!ready ? <p role="status">Carregando…</p> : view === "tabelas" ? (
              <QuickCharts spots={charts} onTrain={id => navigate("treinar", id)} />
            ) : (
              <div className="desk-training">
                <h1 className="sr-only">Treinar</h1>
                <TrainerView
                  minimal
                  palette={palette}
                  suspendShortcuts={menu || replay}
                  canonicalSpots={catalog}
                  apiKey=""
                  model=""
                  requestedSpotId={request}
                  requestedMode={request ? "LEARNING" : null}
                  onClearRequestedSpot={clearRequest}
                  onRecordHistory={item => record(HISTORY, item)}
                  onRecordAdaptiveAttempt={item => record(ADAPTIVE_STORAGE_KEY_V2, item)}
                  onImportVerifiedSpot={addImport}
                  onOpenSettings={() => setMenu(true)}
                />
              </div>
            )}
          </ComponentErrorBoundary>
        </main>
      </div>
    </StudioMotionProvider>
  );
}
