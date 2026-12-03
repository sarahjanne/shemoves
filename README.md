# SHEMOVES

App de treino para usar no celular durante a academia, montado a partir dos PDFs do programa **SHE PRO** (intermediário/avançado).

- 4 treinos por semana, num ciclo de **6 semanas**
- Marcação de séries, anotação de cargas e cronômetro de descanso
- Vídeos de demonstração de cada exercício (YouTube)
- Relatório com os dias treinados e a progressão de carga, que pode ser exportado em PDF

## Os treinos

| Dia | Treino | Foco |
|---|---|---|
| Dia 1 | C1 | Glúteos e posterior |
| Dia 2 | B2 | Costas + bíceps + abdome |
| Dia 3 | A2 | Inferiores · quadríceps |
| Dia 4 | C2 | Glúteos |

O PDF orienta não repetir **o mesmo** treino em dias seguidos.

## Como usar

### Tela "Treino do dia"

A barra do topo rola junto com a página:

1. **Semana (1 a 6)**: escolha a semana do ciclo. Ela vale para os 4 treinos. A semana fica verde quando os 4 treinos dela estão completos.
2. **Dia 1 a Dia 4**: escolha o treino do dia. Cada botão mostra o andamento (ex.: 12/30) e fica verde com "✓ feito" quando você completa todas as séries.
3. **Barra de progresso**: séries feitas no treino aberto e quantos treinos da semana já foram concluídos.

Em cada exercício:

- Toque no **número da série** para marcar como feita. O cronômetro de descanso começa sozinho, com o tempo do PDF. Use **+15s** se precisar de mais tempo.
- Anote a **carga em kg** de cada série. O campo mostra, em cinza, a carga que você usou na semana anterior.
- Os botões de vídeo abrem a demonstração numa **janelinha flutuante** no próprio app: ela fica aberta enquanto você rola a tela e marca as séries. Arraste pela barra de cima para mudar de lugar, use ⤢ para aumentar ou diminuir e ✕ para fechar. Se o vídeo não carregar, toque em ↗ para abrir no YouTube.

**Zerar este treino** (no rodapé) apaga as séries e cargas só do treino aberto, só na semana escolhida.

### Menu ☰ e relatório

O botão ☰ no canto do topo abre o menu pela lateral esquerda. Para fechar, toque no ✕, no fundo escuro ou escolha uma das opções:

- **Treino do dia**: a tela descrita acima.
- **Relatório de cargas**:
  - **Dias treinados**: lista por data de cada treino feito (treino, semana e séries concluídas), o total de dias e quantos treinos você completou no ciclo (de 24).
  - **Progressão de carga**: escolha o treino (C1, B2, A2, C2) e veja um quadro por exercício no modelo do PDF da professora ("Série 1 – Carga: __ kg"), com uma coluna por semana (S1 a S6) e a **variação** entre a primeira e a última carga anotada. A carga fica **verde** quando subiu em relação à semana anterior e **rosa** quando desceu.

A data do treino é gravada quando você marca uma série ou anota uma carga. O que foi registrado antes dessa função existir aparece como "sem data".

### Exportar o relatório em PDF

Na tela de relatório, toque em **Exportar relatório em PDF**, logo acima de "Progressão de carga". O PDF inclui os dias treinados e a progressão de carga dos **4 treinos**, um treino por página, sempre em fundo claro. Na janela que abrir:

- **Computador (Chrome/Edge)**: em "Destino", escolha **Salvar como PDF**.
- **iPhone**: toque em **Compartilhar → Salvar em Arquivos** (ou abra a pré-visualização e compartilhe).
- **Android (Chrome)**: escolha a impressora **Salvar como PDF**.

O nome sugerido do arquivo é `SHEMOVES - Relatorio de cargas - AAAA-MM-DD`.

Se nada acontecer ao tocar no botão, o app provavelmente está aberto dentro de outro aplicativo (link aberto pelo WhatsApp ou Instagram, por exemplo) ou, no iPhone, pelo ícone na tela de início. Nesses casos o celular não deixa imprimir: abra o endereço direto no Chrome ou no Safari.

## Onde os dados ficam

Séries, cargas e datas ficam salvas **no próprio navegador** (localStorage), sem conta nem servidor:

- Cada navegador e cada celular guarda os seus dados. Use sempre o mesmo para não espalhar o histórico.
- Limpar os dados do site no navegador apaga o histórico. Exporte o PDF de vez em quando como cópia.

## Estrutura dos arquivos

```
meus-treinos/
├── index.html        → a página
├── css/style.css     → cores, fontes, visual e layout do PDF
├── js/treinos.js     → OS TREINOS: é aqui que você acrescenta ou corrige exercícios
└── js/app.js         → a lógica (séries, cargas, cronômetro, menu, relatório, PDF)
```

## Abrir no VS Code

1. **Arquivo → Abrir Pasta…** e escolha `meus-treinos`.
2. Instale a extensão **Live Server** (o VS Code vai sugerir).
3. Clique com o botão direito em `index.html` → **Open with Live Server**. O app abre no navegador e atualiza sozinho sempre que você salvar um arquivo.

Para ver como fica no celular: no navegador, aperte **F12** e ative o modo de dispositivo móvel (ícone de celular).

## Acrescentar ou trocar um treino

1. Abra `js/treinos.js`.
2. No final tem um bloco **MODELO** comentado. Copie, cole antes do `};` final e tire o `/*` e o `*/`.
3. Troque a chave (ex.: `A1`), o título e os exercícios.
4. Salve. Cada treino vira um "Dia" na barra do topo, **na ordem em que aparece no arquivo**.

### Campos de cada exercício

| Campo | O que é | Obrigatório |
|---|---|---|
| `id` | nome curto e único dentro do treino (`agach`, `leg`) | sim |
| `nome` | nome do exercício | sim |
| `volume` | ex.: `'3 séries'` | não |
| `tempo` | duração, para mobilidade (ex.: `'5 a 8 minutos'`) | não |
| `cadencia` | ex.: `'Descer em 3 s · subir em 1 s'` | não |
| `descansoTxt` | texto do descanso mostrado | não |
| `descanso` | segundos do cronômetro (`0` = sem cronômetro) | sim |
| `obs` | instruções do PDF | não |
| `conjugado: true` | mostra a etiqueta "Conjugado" | não |
| `semCarga: true` | esconde o campo de kg e tira o exercício do relatório (mobilidade, prancha) | não |
| `videos` | lista `[['Nome do botão', yt('ID')]]` | não |
| `series` | `repetir(3, '10–12 repetições')` ou uma lista de `{ t: 'texto', s: 'detalhe' }` | sim |

### Pegar o ID do vídeo do YouTube

- `https://youtu.be/Ta7Rg1b0bUM?si=...` → o ID é `Ta7Rg1b0bUM` → use `yt('Ta7Rg1b0bUM')`
- `https://youtube.com/shorts/i--hmnIMxYw?si=...` → use `shorts('i--hmnIMxYw')`

## Diferenças entre os PDFs e o app

Em alguns exercícios, o "Volume" do PDF não bate com a tabela de séries. O app segue a opção que a maioria das informações do PDF confirma, e cada caso tem um aviso nas instruções do exercício:

| Treino | Exercício | O que o PDF diz | O que o app usa |
|---|---|---|---|
| C1 | Cadeira flexora | Volume 4, tabela 3 | 3 séries |
| C1 | Cadeira abdutora | Volume 3, tabela 2×10 + 2×8 | 4 séries |
| A2 | Agachamento no Smith | Volume 4, tabela 3 | 3 séries |
| A2 | Cadeira adutora | Volume 4, tabela 3; sem tempo de descanso | 3 séries, ~60 s |
| C2 | Stiff sumô | Volume 4, tabela 3, espaço para 4 cargas | 4 séries |
| C2 | Coice na polia | Volume 4, tabela "3 de 8 a 10", instrução "as 4 séries… 10 + 10" | 4 séries de 10 + 10 |

O cronômetro de descanso usa o **menor** tempo indicado no PDF (ex.: 90 s quando o PDF diz "1 min e meio a 3 min").

## Cuidados

- **Não mude o `id`** de um exercício que você já usou: as cargas salvas estão ligadas a ele.
- Se a página ficar em branco depois de uma edição, abra o console do navegador (F12): quase sempre é uma vírgula ou uma chave `}` faltando em `treinos.js`.

## Colocar no celular

Para usar no celular sem o computador ligado, publique a pasta de graça no **GitHub Pages** ou no **Netlify Drop** (arraste a pasta em app.netlify.com/drop). Depois, no celular, abra o endereço e use **Adicionar à tela inicial**.
