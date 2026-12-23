# TreinerLM (`Projeto-Poker`) — Estúdio Offline de Poker MTT

Aplicação web e desktop local para estudo **offline** e exclusivo de torneios **Multi-Table Tournament (MTT 8-Max, Ante 0,125 BB)**, desenvolvida por **Luiz Miguel N. C.** com arquitetura **Next.js 15 + React 19 + TypeScript**, pipeline **Python + SQLite** para histórico e replay de mãos e iniciador Windows nativo (`TreinerLM` / `π`).

## Treinar e consultar tabelas

A página inicial tem duas abas. É possível salvar um favorito do navegador para cada uma.

- **Treinar** (`/#treinar`) abre a mesa. Clique no nome do cenário para trocar de exercício. Abra **Filtros** para ver o placar, a matriz, a aparência da mesa ou a tela cheia. Depois de responder, use **Ver análise** para consultar os detalhes.
- **Tabelas** (`/#tabelas`) reúne 216 cenários de pré-flop. Escolha stack, posição e cenário. Clique em uma das 169 mãos ou use as setas para consultar as frequências. O navegador lembra a última seleção quando o armazenamento local está disponível.

**Treinar cenário** abre um exercício da tabela escolhida. A mão do exercício é sorteada. As frequências de pré-flop não representam uma estimativa de lucro.

Durante partidas, use as tabelas apenas em jogos particulares com permissão explícita do grupo. A consulta é manual. A aplicação não captura a tela, não lê a mesa nem executa ações no jogo.

### Revisar mãos reais

Abra o menu no canto superior direito e escolha **Mãos reais · WSOP**. Há cinco mãos de No-Limit Hold’em do dia 5 do evento 43 da WSOP 2023. Escolha uma mão e avance pelas ações. Em **Mesa pública**, só aparecem as cartas reveladas até aquele ponto. Selecione uma posição para ver também as cartas daquele jogador. Os valores estão em fichas. As posições foram inferidas pela ordem dos jogadores.

Essas mãos com cinco jogadores não entram no placar nem alteram as matrizes de oito jogadores. A ação registrada é um exemplo histórico, sem nota GTO ou cálculo de EV. Veja as [fontes, critérios e sugestões de estudo](docs/MAOS_E_PALETAS.md).

No mesmo menu, escolha **Grafite**, **Oceano** ou **Âmbar**. Se você já personalizou o feltro, sua escolha tem prioridade. Para voltar ao feltro do tema, restaure o padrão em **Filtros → Mesa**. As cores de decisão da matriz permanecem iguais nos três temas.

---

## Referência da versão completa

As seções a seguir documentam os módulos preservados no código. A interface simplificada exibe somente Treinar e Tabelas.

### Revisão das decisões de treino

Em **Estatísticas → Evolução do treino**, selecione uma mão para conferir posição, stack, ação escolhida e classificação. Use **Anteriores** e **Recentes** para navegar em grupos de até dez decisões, em ordem cronológica. **Treinar este spot** abre o cenário para uma nova tentativa. A mão sorteada pode mudar.

O painel considera apenas decisões MTT avaliadas. Mãos sem solução ficam fora da contagem e o histórico original é preservado. A aderência ao mix é calculada por cenário, mão e distribuição de referência, antes de qualquer arredondamento visual. Essa métrica descreve frequências de ação e não estima lucro.

### Principais módulos da versão completa

1. **Treinar** (`Modo Trainer` + `Treiner Limpo`):
   - **Modo Trainer (`TrainerView`):** Prática com solução GTO pós-flop verificada no TexasSolver (`Ah Kd 7c`, `BTN vs BB SRP 30BB chipEV`), importação de bundles JSON (`SolverAdapter v1.1` / TexasSolver CLI / CSV do Desktop Postflop), randomizador RNG `[1..100]`, filtro de dificuldade e submodo de **Treinos Interativos & Daily Dose** (6 modos: Daily Dose, Construtor 13×13, Pot Odds/MDF, Blockers, Comparador de Sizings e C-Bet Flop).
   - **Treiner Limpo (`CleanRangeTrainerView`):** Palco focado na memorização das **216 matrizes pré-flop MTT confirmadas**, com avaliação via `drillEvaluator.ts`, aderência mista ponderada (`1 - TVD`), persistência automática em `localStorage` (`treinerlm_clean_trainer_v1`) e personalização visual da mesa.
2. **Ranges MTT** (`RangeExplorerView`):
   - Explorador exclusivo das **216 matrizes pré-flop MTT** (`14`, `17`, `20`, `30`, `50` e `100 BB` — `42` RFI, `168` vs RFI, `6` vs Limp), comparador lado a lado, auditoria de integridade de soma por célula e seletores de modalidade (`MTT chipEV`, `MTT com ICM ($EV)` e `MTT PKO`, com aviso honesto quando sem solver local).
   - *Regra MTT-Only:* Os `13` spots históricos de Spin & Go presentes em `app/src/data/ranges_gto.json` são preservados sem alteração para rastreabilidade criptográfica (`SHA-256`), porém filtrados e bloqueados em todos os treinos, exploradores e agendamento Leitner pela camada `app/src/lib/poker/mttCatalog.ts`.
3. **Biblioteca** (`HandLibraryView`):
   - Ingestão de arquivos de histórico de mãos (`.txt` / `.phh`) via pipeline Python em SQLite local (`%LOCALAPPDATA%\Projeto-Poker\hand-library.sqlite3`), filtros de estudo, marcação de revisão e exportação segura.
4. **Replayer** (`ReplayerView`):
   - Replay rua a rua com controle de velocidade, análise de pot odds/MDF/SPR, envio de cenários para o Laboratório e sincronização bidirecional de `"Marcar para revisão"` com o SQLite da Biblioteca.
5. **Laboratório** (`MathIcmLab` + `MathLab`):
   - Simuladores de EV, Pot Odds, Fold Equity, MDF, ICM (Malmuth-Harville), Bubble Factor, modelo PKO com `bountyChipFactor` explícito, **Equidade Exata** e **Monte Carlo**.
6. **Estudos** (`Currículo RegLife`, `Erros Fatais` e `AI Coach`):
   - **18 aulas** estruturadas no Currículo RegLife, catálogo de **Erros Fatais**, índice local com **322 trechos** e **22 vídeos locais** (materiais curados de estudo como *Dicionário do Poker*, *E-book ICM*, *5 Erros em Retas Finais*, *Ranges MTT 8-Max*, Fitzgerald, Crawford, Hissa/Caputo e Leo Bello) + Assistente de IA opcional com adaptadores Gemini, OpenAI, Claude, DeepSeek, Groq, OpenRouter e Mistral. Cada usuário informa e testa sua própria chave na interface; homologação com credenciais reais permanece pendente por provedor.
7. **Estatísticas** (`StatsView`):
   - Diagnóstico taxonômico de leaks por posição/stack, mapa de calor MTT (`14 BB` a `100 BB`), agenda de repetição espaçada (Sistema Leitner) e fila de revisão manual de mãos.

---

## Pré-requisitos e Instalação Local

- **Node.js** `>= 22` e `npm`
- **Python** `>= 3.11` com ambiente virtual em `pipeline/hand_history/.venv`
- *(Opcional)* Chave pessoal do provedor em **Configurações — Assistente de IA**, com armazenamento de sessão por padrão. Não é necessário editar `.env.local` para usar IA como visitante.

### Executar a aplicação Web (`app/`)

```bash
cd app
npm install
npm run dev
```

Ou em modo produção local:

```bash
cd app
npm run build
npm run start
```

Variáveis úteis do backend local e publicação na Vercel:
- `POKER_LIBRARY_ENABLED=1` — habilita os endpoints da Biblioteca de Mãos (`/api/hand-library`)
- `POKER_LIBRARY_DATABASE` — caminho alternativo do arquivo SQLite para testes/estudos isolados
- `POKER_HH_PYTHON` — caminho explícito do executável Python da `.venv`
- `TREINERLM_ACCESS_PASSWORD` — *(opcional)* ativa a tela de login com senha (`/login`) para restringir o acesso quando desejar (sem ela, o site abre diretamente sem senha; defina também `TREINERLM_REQUIRE_AUTH=1` se quiser bloquear o acesso caso a senha não esteja configurada)
- `TREINERLM_AUTH_SECRET` — *(opcional)* segredo adicional para assinatura do cookie de sessão `treinerlm_access_v1`
- `TREINERLM_AI_REDIS_REST_URL`, `TREINERLM_AI_REDIS_REST_TOKEN` e `TREINERLM_AI_RATE_SECRET` (mínimo de 32 caracteres) — contador compartilhado Upstash Redis obrigatório para habilitar consultas de IA no site público; ausência/falha bloqueia a consulta antes do provedor. Localmente o limite é mantido na instância do computador.
- `TREINERLM_PUBLIC_ORIGIN` — *(opcional)* origem HTTPS adicional autorizada para IA; nunca uma URL de destino do provedor.
- `TREINERLM_OLLAMA_ENABLED=1` — *(opcional, somente local)* habilita descoberta de modelos instalados em `127.0.0.1:11434`; ignorado na Vercel.

As chaves pessoais passam pelo servidor TreinerLM apenas na requisição ao provedor escolhido. Consultas podem gerar custos na conta do usuário. O servidor não persiste essas chaves nem usa uma chave global como substituta. A opção **Lembrar neste navegador** é explícita e guarda o segredo sem criptografia no armazenamento do navegador; a opção padrão é **Somente nesta sessão**.

Arquitetura, limitações, evidências visuais e roteiro de publicação: [relatório de IA multiprovedor e cores de ranges](docs/ANTIGRAVITY_IA_MULTIPROVEDOR_CORES_RANGES.md).

### Iniciar via Desktop Windows (`windows/`)

Para preparar ou validar o atalho da Área de Trabalho (`TreinerLM.lnk`):

```powershell
powershell -ExecutionPolicy Bypass -File .\windows\Prepare-GTOTrainer.ps1
powershell -ExecutionPolicy Bypass -File .\windows\Verify-GTOShortcut.ps1
```

O iniciador `windows/launcher.pyw` sobe o servidor Next.js local em loopback (`127.0.0.1`), protege a porta com mutex de instância única e abre a interface no navegador padrão.

---

## Testes e Verificação

### 1. Typecheck, Lint, Suíte Unitária TypeScript e Build (`app/`)

```bash
cd app
npm run typecheck
npm run lint
npm test
npm run build
```

### 2. Suítes Python (Pipeline de Histórico de Mãos e Launcher Windows)

Executar a partir da raiz do repositório (`Projeto-Poker`):

```powershell
.\pipeline\hand_history\.venv\Scripts\python.exe -m unittest discover -s pipeline\hand_history -t . -p "test_*.py"
.\pipeline\hand_history\.venv\Scripts\python.exe -m unittest windows\test_launcher.py
```

---

## Documentação e Auditorias (`docs/`)

- [docs/AUDITORIA_GERAL_ESTADO_ATUAL_2026.md](docs/AUDITORIA_GERAL_ESTADO_ATUAL_2026.md) — Diagnóstico arquitetural e funcional inicial
- [docs/AUDITORIA_VISUAL_TIPOGRAFICA_2026.md](docs/AUDITORIA_VISUAL_TIPOGRAFICA_2026.md) — Auditoria tipográfica e de Design System
- [docs/AUDITORIA_RANGES_MTT_ONLY.md](docs/AUDITORIA_RANGES_MTT_ONLY.md) — Inventário, classificação e auditoria de integridade dos ranges MTT vs Spin & Go
- [docs/ANTIGRAVITY_REFINAMENTO_GERAL_MTT.md](docs/ANTIGRAVITY_REFINAMENTO_GERAL_MTT.md) — Relatório técnico completo de correções, padronização visual/MTT-Only e verificações
