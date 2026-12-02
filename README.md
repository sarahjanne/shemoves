# SHEMOVES

App de treino para o celular: exercícios do PDF, vídeos do YouTube, marcação de séries, cargas por semana e cronômetro de descanso.

## Estrutura

```
meus-treinos/
├── index.html        → a página (quase nunca precisa mexer)
├── css/style.css     → cores, fontes e visual
├── js/treinos.js     → OS TREINOS: é aqui que você acrescenta coisas
└── js/app.js         → a lógica do app (séries, cargas, cronômetro)
```

## Abrir no VS Code

1. Descompacte o .zip.
2. No VS Code: **Arquivo → Abrir Pasta…** e escolha `meus-treinos`.
3. Instale a extensão **Live Server** (o VS Code vai sugerir).
4. Clique com o botão direito em `index.html` → **Open with Live Server**.
   O app abre no navegador e atualiza sozinho sempre que você salvar um arquivo.

Também funciona dando dois cliques no `index.html`, mas sem a atualização automática.

## Acrescentar um treino novo (ex.: A1)

1. Abra `js/treinos.js`.
2. No final tem um bloco **MODELO** comentado. Copie, cole antes do `};` final e tire o `/*` e o `*/`.
3. Troque a chave (`A1`), o título e os exercícios.
4. Salve. Cada treino vira um "Dia" na barra do topo, na ordem em que aparece no arquivo (hoje: C1, B2, A2, C2). A semana (1 a 6) é a mesma para todos os treinos.

### Campos de cada exercício

| Campo | O que é | Obrigatório |
|---|---|---|
| `id` | nome curto e único dentro do treino (`agach`, `leg`) | sim |
| `nome` | nome do exercício | sim |
| `volume` | ex.: `'3 séries'` | não |
| `cadencia` | ex.: `'Descer em 3 s · subir em 1 s'` | não |
| `descansoTxt` | texto do descanso mostrado | não |
| `descanso` | segundos do cronômetro (`0` = sem cronômetro) | sim |
| `obs` | instruções do PDF | não |
| `conjugado: true` | mostra a etiqueta "Conjugado" | não |
| `semCarga: true` | esconde o campo de kg (abdome, prancha, mobilidade) | não |
| `videos` | lista `[['Nome do botão', yt('ID')]]` | não |
| `series` | `repetir(3, '10–12 repetições')` ou uma lista de `{ t: 'texto', s: 'detalhe' }` | sim |

### Pegar o ID do vídeo do YouTube

- `https://youtu.be/Ta7Rg1b0bUM?si=...` → ID é `Ta7Rg1b0bUM` → use `yt('Ta7Rg1b0bUM')`
- `https://youtube.com/shorts/i--hmnIMxYw?si=...` → use `shorts('i--hmnIMxYw')`

## Cuidados

- **Não mude o `id`** de um exercício que você já usou: as cargas salvas estão ligadas a ele.
- Cargas e séries ficam salvas no navegador (localStorage). Cada navegador/celular guarda os seus.
- Se a página ficar em branco depois de uma edição, abra o console do navegador (F12): quase sempre é uma vírgula ou chave `}` faltando em `treinos.js`.

## Colocar no celular

Para usar no celular sem computador ligado, dá para publicar a pasta de graça no **GitHub Pages** ou no **Netlify Drop** (arrastar a pasta em app.netlify.com/drop) e depois "Adicionar à tela inicial".
