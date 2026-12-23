# Acervos de mãos e opções de estudo

## Cinco replays incluídos

O [PHH Dataset](https://github.com/uoftcprg/phh-dataset) reúne fontes distintas, inclusive as 83 mãos televisionadas da mesa final do Poker Players Championship de 2023. O [evento 43 da WSOP](https://www.wsop.com/pdfs/structuresheets/structure_5219_21708.pdf) mistura modalidades. O Trainer traz uma seleção de No-Limit Hold’em com cinco jogadores.

| Mão | O que observar antes de avançar |
| --- | --- |
| 1 | Como muda o tamanho da aposta em relação ao pote do flop até o river? |
| 2 | Quem ainda precisa agir depois da primeira subida? |
| 3 | Que mãos de valor e blefes chegariam ao river com essa sequência? |
| 4 | Como o limp do SB afeta o tamanho do pote no flop? |
| 64 | Qual era o stack efetivo antes do reaumento pré-flop? |

As [fontes originais em PHH](https://github.com/uoftcprg/phh-dataset/tree/2834429a7bc1770d975b05d67648480a76f3cefa/data/wsop/2023/43/5) foram anonimizadas e processadas pelo importador local. Cada registro em [hands.json](../app/src/data/studyHands/hands.json) contém o endereço da fonte, o PHH sem nomes de jogadores e a representação canônica para o replay. A [licença MIT original](../app/src/data/studyHands/LICENSE.txt) acompanha o conjunto. O painel carrega esses registros sob demanda e não grava as mãos no banco pessoal.

O motor reproduz a movimentação das fichas. O modo de execução do motor não classifica o torneio. O contexto vem da transmissão. Blinds, ante e stacks foram preservados. As frequências das tabelas de oito jogadores não servem para pontuar esses exemplos. Esta seleção pequena e televisionada também não permite inferir tendências gerais.

## Outras fontes

- [Históricos pessoais do PokerStars](https://www.pokerstars.com/pt-BR/help/articles/save-hand-histories/) ajudam a priorizar situações que realmente se repetem no seu jogo. O próximo passo sugerido é oferecer uma importação local no menu de revisão, com prévia de compatibilidade e anonimização.
- [Hand2Note Live Poker Database](https://hand2note.com/Help/LivePokerDatabase/Index) é um acervo externo para pesquisar transmissões. Use o próprio produto para pesquisa. Não há integração ou redistribuição dos arquivos no Trainer.
- [Cobertura do Main Event pelo PokerNews](https://www.pokernews.com/tours/wsop/2025-wsop/event-81-10000-wsop-main-event/) ajuda a contextualizar decisões de torneio. Relatos incompletos não devem virar replays com ações presumidas.

## Paletas

| Tema | Fundo | Destaque | Feltro padrão |
| --- | --- | --- | --- |
| Grafite | `#060909` | `#87E3BC` | `#0C523F` |
| Oceano | `#060E19` | `#86D8FF` | `#114560` |
| Âmbar | `#110E0B` | `#FFC578` | `#443327` |

Para evoluir as cores, [UI UX Pro Max](https://www.skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max) ajuda a comparar famílias. [Impeccable](https://www.skills.sh/pbakaus/impeccable/impeccable) orienta onde usar os destaques. [Color Palette](https://www.skills.sh/jezweb/claude-skills/color-palette) gera escalas tonais a partir de um hexadecimal. Os três temas acima foram adaptados ao Trainer.

## Melhorias sugeridas, em ordem de prioridade

1. Repetir o mesmo cenário por dez mãos e rever somente os erros ao final.
2. Salvar três combinações favoritas de posição, stack e cenário na consulta.
3. Pausar o replay antes da ação do jogador escolhido, registrar um palpite e depois revelar a jogada real, sem pontuar a imitação.
4. Importar históricos pessoais pelo menu de revisão, com remoção de nomes antes de salvar.
5. Permitir ampliar um quadrante da matriz no celular e usar padrões visuais alternativos para distinguir ações.
6. Expandir o acervo com mãos MTT de oito jogadores com origem documentada, verificando antes, stacks, jogadores e contexto de premiação.
