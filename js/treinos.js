/* =========================================================
   DADOS DOS TREINOS
   Para adicionar um treino novo, copie o bloco do B2 inteiro,
   cole abaixo dele e troque a chave (ex.: A1) e os conteúdos.
   Veja o README.md para o passo a passo.
   ========================================================= */

// Atalhos para montar links do YouTube a partir do ID do vídeo
const yt = id => 'https://youtu.be/' + id;               // vídeos normais
const shorts = id => 'https://youtube.com/shorts/' + id; // shorts

// repetir(3, '10–12 repetições') cria 3 séries iguais
const repetir = (n, texto, obs) => Array.from({ length: n }, () => ({ t: texto, s: obs || '' }));

const TREINOS = {

  C1: {
    titulo: 'Treino C1',
    subtitulo: 'Glúteos e Posterior',
    eyebrow: 'SHE PRO · Hipertrofia · Ciclo de 6 semanas',
    semanas: 6,
    orientacoes: [
      'Ênfase em glúteos e cadeia posterior. Técnicas avançadas só onde indicado.',
      'Mantenha a cadência e os tempos de descanso.',
      'Progrida a carga ao longo das semanas.',
      'Descanse pelo menos 1 dia antes de repetir este treino e não o faça em dias seguidos.',
      'Sequência pensada para priorizar padrões dominantes de quadril.',
      'Nível intermediário/avançado. Se não for o seu caso, comece pelo iniciante.'
    ],
    blocos: [
      { nome: 'Mobilidade', sub: 'pré-treino', exercicios: [
        { id: 'mob', nome: 'Mobilidade ativa de quadril, lombar e posteriores',
          volume: '1 série', tempo: '5 a 8 minutos', descanso: 0, semCarga: true,
          obs: 'Foco em abertura de quadril, inclinação pélvica e alongamento dinâmico dos posteriores.',
          videos: [['Mobilidade', yt('n1Bqn5BP6Dc')]],
          series: repetir(1, '5 a 8 min') }
      ]},
      { nome: 'Ativação', exercicios: [
        { id: 'clam', nome: 'Clamshell',
          volume: '2 séries', cadencia: 'Lenta, para ativar e aquecer bem a musculatura', descansoTxt: '30 s entre uma perna e outra', descanso: 30, semCarga: true,
          obs: 'A ideia é ativar e trazer conexão mente-músculo.',
          videos: [['Clamshell', yt('wbGKOqDIojQ')]],
          series: repetir(2, '12–15 de cada lado') },
        { id: 'bd', nome: 'Bom dia',
          volume: '2 séries', cadencia: 'Descer em 3 s · subir em 2 s', descansoTxt: '40 s a 1 min', descanso: 40,
          obs: 'Preparar o padrão de hinge para o treino principal.',
          videos: [['Bom dia', yt('FamM7UjsNJ4')]],
          series: repetir(2, '15–20 repetições') }
      ]},
      { nome: 'Treino principal', exercicios: [
        { id: 'sumo', nome: 'Levantamento terra sumô',
          volume: '4 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '1 min e meio a 3 min', descanso: 90,
          obs: 'Ênfase em carga, execução e progressão de força. Busque uma carga desafiadora para a zona de repetição.',
          videos: [['Terra sumô', yt('N8DE5R8U3os')]],
          series: repetir(4, '6–8 repetições', 'Cargas altas') },
        { id: 'bulg', nome: 'Afundo búlgaro com halteres',
          volume: '3 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '~60 s entre pernas · ~90–120 s ao final da série', descanso: 90,
          obs: 'Amplitude confortável e controle total. Aumente a carga com o passar das séries.',
          videos: [['Afundo búlgaro', shorts('9jzTWQDfvQY')]],
          series: [{ t: '8–10 por perna', s: '' }, { t: '6–8 por perna', s: '' }, { t: '8 por perna', s: '' }] },
        { id: 'stu', nome: 'Stiff unilateral',
          volume: '3 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '1 a 2 min (descanse também entre as pernas)', descanso: 60,
          obs: 'Experimente primeiro a forma 1. Sentindo segurança, passe para a forma 2.',
          videos: [['Forma 1', yt('rIQcJL8N_i4')], ['Forma 2', shorts('xFS9A3PHV0A')]],
          series: repetir(3, '8–10 por perna') },
        { id: 'ext', nome: 'Extensão de quadril com perna semiflexionada e tronco deitado',
          volume: '3 séries', cadencia: 'Subir em 2 s · segurar 1 s · descer em 3 s', descansoTxt: '1 min entre as pernas', descanso: 60,
          obs: 'Congele o joelho semiflexionado. Suba a perna levando o calcanhar para cima.',
          videos: [['Extensão de quadril', yt('wCJJv_YOkIY')]],
          series: repetir(3, '8–10 por perna') },
        { id: 'flex', nome: 'Cadeira flexora',
          volume: '3 séries', cadencia: 'Empurrar para baixo em 2 s · segurar a volta', descansoTxt: '1 a 2 min', descanso: 60,
          obs: 'Controle total do movimento, tronco reto. Faça 5 repetições pesadas, diminua a carga e faça mais 10. O PDF indica "Volume: 4 séries", mas a tabela diz 3 séries nessa dinâmica.',
          videos: [['Cadeira flexora', shorts('9bXfoRHgPzw')]],
          series: repetir(3, '5 pesadas + 10 leves', 'Reduza a carga após as 5 primeiras') },
        { id: 'abd', nome: 'Cadeira abdutora',
          volume: '4 séries', cadencia: 'Abrir em 2 s · fechar em 3 s', descansoTxt: '1 a 2 min', descanso: 60,
          obs: 'Tronco mais reto; pode desencostar levemente do banco, mas não incline para a frente. O PDF indica "Volume: 3 séries", mas a tabela soma 4 (2×10 + 2×8).',
          videos: [['Cadeira abdutora', yt('qrvPELxf7zw')]],
          series: [...repetir(2, '10 repetições'), ...repetir(2, '8 repetições', 'Mais pesadas')] }
      ]}
    ]
  },

  B2: {
    titulo: 'Treino B2',
    subtitulo: 'Costas + Bíceps + Abdome',
    eyebrow: 'SHE PRO · Hipertrofia · Ciclo de 6 semanas',
    semanas: 6,
    orientacoes: [
      'Ênfase em costas e bíceps. Técnicas avançadas só onde indicado.',
      'Mantenha a cadência e os tempos de descanso.',
      'Progrida a carga ao longo das semanas.',
      'Descanse pelo menos 1 dia antes de repetir este treino.',
      'Nível intermediário/avançado. Se não for o seu caso, comece pelo iniciante.'
    ],
    blocos: [
      { nome: 'Mobilidade', sub: 'pré-treino', exercicios: [
        { id: 'mob', nome: 'Mobilidade ativa de ombros, escápulas e coluna torácica',
          volume: '1 série', tempo: '3 a 5 minutos', descanso: 0, semCarga: true,
          videos: [['Vídeo 1', shorts('nBxY52i1oAQ')], ['Vídeo 2', yt('-R3AvHQqU-M')]],
          series: repetir(1, '3 a 5 min') }
      ]},
      { nome: 'Ativação', exercicios: [
        { id: 'fp', nome: 'Face pull leve + Rosca direta leve', conjugado: true,
          volume: '2 séries', cadencia: 'Controlada', descansoTxt: '~45 s após o combo', descanso: 45,
          obs: 'Carga leve, foco em postura e ativação escapular.',
          videos: [['Face pull', yt('vsOBhQUFogA')], ['Rosca direta', yt('Y_osQyCHn4E')]],
          series: repetir(2, 'Face pull 12–15 · Rosca 12') },
        { id: 'pp', nome: 'Pallof press + Dead bug', conjugado: true,
          volume: '2 séries', descansoTxt: '~45 s após o combo', descanso: 45,
          obs: 'Estabilidade de core antes do treino principal.',
          videos: [['Pallof press', shorts('i--hmnIMxYw')], ['Dead bug', yt('vnrB4XqYlho')]],
          series: repetir(2, '10–12 repetições') }
      ]},
      { nome: 'Treino principal', exercicios: [
        { id: 'pux', nome: 'Puxada na frente (pegada aberta ou média)',
          volume: '4 séries', cadencia: 'Puxar em 2 s · subir em 3 s', descansoTxt: '~90 s', descanso: 90,
          obs: 'Inicie o movimento pelas escápulas. Última série com back-off (~20% menos carga).',
          videos: [['Puxada na frente', yt('Ta7Rg1b0bUM')]],
          series: [...repetir(3, '8–10 repetições'), { t: '8–10 repetições', s: 'Back-off: ~20% menos carga' }] },
        { id: 'ser', nome: 'Serrote com halter',
          volume: '3 séries', cadencia: 'Puxar em 2 s · descer em 3 s', descansoTxt: '~60 s entre lados', descanso: 60,
          obs: 'Evite rotação do tronco. Controle total do movimento.',
          videos: [['Serrote', yt('yHYgXBQp0qM')]],
          series: repetir(3, '10–12 por lado') },
        { id: 'cri', nome: 'Crucifixo inverso (máquina ou halteres)',
          volume: '3 séries', cadencia: 'Abrir em 2 s · fechar em 3 s', descansoTxt: '~75 s', descanso: 75,
          obs: 'Foco em controle escapular e estabilidade dos ombros.',
          videos: [['Crucifixo inverso', yt('EYNSM0ef_5w')]],
          series: repetir(3, '10–12 repetições') },
        { id: 'rw', nome: 'Rosca direta barra W',
          volume: '3 séries', cadencia: 'Subir em 2 s · descer em 3 s', descansoTxt: '~60 s', descanso: 60,
          obs: 'Última série com rest-pause leve.',
          videos: [['Rosca barra W', yt('T-xIPp7gRww')]],
          series: [...repetir(2, '8–10 repetições'), { t: 'Rest-pause', s: '8–10 reps, 20 s de pausa, + 12' }] },
        { id: 'pd', nome: 'Pull down + Rosca alternada inclinada', conjugado: true,
          volume: '3 séries', cadencia: 'Controlada', descansoTxt: '~60 s', descanso: 60,
          obs: 'Amplitude máxima e controle excêntrico.',
          videos: [['Pull down', yt('bkrpMKbteBI')], ['Rosca alternada inclinada', yt('afGJzFQwzKY')]],
          series: repetir(3, '10–12 repetições') }
      ]},
      { nome: 'Abdome', exercicios: [
        { id: 'inf', nome: 'Abdominal infra suspenso + Abdominal infra solo', conjugado: true,
          volume: '3 séries', descansoTxt: '~45 s após o combo', descanso: 45, semCarga: true,
          obs: 'Mantenha o quadril estável e o abdome ativo.',
          videos: [['Infra suspenso', yt('U63XdWh0Kl4')], ['Infra solo', yt('Q_mn14gBVR0')]],
          series: repetir(3, 'Suspenso 10–12 · Solo 15') },
        { id: 'pl', nome: 'Prancha lateral',
          volume: '3 séries', descansoTxt: '60 s', descanso: 60, semCarga: true,
          obs: 'Mantenha o quadril estável e o abdome ativo. O título no PDF diz 50 s; a tabela indica 30–40 s.',
          videos: [['Prancha lateral', yt('FypGAEo9uZo')]],
          series: repetir(3, '30–40 segundos') }
      ]}
    ]
  },

  A2: {
    titulo: 'Treino A2',
    subtitulo: 'Inferiores · Quadríceps',
    eyebrow: 'SHE PRO · Hipertrofia · Ciclo de 6 semanas',
    semanas: 6,
    orientacoes: [
      'Ênfase total em quadríceps. Técnicas avançadas só onde indicado.',
      'Mantenha a cadência e os tempos de descanso.',
      'Progrida a carga ao longo das semanas.',
      'Descanse pelo menos 1 dia antes de repetir este treino e não o faça em dias seguidos.',
      'Complete com alongamentos e cardio dos módulos extras da plataforma.',
      'Nível intermediário/avançado. Se não for o seu caso, comece pelo iniciante.'
    ],
    blocos: [
      { nome: 'Mobilidade', sub: 'pré-treino', exercicios: [
        { id: 'mob', nome: 'Mobilidade ativa de joelhos, quadril e tornozelos',
          volume: '1 a 2 voltas', tempo: '3 a 5 minutos', descanso: 0, semCarga: true,
          obs: 'Priorize tornozelos e joelhos para ter melhor amplitude nos padrões dominantes de joelho.',
          videos: [['Mobilidade', yt('n1Bqn5BP6Dc')]],
          series: repetir(1, '3 a 5 min') }
      ]},
      { nome: 'Ativação', sub: 'conjugada', exercicios: [
        { id: 'fqg', nome: 'Flexão de quadril com caneleira + Agachamento frontal com halter (Goblet)', conjugado: true,
          volume: '2 séries', cadencia: 'Flexão: subir em 2 s · descer em 3 s. Goblet: descer em 3 s · subir em 2 s', descansoTxt: '45 s após o combo', descanso: 45,
          obs: 'Faça os dois exercícios sem descanso entre eles. Carga leve, foco em ativação e controle, sem chegar perto da falha.',
          videos: [['Flexão de quadril', yt('2Qhr4wIQhsg')], ['Goblet', yt('A-79G7eeK24')]],
          series: repetir(2, 'Flexão 15 · Goblet 10') }
      ]},
      { nome: 'Treino principal', exercicios: [
        { id: 'smith', nome: 'Agachamento no Smith com calcanhares elevados e pés unidos',
          volume: '3 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '1 a 3 min', descanso: 60,
          obs: 'Calcanhares elevados para mais conforto e ênfase em quadríceps. Use bastante carga e chegue com esforço na zona de repetição. O PDF indica "Volume: 4 séries", mas a tabela diz 3 séries de 8–10.',
          videos: [['Agachamento no Smith', yt('I6HwJ9sKQIM')]],
          series: repetir(3, '8–10 repetições') },
        { id: 'coss', nome: 'Cossack squat',
          volume: '3 séries', descansoTxt: '1 a 3 min', descanso: 60,
          obs: 'Controle total da descida. A ideia é trazer bastante intensidade para a parte interna das coxas.',
          videos: [['Cossack squat', yt('1ZKhLfTOQbg')]],
          series: repetir(3, '10–12 repetições') },
        { id: 'avan', nome: 'Avanço',
          volume: '3 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '~60 s entre pernas · ~90–120 s após as duas', descanso: 90,
          obs: 'Amplitude máxima com controle, tronco mais vertical e estável. Faça uma perna, descanse, faça a outra e depois descanse mais antes de recomeçar.',
          videos: [['Avanço', shorts('Dg7i_na2EB8')]],
          series: repetir(3, '6–8 por perna') },
        { id: 'leg', nome: 'Leg press horizontal ou 45°',
          volume: '4 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '1 min e meio a 3 min', descanso: 90,
          obs: 'Busque carga alta e chegue até a zona de repetição. Sugestão: 8 repetições nas primeiras séries e 6 nas últimas, subindo a carga.',
          videos: [['Leg press', yt('b0ptVGJH82g')]],
          series: [...repetir(2, '8 repetições'), ...repetir(2, '6 repetições', 'Mais carga')] },
        { id: 'extn', nome: 'Cadeira extensora (principal)',
          volume: '3 séries', cadencia: 'Subir em 2 s · descer em 3 s', descansoTxt: '1 min e meio', descanso: 90,
          obs: 'Movimento limpo e contínuo. Drop set simples em todas as séries: 5 repetições pesadas, uma queda de carga e mais 10.',
          videos: [['Cadeira extensora', yt('lEtX1T2_umY')]],
          series: repetir(3, '5 pesadas + 10 leves', 'Drop set: 1 queda de carga') },
        { id: 'adut', nome: 'Cadeira adutora',
          volume: '3 séries', descansoTxt: '~60 s (não indicado no PDF)', descanso: 60,
          obs: 'Amplitude máxima que seja confortável para a parte interna da coxa. O PDF indica "Volume: 4 séries", mas a tabela diz 3 séries de 10–12.',
          videos: [['Cadeira adutora', yt('hGUuhnIpfjQ')]],
          series: repetir(3, '10–12 repetições') }
      ]}
    ]
  },

  C2: {
    titulo: 'Treino C2',
    subtitulo: 'Glúteos',
    eyebrow: 'SHE PRO · Hipertrofia · Ciclo de 6 semanas',
    semanas: 6,
    orientacoes: [
      'Ênfase máxima em glúteos, priorizados desde o primeiro exercício.',
      'Técnicas avançadas só onde indicado.',
      'Mantenha a cadência e os tempos de descanso.',
      'Progrida a carga ao longo das semanas.',
      'Descanse pelo menos 1 dia antes de repetir este treino e não o faça em dias seguidos.',
      'Nível intermediário/avançado. Se não for o seu caso, comece pelo iniciante.'
    ],
    blocos: [
      { nome: 'Mobilidade', sub: 'pré-treino', exercicios: [
        { id: 'mob', nome: 'Mobilidade ativa de quadril e lombar',
          volume: '1 a 2 voltas', tempo: '5 a 8 minutos', descanso: 0, semCarga: true,
          obs: 'Foco em abertura de quadril e inclinação pélvica para recrutar melhor os glúteos.',
          videos: [['Mobilidade', yt('n1Bqn5BP6Dc')]],
          series: repetir(1, '5 a 8 min') }
      ]},
      { nome: 'Ativação', exercicios: [
        { id: 'fqd', nome: 'Flexão de quadril deitada de lado com abdução em isometria',
          volume: '2 séries', cadencia: 'Dobrar e esticar em 4 s', descansoTxt: '40 s a 1 min entre as pernas', descanso: 40,
          obs: 'Carga leve. Foco total em ativação e conexão com o movimento.',
          videos: [['Flexão de quadril', yt('frqh4jetK78')]],
          series: repetir(2, '12 por perna') },
        { id: 'abd', nome: 'Cadeira abdutora',
          volume: '4 séries', cadencia: 'Abrir em 2 s · fechar em 3 s', descansoTxt: '1 min', descanso: 60,
          obs: 'Progrida a carga a cada série. Nas duas últimas, pode inclinar o tronco à frente para conseguir mais carga.',
          videos: [['Cadeira abdutora', yt('qrvPELxf7zw')]],
          series: [{ t: '15 repetições', s: '' }, { t: '12 repetições', s: '' }, { t: '10 repetições', s: 'Pode inclinar o tronco' }, { t: '8 repetições', s: 'Pode inclinar o tronco' }] }
      ]},
      { nome: 'Treino principal', exercicios: [
        { id: 'elev', nome: 'Elevação pélvica com barra',
          volume: '4 séries', cadencia: 'Segurar a descida em 4 s', descansoTxt: '1 min e meio a 3 min', descanso: 90,
          obs: 'Carga alta e cadência controlada. Faça uma "concha" com o glúteo para ativar ainda mais.',
          videos: [['Elevação pélvica', yt('kkOEf9wGoYA')]],
          series: repetir(4, '6–8 repetições') },
        { id: 'af2', nome: 'Afundo com 2 steps',
          volume: '3 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '~60 s entre pernas · ~90–120 s ao final da série', descanso: 90,
          obs: 'Amplitude confortável e controle total. Incline levemente o tronco na diagonal para ativar mais o glúteo.',
          videos: [['Afundo com 2 steps', shorts('fF6HiJrDOsk')]],
          series: repetir(3, '8–10 por perna') },
        { id: 'stsu', nome: 'Stiff sumô',
          volume: '4 séries', cadencia: 'Descer em 3 s · subir em 1–2 s', descansoTxt: '1 min e meio a 2 min e meio', descanso: 90,
          obs: 'Base mais aberta e pés levemente apontados para fora. Controle total da fase excêntrica. A tabela do PDF diz 3 séries, mas o volume e as cargas indicam 4.',
          videos: [['Stiff sumô', yt('dhU9E0oJ70k')]],
          series: repetir(4, '6–8 repetições') },
        { id: 'coice', nome: 'Coice na polia',
          volume: '4 séries', cadencia: 'Chutar em 2 s · segurar a volta em 4 s', descansoTxt: '1 min e meio a 2 min e meio', descanso: 90,
          obs: 'As 4 séries seguem a mesma dinâmica: 10 repetições com o tronco inclinado à frente e, sem descanso, mais 10 com o tronco encostado no banco. Pode reduzir a carga se precisar. A tabela do PDF diz "3 séries de 8 a 10".',
          videos: [['Coice na polia', shorts('km4ujZDoF1A')]],
          series: repetir(4, '10 inclinado + 10 encostado', 'Sem descanso entre as posições') },
        { id: 'abdp', nome: 'Abdução de quadril na polia',
          volume: '3 séries', cadencia: 'Abrir em 2 s · fechar em 3 s', descansoTxt: '~45–60 s entre pernas · 90–120 s entre séries', descanso: 90,
          obs: 'Movimento lateralizado na polia.',
          videos: [['Abdução na polia', yt('NBdJ3Q1x9ZA')]],
          series: repetir(3, '8–10 por perna') }
      ]}
    ]
  },

  /* ---------- MODELO: descomente e preencha para um treino novo ----------
  A1: {
    titulo: 'Treino A1',
    subtitulo: 'Inferiores Completo',
    eyebrow: 'SHE PRO · Hipertrofia · Ciclo de 6 semanas',
    semanas: 6,
    orientacoes: ['...'],
    blocos: [
      { nome: 'Treino principal', exercicios: [
        { id: 'agach',                         // único dentro do treino
          nome: 'Agachamento livre',
          volume: '4 séries',
          cadencia: 'Descer em 3 s · subir em 1 s', // opcional
          descansoTxt: '~90 s',                 // texto mostrado
          descanso: 90,                         // segundos do cronômetro (0 = sem cronômetro)
          obs: 'Instruções do PDF',             // opcional
          videos: [['Agachamento', yt('ID_DO_VIDEO')]],
          series: repetir(4, '8–10 repetições') }
      ]}
    ]
  },
  ------------------------------------------------------------------------ */

};
