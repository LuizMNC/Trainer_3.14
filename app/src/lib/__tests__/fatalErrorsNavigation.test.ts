import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { FATAL_ERRORS } from "../poker/fatalErrorsCatalog.ts";

// O runner existente é node:test. Usa apenas o TypeScript já instalado para
// renderizar os componentes TSX reais no servidor, sem nova dependência.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes("/node_modules/")) return nextResolve(specifier, context);
    if (specifier.endsWith(".css")) {
      return { url: "data:text/javascript,export default new Proxy({},{get:(_,p)=>String(p)});", shortCircuit: true };
    }
    let candidate: string | null = null;
    if (specifier.startsWith("@/")) candidate = path.resolve("src", specifier.slice(2));
    else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) candidate = fileURLToPath(new URL(specifier, context.parentURL));
    if (candidate?.endsWith(".json") && existsSync(candidate)) {
      return { url: pathToFileURL(candidate).href + "?json-esm", shortCircuit: true };
    }
    if (candidate && !path.extname(candidate)) {
      for (const extension of [".ts", ".tsx"]) {
        if (existsSync(candidate + extension)) return nextResolve(pathToFileURL(candidate + extension).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith("?json-esm")) {
      return { format: "module", shortCircuit: true, source: `export default ${readFileSync(fileURLToPath(url.slice(0, -9)), "utf8")};` };
    }
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    return { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText };
  },
});

const { PokerStudioApp } = await import("../../components/PokerStudioApp.tsx");
const { FatalErrorsView } = await import("../../components/FatalErrorsView.tsx");
const { FatalErrorQuiz } = await import("../../components/FatalErrorQuiz.tsx");
const { FatalErrorCalculator } = await import("../../components/FatalErrorCalculator.tsx");
const { StatsView } = await import("../../components/StatsView.tsx");
const { StudyDesk } = await import("../../components/StudyDesk.tsx");
const { TrainerView } = await import("../../components/TrainerView.tsx");
const { QuickCharts } = await import("../../components/QuickCharts.tsx");

describe("Interface simplificada de estudo MTT", () => {
  it("limita a navegação principal ao treino e à consulta", () => {
    const markup = renderToStaticMarkup(createElement(StudyDesk, {
      spots: [], realSolvedSpots: [], authEnabled: false,
    }));
    const nav = markup.split('<nav aria-label="Principal">')[1].split("</nav>")[0];
    assert.equal(nav.match(/<button/g)?.length, 2);
    assert.match(nav, /aria-current="page">Treinar/);
    assert.match(nav, />Tabelas</);
    assert.match(markup, /aria-label="Paleta"/);
    for (const name of ["Grafite", "Oceano", "Âmbar"]) assert.ok(markup.includes(name));
  });

  it("oculta o placar e a personalização até abrir os ajustes de treino", async () => {
    const { adaptLegacyRangeSpotToCanonical } = await import("../poker.ts");
    const { spots } = JSON.parse(readFileSync("src/data/ranges_gto.json", "utf8"));
    const markup = renderToStaticMarkup(createElement(TrainerView, {
      minimal: true, canonicalSpots: [adaptLegacyRangeSpotToCanonical(spots[0])], apiKey: "", model: "",
      onRecordHistory() {}, onImportVerifiedSpot() {}, onOpenSettings() {},
    }));
    assert.equal(markup.includes("Progresso da sessão"), false);
    assert.equal(markup.includes("Personalizar mesa"), false);
    assert.ok(markup.includes("Filtros"));
  });

  it("separa o replay da WSOP do placar e mantém as cartas ocultas no início", async () => {
    const { StudyReplay } = await import("../../components/StudyReplay.tsx");
    const markup = renderToStaticMarkup(createElement(StudyReplay, { onClose() {} }));
    assert.ok(markup.includes("WSOP 2023"));
    assert.ok(markup.includes("Próxima ação"));
    assert.equal(markup.match(/data-hidden-cards="true"/g)?.length, 5);
    assert.ok(!markup.includes(">OTHER<"));
    assert.ok(markup.includes("UTG") && markup.includes("CO"));
    assert.doesNotMatch(markup, /acertos|Melhor jogada/i);
  });

  it("mostra as 169 mãos da abertura do BTN em 30 BB com uma única parada de Tab", () => {
    const { spots } = JSON.parse(readFileSync("src/data/ranges_gto.json", "utf8"));
    const markup = renderToStaticMarkup(createElement(QuickCharts, { spots, onTrain() {} }));
    const matrix = markup.split('aria-label="Matriz de mãos. Use as setas para navegar.">')[1].split("</div>")[0];
    assert.equal(matrix.match(/<button/g)?.length, 169);
    assert.equal(matrix.match(/tabindex="0"/gi)?.length, 1);
    assert.match(matrix, /aria-label="AJs, [^"]+" aria-pressed="true"/);
    assert.match(markup, /BTN · 30 BB/);
    assert.match(markup, /Treinar cenário/);
    assert.ok(markup.includes("Frequências da mão"));
    assert.ok(!markup.includes("durante o jogo"));
  });

  it("informa quando não há tabelas para consultar", () => {
    const markup = renderToStaticMarkup(createElement(QuickCharts, { spots: [], onTrain() {} }));
    assert.match(markup, /Não há tabelas MTT disponíveis/);
    assert.doesNotMatch(markup, /Treinar cenário/);
  });
});

describe("Fase 1 — Navegação e renderização dos componentes reais", () => {
  it("mostra as 10 últimas decisões avaliadas em ordem cronológica, sem incluir mãos sem solução", () => {
    const history = Array.from({ length: 12 }, (_, i) => ({
      id: i >= 9 ? "attempt-2" : String(i), timestamp: 1700000000000 + i, spotId: "100bb_btn_rfi",
      spotName: "100BB BTN RFI", stackBb: 100, heroPosition: "BTN", spotType: "rfi",
      hand: i === 10 ? "AKs" : "AA", chosenAction: "Raise", bestAction: "Raise",
      status: i === 11 ? "unsolved" as const : "correct" as const, chosenFreq: 1,
    }));
    const markup = renderToStaticMarkup(createElement(StatsView, {
      history, onClearHistory() {}, onPracticeSpot() {},
    }));
    const decisions = Array.from(markup.matchAll(/aria-label="Decisão (\d+),/g), m => Number(m[1]));
    assert.deepEqual(decisions, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert.match(markup, /Decisão 11, AKs, Ação principal/);
    const panel = markup.split('aria-label="Evolução do treino"')[1].split("</section>")[0];
    assert.equal(panel.match(/aria-pressed="true"/g)?.length, 1);
    assert.match(markup, /Treinar este spot/);
    assert.equal(history[0].id, "0");
  });

  it("oferece um primeiro treino sem mostrar decisões fictícias no histórico vazio", () => {
    const markup = renderToStaticMarkup(createElement(StatsView, {
      history: [], onClearHistory() {}, onPracticeSpot() {},
    }));
    assert.match(markup, /Treinar BTN vs BB/);
    assert.doesNotMatch(markup, /aria-label="Decisão /);
  });

  it("estatísticas de frequências sem EV não afirmam rentabilidade +EV e exibem Limpar tudo e filtros de revisão", () => {
    const markup = renderToStaticMarkup(createElement(StatsView, {
      history: [{ id: "frequency-only", timestamp: 1794500000000,
        spotId: "verified_texassolver_mtt_8max_30bb_btn_vs_bb_srp_ahkd7c_cbet",
        spotName: "TexasSolver: frequências sem EV", stackBb: 27.9, heroPosition: "BTN",
        spotType: "flop_cbet_ip", hand: "AA", chosenAction: "Check", bestAction: "Bet_33pct",
        status: "mixed", chosenFreq: .033357, evLoss: null, evUnit: null, strategyStatus: "VERIFIED" }],
      onClearHistory() {},
    }));
    assert.ok(!markup.includes("(+EV)"));
    assert.match(markup, /Mix válido/);
    for (const label of ["Limpar tudo", "Colocar mão na revisão", "Todas as mãos", "Precisam revisar", "Errei", "Acertei", "Fiquei em dúvida"]) {
      assert.ok(markup.includes(label), `Faltando label em StatsView: ${label}`);
    }
  });

  it("inclui a nova aba e preserva as seis abas existentes", () => {
    const markup = renderToStaticMarkup(createElement(PokerStudioApp, { spots: [], totalChunks: 0, videos: [] }));
    for (const label of ["Treiner Limpo", "Erros Fatais", "Modo Trainer", "Currículo &amp; 18 Aulas", "Explorador de Ranges", "Lab EV &amp; ICM", "TheNerdEinsten", "Diagnóstico &amp; Leaks"]) assert.ok(markup.includes(label), label);
    assert.match(markup, /TreinerLM/);
    assert.match(markup, /Desenvolvido por Luiz Miguel N\. C\./);
    assert.doesNotMatch(markup, /PDF de Poker/);
    assert.doesNotMatch(markup, /reglife/i);
    for (const label of ["Aumentar fonte", "Diminuir fonte", "Restaurar tamanho padrão da fonte", "Fazer um tour"]) assert.ok(markup.includes(label), label);
  });

  it("renderiza catálogo, quatro filtros, vínculos e estado inicial antes da hidratação", () => {
    const markup = renderToStaticMarkup(createElement(FatalErrorsView, { spots: [], onLaunchDrill() {} }));
    assert.equal((markup.match(/aria-pressed=/g) ?? []).length, 20);
    for (const label of ["Street / contexto", "Categoria de evidência", "Dificuldade didática", "Status de estudo", "Exceção / contraponto didático", "METADATA_HYPOTHESIS", "UNSOLVED", "Sem spot compatível", "Carregando progresso local"]) assert.ok(markup.includes(label), label);
    assert.match(markup, /<fieldset disabled=""/);
    assert.match(markup, /grid-cols-1 sm:grid-cols-2/);
    assert.match(markup, /lg:grid-cols-/);
    assert.match(markup, /respostas recentes/);
    assert.match(markup, /não representam totais cumulativos/);
  });

  it("cada quiz renderiza três opções com rótulos e exige confirmação explícita", () => {
    for (const card of FATAL_ERRORS) {
      const markup = renderToStaticMarkup(createElement(FatalErrorQuiz, { card, ready: true, onAnswer() {} }));
      assert.equal((markup.match(/type="radio"/g) ?? []).length, 3);
      assert.match(markup, /Confiança antes de responder/);
      assert.match(markup, /disabled=""[^>]*>Confirmar resposta/);
      assert.ok(!markup.includes("Resposta correta."));
    }
  });

  it("calculadoras exibem modelos com restrições, sem recomendação de ação", () => {
    for (const kind of ["pot_odds", "bluff_fe", "mdf"] as const) {
      const markup = renderToStaticMarkup(createElement(FatalErrorCalculator, { kind }));
      assert.match(markup, /Heads-up, river ou all-in final, sem rake, sem side pots/);
      assert.match(markup, /Não fornece estratégia GTO/);
      assert.match(markup, /aria-live="polite"/);
    }
  });
});
