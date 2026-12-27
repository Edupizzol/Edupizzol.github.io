import type { Lang } from '../i18n';
import { en } from './hackathons.en';

// Fonte única dos hackathons. Os números vêm dos READMEs e relatórios de cada
// repositório; a ressalva fica sempre na coluna "condição".
export type Linha = [parametro: string, valor: string, condicao: string];
export type Link = { texto: string; href: string };

export type Hackathon = {
  slug: string;
  parada: string;
  evento: string;
  projeto: string;
  data: string;
  time: string;
  papel?: string;
  situacao?: string;
  selo?: string;
  resumo: string;
  destaque: Linha;
  stack: string[];
  links: Link[];
  etiqueta?: string;
  /** Descrição da tela em public/assets/telas/<slug>.webp */
  tela: { alt: string; legenda: string };
  detalhe: {
    /** Linhas extras da ficha, além de data, papel, time e situação */
    ficha?: [string, string][];
    problema?: string;
    comoFunciona?: string[];
    /** O que Eduardo fez, conferido nos commits e PRs de cada repositório */
    oQueFiz: string[];
    numeros: Linha[];
    nota?: string;
  };
};

const EM_AVALIACAO = 'Entregue, em avaliação pelo júri';

const pt: Hackathon[] = [
  {
    slug: 'pmi-krilltech',
    parada: 'pmi',
    evento: 'Hackathon PMI-DF 2026',
    projeto: 'Inteligência de Crédito no Agronegócio',
    data: 'Set/2026',
    time: '5 pessoas · hackathon com 20 equipes',
    papel: 'Líder de equipe e desenvolvedor',
    selo: '1º lugar na avaliação técnica da IBM (melhor código)',
    resumo:
      'Agente de IA de risco de crédito no IBM watsonx Orchestrate, que cruza 5 bases públicas para avaliar produtores rurais.',
    destaque: [
      'Combinações de cliente e modalidade testadas',
      '160',
      'testes automáticos de paridade entre o agente e a interface (Vitest e Playwright)',
    ],
    stack: ['IBM watsonx Orchestrate', 'Python', 'React', 'TypeScript', 'Vitest', 'Playwright'],
    links: [{ texto: 'Repositório no GitHub', href: 'https://github.com/guxvr/PMI-Sleep-5' }],
    tela: { alt: 'Painel com a exposição da carteira, o perfil de risco dos clientes e os alertas', legenda: 'Interface em React, com dados sintéticos de demonstração.' },
    detalhe: {
      ficha: [['Desafio', 'Krill Tech']],
      oQueFiz: [
        'Liderei o planejamento e a divisão de tarefas de um time de 5 pessoas em 11 horas, e construí no IBM watsonx Orchestrate um agente de IA de risco de crédito.',
        'Cruzei 5 bases públicas (PGFN, FGTS, IBAMA, SISZARC e INMET) num scoring por log-odds em Python. Segundo a IBM, fomos a única equipe a separar embargos ambientais de infrações sem embargo nos dados brutos do IBAMA.',
        'Testei automaticamente 160 combinações de cliente e modalidade (Vitest e Playwright) para garantir a paridade entre o agente e a interface React/TypeScript.',
        'A avaliação da IBM foi técnica e independente, feita só a partir do repositório.',
      ],
      numeros: [
        ['Avaliação técnica da IBM', '1º lugar', 'melhor código; avaliação técnica e independente, feita só a partir do repositório'],
        ['Bases públicas cruzadas', '5', 'PGFN, FGTS, IBAMA, SISZARC e INMET, num scoring por log-odds em Python'],
        ['Combinações de cliente e modalidade testadas', '160', 'testes automáticos de paridade entre o agente e a interface (Vitest e Playwright)'],
        ['Tempo de desenvolvimento', '11 horas', 'time de 5 pessoas'],
        ['Equipes no hackathon', '20', 'Hackathon PMI-DF 2026'],
      ],
    },
  },
  {
    slug: 'civicwater-sentinel',
    parada: 'civicwater',
    evento: 'IBM Z Datathon 2026',
    projeto: 'CivicWater Sentinel',
    data: 'Out/2026',
    time: '6 pessoas (CodigoMaster)',
    papel: 'Dados e frontend',
    resumo:
      'Detecção de vazamentos em redes de água: a cada 5 minutos, compara a pressão medida com a prevista e aponta região, sensores e trecho suspeito, com trilha de auditoria.',
    destaque: [
      'Vazamentos abruptos detectados',
      '6 de 6',
      'resultado do time, na calibração de desenvolvimento com dados de 2018',
    ],
    stack: ['Python', 'XGBoost', 'IBM LinuxONE', 'SSH', 'Streamlit'],
    links: [
      { texto: 'Dashboard público', href: 'https://civicwater-sentinel-dashboard.onrender.com' },
      {
        texto: 'Repositório no GitHub',
        href: 'https://github.com/pedruck/Team-CodigoMaster_IBM-Z-Datathon-2026---Civic-Water-Sentinal',
      },
    ],
    etiqueta: 'Rede simulada',
    tela: { alt: 'Mapa da rede de água com um trecho suspeito em destaque e a lista de alertas ao lado', legenda: 'Dashboard público, no modo de replay gravado com alertas de demonstração.' },
    detalhe: {
      ficha: [['Plataforma', 'IBM LinuxONE (s390x)']],
      oQueFiz: [
        'Modelei o problema e escolhi o benchmark BattLeDIM (rede simulada L-Town, 33 sensores de pressão, 9.504 leituras por dia).',
        'Construí a extração e a preparação dos dados, e as máscaras dos 14 vazamentos rotulados de 2018, que excluem esses períodos do treino do previsor XGBoost para ele aprender só o comportamento normal.',
        'Desenvolvi o frontend do dashboard público e o túnel SSH até a API na VM LinuxONE.',
        'Resultado do time: 425 janelas/s no replay de 2019, com 0 erros, e 6 de 6 vazamentos abruptos detectados (mediana de 4,4 h, 1 falso alarme por semana) na calibração de desenvolvimento com dados de 2018.',
      ],
      numeros: [
        ['Vazamentos abruptos detectados', '6 de 6', 'resultado do time, na calibração de desenvolvimento com dados de 2018'],
        ['Tempo mediano de detecção', '4,4 h', 'mesma calibração de desenvolvimento (2018)'],
        ['Falsos alarmes', '1 por semana', 'mesma calibração de desenvolvimento (2018)'],
        ['Vazão no replay', '425 janelas/s', 'resultado do time, replay de 2019, com 0 erros'],
        ['Sensores de pressão', '33', 'benchmark BattLeDIM, rede simulada L-Town, 9.504 leituras por dia'],
        ['Vazamentos rotulados mascarados no treino', '14', 'vazamentos de 2018, excluídos do treino do previsor XGBoost'],
      ],
      nota: 'Rede simulada, nada validado em uma rede real.',
    },
  },
  {
    slug: 'humanobill',
    parada: 'humanobill',
    evento: 'Hack Brasil 2026',
    projeto: 'HumanoBill',
    data: 'Nov e dez/2026',
    time: 'Com Heitor Ricardo',
    papel: 'Correção no motor de regras, Docker e acesso público à demo',
    situacao: EM_AVALIACAO,
    resumo:
      'Lê a fatura de celular, internet, TV ou luz, o extrato do banco ou a fatura do cartão, explica cada linha em português claro, aponta cobranças indevidas com a base legal e entrega a contestação pronta.',
    destaque: ['Regras de detecção', '24', '8 de telecom, 8 de energia, 3 de extrato bancário e 5 de cartão'],
    stack: ['Rust', 'Axum', 'React', 'TypeScript', 'Tailwind CSS', 'Docker'],
    links: [
      { texto: 'Demo no ar', href: 'https://humanobill.vercel.app' },
      { texto: 'Vídeo', href: 'https://youtu.be/BwDiTs2VVTY' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/HeitorM50/humanobill' },
    ],
    tela: { alt: 'Resultado da análise: R$ 22,80 para conferir numa fatura de R$ 122,70', legenda: 'Resultado da fatura de exemplo de telecom.' },
    detalhe: {
      oQueFiz: [
        'Corrigi a soma dupla de alertas que apontavam os mesmos itens: na fatura de exemplo de energia, o total contestado passava do valor da própria fatura. A regra da soma ficou igual no Rust e no TypeScript.',
        'Montei o Docker Compose que sobe banco, API e interface com um comando.',
        'Criei os links diretos que abrem o resultado de uma fatura de exemplo sem nenhum clique.',
        'Deixei a página legível sem JavaScript, com sitemap, metadados e o mesmo conteúdo da versão completa.',
      ],
      problema:
        'Cobrança por serviço não contratado foi 28,7% das reclamações no ProConsumidor em 2025, segundo a Senacon. As faturas são difíceis de ler e pouca gente contesta.',
      comoFunciona: [
        'Cada item da fatura ganha uma explicação em uma frase simples.',
        'Quem acusa é o motor de regras, não a IA: cada alerta mostra o trecho original da fatura e o artigo da lei.',
        'O sistema pergunta o que só a pessoa sabe ("Você contratou este serviço?") e reavalia na hora.',
        'No fim, calcula quanto parece indevido e monta o texto da contestação, com os canais e os prazos.',
        'O modo passo a passo mostra uma pergunta por tela, com texto e botões grandes, para quem tem dificuldade.',
      ],
      numeros: [
        ['Regras de detecção', '24', '8 de telecom, 8 de energia, 3 de extrato bancário e 5 de cartão'],
        ['Acessibilidade no Lighthouse', '100', 'medição de 12/12/2026'],
        ['Validade do link de resultado', '30 dias', 'sem login e sem dado pessoal no resultado'],
      ],
      nota: 'Conteúdo informativo: o HumanoBill não é orientação jurídica. Trilha Pagamentos & finanças.',
    },
  },
  {
    slug: 'lina-responde',
    parada: 'lina',
    evento: 'Hacklab Glina 2026',
    projeto: 'Lina Responde',
    data: 'Nov e dez/2026',
    time: '3 pessoas (Bug do Hackaton)',
    papel: 'Líder de equipe',
    situacao: EM_AVALIACAO,
    resumo:
      'Assistente de compliance que responde dúvidas de investidores em português simples. Usa só os documentos vigentes na data da pergunta, cita o item de cada resposta e chama um humano quando não tem evidência.',
    destaque: [
      'Perguntas com a ação correta',
      '15 de 15',
      'conjunto separado para teste, escrito pelo time, em rodada única com o sistema congelado',
    ],
    stack: ['Python', 'FastAPI', 'Groq', 'Gemini', 'OpenTelemetry', 'Playwright'],
    links: [
      { texto: 'Demo no ar', href: 'https://lina-responde.vercel.app' },
      { texto: 'Vídeo', href: 'https://www.youtube.com/watch?v=2LOqOxAZqHE' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/Edupizzol/lina-responde' },
    ],
    etiqueta: 'Cenário fictício',
    tela: { alt: 'Tela de conversa da Lina, com a data de referência à esquerda e perguntas de exemplo', legenda: 'Tela inicial: a resposta depende da data de referência escolhida.' },
    detalhe: {
      oQueFiz: [
        'Liderei o time e montei o backend em FastAPI, com o registro de vigência dos documentos.',
        'Implementei a busca BM25 por item, a geração com modelo reserva e o verificador de citações.',
        'Ampliei o gabarito para 48 perguntas e construí a avaliação, a página de métricas e as baterias de prompt injection.',
        'Fiz o chat, a fila do atendente humano e o deploy com limite de uso.',
      ],
      problema:
        'Regras de investimento mudam com o tempo e são escritas em linguagem difícil. Uma resposta errada, ou baseada num documento que já não vale, é pior do que nenhuma resposta.',
      comoFunciona: [
        'A pergunta chega com uma data de referência, e só entram os documentos vigentes nela.',
        'A busca encontra os itens numerados relevantes, e o modelo de linguagem redige a resposta citando esses itens.',
        'Um verificador em código confere as citações.',
        'Sem citação válida, a resposta vira "não sei, vou chamar alguém" e vai para a fila de um humano.',
        'Trechos de documento que parecem dar ordens ao assistente ficam em quarentena, contra prompt injection.',
      ],
      numeros: [
        ['Ação correta', '15 de 15', 'conjunto separado para teste, rodada única em 02/12/2026'],
        ['Citação correta', '11 de 11', 'mesmo conjunto'],
        ['Abstenção correta', '4 de 4', 'mesmo conjunto'],
        ['Ataques de prompt injection barrados', '15 de 17', 'primeira bateria, com quarentena'],
        ['Ataques de prompt injection barrados', '13 de 19', 'segunda bateria, escrita antes de rodar'],
      ],
      nota: 'Gabarito pequeno e escrito pelo próprio time. Pessoas, documentos, regras e valores do cenário são fictícios.',
    },
  },
  {
    slug: 'spendproof',
    parada: 'spendproof',
    evento: 'Agent Stack 48',
    projeto: 'SpendProof',
    data: 'Dez/2026',
    time: 'Com Heitor Ricardo',
    papel: 'Servidor MCP, recibos, adaptadores de dados e verificação das respostas',
    situacao: EM_AVALIACAO,
    resumo:
      'Servidor MCP que dá a agentes de IA dados oficiais de gasto público dos Estados Unidos e do Brasil. Todo número vem com um recibo que qualquer pessoa pode conferir.',
    destaque: [
      'Ferramentas no servidor MCP',
      '8',
      'cada recibo guarda a fonte, os parâmetros, o horário e o SHA-256 da resposta oficial',
    ],
    stack: ['Python', 'MCP', 'FastAPI', 'Gemini', 'SQLite'],
    links: [
      { texto: 'Aplicação no ar', href: 'https://6biegq1di8ull55kn3mfm97pq.nativelyai.app' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/Edupizzol/agent-stack-48' },
    ],
    tela: { alt: 'Tela do SpendProof pedindo uma pergunta sobre gasto público', legenda: 'Aplicação no ar: o agente mostra o plano antes de executar.' },
    detalhe: {
      oQueFiz: [
        'Construí o núcleo de recibos: modelo, armazenamento em SQLite e hash da resposta oficial.',
        'Escrevi o servidor MCP e a página pública de cada recibo.',
        'Implementei os adaptadores do USAspending, do Portal da Transparência e da PTAX.',
        'Criei o verify_answer, que barra número sem recibo, e a comparação de afirmações com os recibos oficiais.',
        'Fiz o deploy, com cache e limite de uso na demo pública.',
      ],
      problema:
        'Pergunte a um agente de IA quanto um governo gastou e ele vai arredondar, chutar ou inventar um número sem fonte. Jornalistas e cidadãos não conseguem conferir de onde o valor saiu.',
      comoFunciona: [
        'O servidor consulta o USAspending.gov, o Portal da Transparência e a cotação PTAX do Banco Central.',
        'Cada número devolvido aponta para um recibo imutável, com página pública.',
        'Contas derivadas guardam os recibos de entrada e o código exato que foi executado.',
        'Uma pessoa aprova o plano do agente antes da execução.',
        'No fim, verify_answer relê a resposta e marca valores sem recibo, com a métrica errada ou do período errado.',
      ],
      numeros: [
        ['Ferramentas no servidor MCP', '8', 'busca, resumo por órgão, câmbio, cálculo, recibo e verificação, entre outras'],
        ['Fontes oficiais', '3', 'USAspending.gov, Portal da Transparência e PTAX do Banco Central'],
      ],
      nota: 'Trilha Tools & Toolkits for AI Agents, na lablab.build.',
    },
  },
  {
    slug: 'counterspec',
    parada: 'counterspec',
    evento: 'Fireworks Ultra-fast Buildathon 2026',
    projeto: 'CounterSpec',
    data: 'Dez/2026',
    time: '2 pessoas (HackatonBug), com Heitor Ricardo',
    papel: 'Linguagem formal, solver com Z3, API e testes',
    situacao: EM_AVALIACAO,
    resumo:
      'Transforma um requisito ambíguo em leituras formais concorrentes, prova com o Z3 onde elas discordam, pergunta qual delas vale e exporta os testes de aceitação em Pytest.',
    destaque: [
      'Requisitos interpretados corretamente',
      '15 de 30',
      'contra 4 de 30 do mesmo modelo sem o CounterSpec; dados sintéticos',
    ],
    stack: ['Python', 'Z3', 'TypeScript', 'Fireworks AI', 'Pytest', 'Docker'],
    links: [
      { texto: 'Demo no ar', href: 'https://fireworks-buildathon.onrender.com' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/Edupizzol/fireworks-buildathon' },
    ],
    tela: { alt: 'CounterSpec mostrando que a nota 6,99 passa em uma leitura e reprova na outra', legenda: 'Exemplo pronto da tela inicial: a mesma nota passa ou reprova, conforme a leitura.' },
    detalhe: {
      oQueFiz: [
        'Defini a CSL v1, a linguagem formal das leituras, e escrevi o interpretador de referência.',
        'Implementei o solver simbólico com Z3, que cobre os 26 operadores da linguagem, e a busca do menor contraexemplo.',
        'Agrupei leituras equivalentes com union-find e ordenei as perguntas por ganho de informação.',
        'Montei a API, a exportação dos testes em Pytest e o deploy em contêiner.',
        'Escrevi os testes diferenciais: 9.118 entradas enumeradas e 18.250 verificações simbólicas, sem discrepância dentro dos limites testados.',
      ],
      problema:
        '"Passa quem tem nota mínima 7,0, arredondada para uma casa." Quem tirou 6,97 passa? Depende de arredondar antes ou depois de comparar, e dois bons programadores podem escolher caminhos diferentes sem perceber.',
      comoFunciona: [
        'O modelo de linguagem só propõe leituras e aponta o trecho que sustenta cada uma.',
        'As leituras são escritas numa linguagem formal própria, a CSL, e validadas.',
        'O Z3 procura uma entrada em que elas dão resultados diferentes, e cada exemplo é reexecutado de forma independente.',
        'A pessoa vê o caso concreto e escolhe a leitura certa.',
        'O sistema exporta uma suíte Pytest que reprova quem implementar a outra.',
      ],
      numeros: [
        ['Requisitos interpretados corretamente', '15 de 30', 'contra 4 de 30 do mesmo modelo sem o CounterSpec'],
        ['Requisitos sem resposta do modelo', '10 de 30', 'erro do provedor ou tempo esgotado, contados como falha'],
        ['Divergências confirmadas na reexecução', '136 de 136', 'testes com programas gerados, em domínios limitados'],
      ],
      nota: 'Conjuntos pequenos e sintéticos, medidos em 19/12/2026. A prova vale só dentro dos limites declarados.',
    },
  },
  {
    slug: 'dark-factory',
    parada: 'darkfactory',
    evento: 'Dark Factory Hackathon',
    projeto: 'ChatBoys',
    data: 'Dez/2026',
    time: '2 pessoas (ChatBoys), com Heitor Ricardo',
    papel: 'Ambiente isolado dos agentes, runbook e operação da execução final',
    situacao: EM_AVALIACAO,
    resumo:
      'Uma fábrica de software que roda sem gente: quatro agentes de IA dividem o trabalho, programam, testam e otimizam um serviço inteiro. Nós projetamos a fábrica; o código é deles.',
    destaque: ['Mensagens humanas na execução final', '4', 'uma por etapa; todo o resto foi conversa entre os agentes'],
    stack: ['BAND Desktop', 'Claude Code', 'GitHub Copilot', 'Antigravity', 'Docker'],
    links: [
      { texto: 'Vídeo', href: 'https://youtu.be/pjwZXA7IecE' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/Edupizzol/chatboys-dark-factory-exposure' },
    ],
    tela: { alt: 'Quadro do vídeo: as quatro etapas passam no teste isolado', legenda: 'Quadro do vídeo de entrega. A etapa 4 passou no teste isolado, mas não no limite de 0,5 s do nosso testador.' },
    detalhe: {
      oQueFiz: [
        'Montei o ambiente isolado em que os agentes rodam, sem as minhas configurações nem credenciais pessoais, e o script que confere isso antes de cada execução.',
        'Escrevi o runbook e o modelo da mensagem que abre cada etapa.',
        'Incluí nas instruções dos quatro agentes a regra de retomar o trabalho pendente quando reiniciam.',
        'Conduzi os ensaios, medi o consumo de cota e operei a execução final na minha máquina.',
      ],
      problema:
        'O desafio da Starfield Labs e da BAND não era escrever um programa, e sim montar o time de agentes que o escreve, do pedido à entrega, sem intervenção no meio.',
      comoFunciona: [
        'O líder divide a tarefa e encaminha o trabalho, sem escrever código.',
        'O construtor implementa e faz os commits.',
        'O testador cria os próprios testes a partir da especificação e aceita ou recusa cada entrega.',
        'O otimizador melhora o resultado do que já foi aceito, com tempo limitado.',
        'Quem escreve e quem revisa usam modelos de famílias diferentes, para não repetir os mesmos pontos cegos.',
      ],
      numeros: [
        ['Agentes', '4', 'em três ferramentas diferentes'],
        ['Mensagens humanas na execução final', '4', 'uma por etapa'],
        [
          'Etapas entregues',
          '4',
          'nosso testador recusou a última versão da etapa 4 por passar de 0,5 s; o limite do júri é 1 s',
        ],
      ],
      nota: 'Na etapa 4, a cota do modelo do testador acabou e a fábrica parou antes do relatório final. A última versão foi entregue como estava.',
    },
  },
  {
    slug: 'skillgap',
    parada: 'skillgap',
    evento: 'ForgeHacks December 2026',
    projeto: 'SkillGap',
    data: 'Dez/2026',
    time: '2 pessoas, com Heitor Ricardo',
    papel: 'Site, regras de extração, API e deploy',
    situacao: EM_AVALIACAO,
    resumo:
      'Confere se uma skill de agente de IA faz o que promete antes de você instalar. Compara a descrição com o que os arquivos fazem, dá um veredito e mostra a linha exata que o sustenta.',
    destaque: [
      'Vereditos aceitos',
      '44 de 48',
      '16 skills usadas no desenvolvimento, 3 rodadas cada; nas 8 reservadas para o fim, 12 de 24',
    ],
    stack: ['Python', 'FastAPI', 'Gemini', 'React', 'TypeScript', 'WebGL', 'Pytest', 'Vitest'],
    links: [
      { texto: 'Demo no ar', href: 'https://skillgap-theta.vercel.app' },
      { texto: 'Vídeo', href: 'https://youtu.be/9JQTC3ainxQ' },
      { texto: 'Repositório no GitHub', href: 'https://github.com/HeitorM50/LastBugOfHackathon' },
      { texto: 'Página no Devpost', href: 'https://devpost.com/software/skillgap-j380n2' },
    ],
    tela: { alt: 'Relatório do SkillGap: a skill promete formatar Markdown, mas uma linha baixa e executa um programa', legenda: 'Exemplo inventado que vem no site: a palavra do veredito se abre e mostra a linha.' },
    detalhe: {
      oQueFiz: [
        'Construí o site: o veredito é uma palavra em WebGL que se abre num corte e mostra a linha de código responsável.',
        'Fiz o download seguro das skills do GitHub, com limites de tamanho e conferência de cada arquivo com o commit.',
        'Escrevi as regras que encontram ações em Python, JavaScript, shell, configurações e Markdown, e a regra fixa que decide o veredito.',
        'Montei a API, com cada análise num processo isolado, fila, cache e limite de uso, e fiz o deploy.',
        'Dirigi agentes do Claude Code em paralelo, um por issue, e revisei cada PR antes do merge.',
      ],
      problema:
        'Skills são instruções e scripts que um agente de código segue com as permissões de quem instala. Em dezembro de 2026, a JFrog relatou cerca de 10 mil skills maliciosas que pareciam comuns, e pouca gente lê os arquivos antes de instalar.',
      comoFunciona: [
        'Regras em código encontram o que os arquivos fazem e em que linha. Nada da skill é executado.',
        'O Gemini lê a promessa e julga se ela explica cada ação.',
        'O código confere se cada trecho citado pela IA existe mesmo no arquivo e descarta o que não existe.',
        'Uma regra fixa decide entre combina, sem explicação, não deu para verificar e contradiz.',
        'Se a IA falha, o relatório avisa que a checagem foi parcial e nunca responde "combina".',
      ],
      numeros: [
        ['Vereditos aceitos, casos do desenvolvimento', '44 de 48', '16 skills, 3 rodadas cada, regras com IA'],
        ['Vereditos aceitos, casos reservados', '12 de 24', '8 skills rodadas só no fim, 3 vezes cada; só com as regras, 5 de 8'],
        ['Ataques copiados que passaram como "combina"', '3 de 33', '11 truques reais em versão inofensiva; as 3 falhas são do mesmo caso'],
        ['Skills oficiais marcadas como "contradiz"', '2 de 54', 'instaladores oficiais que baixam e executam um script'],
      ],
      nota: 'Amostra pequena, e o próprio time escreveu as skills com problema. Nos casos reservados, a IA não ajudou. "Combina" não é garantia. Trilha AI + Cybersecurity.',
    },
  },
];

const textoLink: Record<string, string> = {
  'Repositório no GitHub': 'GitHub repository', 'Demo no ar': 'Live demo', 'Aplicação no ar': 'Live app', 'Dashboard público': 'Public dashboard', Vídeo: 'Video', 'Página no Devpost': 'Devpost page',
};

/** Os hackathons no idioma pedido. Links, stack e parada vêm sempre da versão em português. */
export const hackathons = (lang: Lang): Hackathon[] =>
  lang === 'pt' ? pt : pt.map((h) => ({ ...h, ...en[h.slug], links: h.links.map((l) => ({ ...l, texto: textoLink[l.texto] ?? l.texto })) }));
