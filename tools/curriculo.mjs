// Gera public/curriculo.pdf e public/resume.pdf (uma página A4 cada). Uso: npm run curriculo
import { chromium } from '@playwright/test';

const item = (titulo, quando, sub, pontos) => `<div class="i"><p class="l"><b>${titulo}</b><span>${quando}</span></p><p class="s">${sub}</p><ul>${pontos.map((p) => `<li>${p}</li>`).join('')}</ul></div>`;
const a = (href, texto = href) => `<a href="https://${href}">${texto}</a>`;
const contato = `${a('github.com/Edupizzol')} • ${a('edupizzol.github.io')} • ${a('linkedin.com/in/eduardo-jesus-dal-pizzol-343785380')}`;

const pt = {
  arquivo: 'curriculo', lang: 'pt-BR', titulo: 'Currículo — Eduardo Jesus Dal Pizzol',
  papel: 'Estudante de Engenharia de Software | AI Engineering: Machine Learning, NLP e LLMs', cidade: 'Brasília – DF',
  secoes: [
    ['Resumo', `<p>Estudante de Engenharia de Software na UnB (4º semestre), focado em AI Engineering. Fiquei em 1º lugar na avaliação técnica da IBM no Hackathon PMI-DF 2026, participei de oito hackathons entre setembro e dezembro de 2026 e sou coautor de dois artigos de deep learning. No MCTI, integrei NLP e um LLM local à análise de relatórios de P&D. Em janeiro de 2027 começo no Instituto Eldorado.</p>`],
    ['Experiência',
      item('Instituto de Pesquisas Eldorado', 'A partir de jan/2027', 'Estagiário em Engenharia de Software', ['Vou atuar no desenvolvimento de software, em protótipos de telas e em garantia de qualidade.']) +
      item('Ministério da Ciência, Tecnologia e Inovação (MCTI) — Brasília, DF', 'Ago/2026 – Dez/2026', 'Estagiário em Desenvolvimento de Software · Coordenação do PADIS (CGSM)', [
        'Viabilizei o uso de IA generativa sem tirar dados sensíveis do ministério (LGPD) integrando um LLM local (qwen3:14b via Ollama) ao extrator, após uma PoC e uma nota técnica que levaram a chefia a ampliar o escopo do projeto.',
        'Implementei NLP com grafos de coocorrência de palavras para sinalizar despesas possivelmente lançadas na rubrica errada; cada alerta é um indício para o servidor.',
        'Ampliei em Python as verificações de pagamentos de pessoal: em 2 RDAs reais (198 páginas), separaram 35 de 46 linhas de RH para revisão humana em menos de 0,2 s por RDA.',
        'Modelei a base histórica em SQLite (10 tabelas) e construí a ferramenta de gabarito em que servidores rotulam os alertas, base para medir falsos positivos e para o futuro fine-tuning do LLM local.',
      ])],
    ['Hackathons de IA',
      item('Hackathon PMI-DF 2026 — Inteligência de Crédito no Agronegócio', 'Set/2026', `Líder de Equipe e Desenvolvedor · <b>1º lugar na avaliação técnica da IBM (melhor código)</b> · ${a('github.com/guxvr/PMI-Sleep-5')}`, [
        'Liderei 5 pessoas em 11 h, entre 20 equipes, na construção de um agente de risco de crédito no IBM watsonx Orchestrate, que cruza 5 bases públicas num scoring por log-odds em Python, com 160 combinações de cliente e modalidade testadas automaticamente.',
      ]) +
      item('IBM Z Datathon 2026 — CivicWater Sentinel: vazamentos em redes de água', 'Out/2026', 'Dados e Frontend · time de 6 · IBM LinuxONE (s390x)', [
        'Preparei o pipeline de dados do benchmark BattLeDIM para o previsor XGBoost e o frontend do dashboard. O time detectou 6 de 6 vazamentos abruptos (mediana de 4,4 h) na calibração de desenvolvimento.',
      ]) +
      item('Fireworks Buildathon — CounterSpec: requisitos ambíguos viram testes', 'Dez/2026', `Em dupla · em avaliação pelo júri · ${a('github.com/Edupizzol/fireworks-buildathon')}`, [
        'Defini a linguagem formal, o solver com Z3, a API e os testes diferenciais (9.118 entradas enumeradas). O sistema acertou 15 de 30 requisitos sintéticos, contra 4 de 30 do mesmo modelo sem ele.',
      ]) +
      item('Hacklab Glina — Lina Responde: assistente de compliance com citações', 'Nov – Dez/2026', `Líder de equipe (3 pessoas) · em avaliação pelo júri · ${a('lina-responde.vercel.app')}`, [
        'Implementei o backend em FastAPI, a busca BM25, o verificador de citações e a avaliação: 15 de 15 ações corretas em conjunto separado para teste, escrito pelo time.',
      ]) +
      item('Também entregues, em avaliação pelo júri', 'Nov – Dez/2026', `${a('edupizzol.github.io/#competicoes', 'Detalhes no portfólio')}`, [
        '<b>SpendProof</b> (Agent Stack 48): servidor MCP que dá a agentes dados oficiais de gasto público, com recibo conferível por número.',
        '<b>SkillGap</b> (ForgeHacks): site, regras de extração e API que conferem se uma skill de agente de IA faz o que promete.',
        '<b>ChatBoys</b> (Dark Factory): ambiente isolado e operação de 4 agentes de IA que constroem um serviço com só 4 mensagens humanas.',
        '<b>HumanoBill</b> (Hack Brasil): correção no motor de regras em Rust que aponta cobranças indevidas, e Docker Compose do projeto.',
      ])],
    ['Artigos', `<p class="s">Deep learning com PyTorch e transfer learning · Inteligência Artificial II, UnB, 2026 · ${a('github.com/Edupizzol/Papers')}</p><ul>
      <li><b>Lesões dentárias em radiografias</b> (Dal Pizzol e Amaral): a EfficientNet-B0, com ~6× menos parâmetros, iguala a ResNet50 em AUC (0,855 vs. 0,856) e é mais bem calibrada, em 2.996 dentes, com 3 sementes e IC 95% por bootstrap.</li>
      <li><b>Tumores cerebrais em ressonância magnética</b> (Amaral e Dal Pizzol): sem vazamento de dados (hash perceptual e validação cruzada por grupos), a ResNet-18 pré-treinada atingiu AUC de 0,92 em validação cruzada.</li></ul>`],
    ['Projetos', `<ul>
      <li><b>Parnas (CrediFab)</b>, 2026.1: liderei 12 pessoas em 22 histórias de usuário e 8 sprints. Flask, PostgreSQL, React e CI/CD no GitHub Actions.</li>
      <li><b>Juiz Online de Férias</b>, 2025–2026, em dupla: executa submissões em C, C++ e Python com correção automática, contests e ranking. Flask e Docker.</li>
      <li><b>Motor de busca</b>, 2026, em desenvolvimento: crawler e índice invertido escritos do zero, sem Lucene. Java 21, Spring Boot e MySQL.</li></ul>`],
    ['Habilidades técnicas', `<p><b>IA e Machine Learning:</b> PyTorch, torchvision, transfer learning, NLP, LLMs locais (Ollama, qwen3), servidores MCP, avaliação de LLMs, IBM watsonx Orchestrate, Pandas</p>
      <p><b>Linguagens:</b> Python, C, C++, TypeScript, Java, SQL · <b>Web e dados:</b> Flask, FastAPI, React, Spring Boot, PostgreSQL, MySQL, SQLite</p>
      <p><b>DevOps e testes:</b> Docker, GitHub Actions, Pytest, Vitest, Playwright, Git, Linux, IBM LinuxONE · <b>Métodos:</b> Scrum, XP</p>`],
    ['Formação, monitoria e idiomas', `<p><b>Bacharelado em Engenharia de Software</b> — Universidade de Brasília (UnB/FCTE) · Previsão de conclusão: dez/2028</p>
      <p><b>Monitor de graduação</b> (UnB, 2025.2 – 2026.1): APC, Estruturas de Dados e Álgebra Linear (~200 alunos)</p>
      <p><b>Português:</b> nativo · <b>Inglês:</b> avançado (Cambridge Linguaskill, 2022: B2 geral; C1+ em Listening, Reading e Speaking)</p>`],
  ],
};

const en = {
  arquivo: 'resume', lang: 'en', titulo: 'Résumé — Eduardo Jesus Dal Pizzol',
  papel: 'Software Engineering Student | AI Engineering: Machine Learning, NLP and LLMs', cidade: 'Brasília, Brazil',
  secoes: [
    ['Summary', `<p>Software Engineering student at the University of Brasília (UnB, 4th semester), focused on AI Engineering. Placed 1st in the IBM technical evaluation at the PMI-DF Hackathon 2026, took part in eight hackathons between September and December 2026 and co-authored two deep learning papers. At MCTI, integrated NLP and a local LLM into the analysis of R&D reports. Joining the Eldorado Institute in January 2027.</p>`],
    ['Experience',
      item('Eldorado Research Institute', 'From Jan 2027', 'Software Engineering Intern', ['Will work on software development, screen prototypes and quality assurance.']) +
      item('Ministry of Science, Technology and Innovation (MCTI) — Brasília, Brazil', 'Aug 2026 – Dec 2026', 'Software Development Intern · PADIS Coordination (CGSM)', [
        'Made generative AI usable without sensitive data leaving the ministry (LGPD) by integrating a local LLM (qwen3:14b via Ollama) into the extractor, after a proof of concept and a technical note that led management to expand the project scope.',
        'Implemented NLP with word co-occurrence graphs to flag expenses possibly filed under the wrong category; each alert is a lead for the civil servant.',
        'Extended personnel payment checks in Python: in 2 real annual reports (198 pages), they set aside 35 of 46 HR lines for human review in under 0.2 s per report.',
        'Designed the historical SQLite database (10 tables) and built the tool civil servants use to label alerts, the basis for measuring false positives and for future fine-tuning of the local LLM.',
      ])],
    ['AI hackathons',
      item('PMI-DF Hackathon 2026 — Agribusiness Credit Intelligence', 'Sep 2026', `Team Lead and Developer · <b>1st place in the IBM technical evaluation (best code)</b> · ${a('github.com/guxvr/PMI-Sleep-5')}`, [
        'Led 5 people for 11 hours, among 20 teams, building a credit risk agent on IBM watsonx Orchestrate that cross-references 5 public databases in a log-odds score in Python, with 160 client and credit type combinations tested automatically.',
      ]) +
      item('IBM Z Datathon 2026 — CivicWater Sentinel: leaks in water networks', 'Oct 2026', 'Data and Frontend · team of 6 · IBM LinuxONE (s390x)', [
        'Prepared the BattLeDIM benchmark data pipeline for the XGBoost forecaster and the dashboard frontend. The team detected 6 of 6 abrupt leaks (median 4.4 h) in development calibration.',
      ]) +
      item('Fireworks Buildathon — CounterSpec: ambiguous requirements into tests', 'Dec 2026', `Team of 2 · under jury review · ${a('github.com/Edupizzol/fireworks-buildathon')}`, [
        'Built the formal language, Z3 solver, API and differential tests (9,118 enumerated inputs). The system interpreted 15 of 30 synthetic requirements correctly, versus 4 of 30 for the same model without it.',
      ]) +
      item('Hacklab Glina — Lina Responde: compliance assistant with citations', 'Nov – Dec 2026', `Team Lead (3 people) · under jury review · ${a('lina-responde.vercel.app')}`, [
        'Implemented the FastAPI backend, BM25 search, citation verifier and evaluation: 15 of 15 correct actions on a held-out test set written by the team.',
      ]) +
      item('Also submitted, under jury review', 'Nov – Dec 2026', `${a('edupizzol.github.io/en/#competicoes', 'Details in the portfolio')}`, [
        '<b>SpendProof</b> (Agent Stack 48): MCP server giving agents official public spending data, with a checkable receipt per number.',
        '<b>SkillGap</b> (ForgeHacks): website, extraction rules and API that check if an AI agent skill does what it promises.',
        '<b>ChatBoys</b> (Dark Factory): isolated environment and operation of 4 AI agents that build a service with only 4 human messages.',
        '<b>HumanoBill</b> (Hack Brasil): fix in the Rust rules engine that flags improper charges, and the project\'s Docker Compose setup.',
      ])],
    ['Papers', `<p class="s">Deep learning with PyTorch and transfer learning · Artificial Intelligence II, UnB, 2026 · ${a('github.com/Edupizzol/Papers')} (in Portuguese)</p><ul>
      <li><b>Dental lesions in radiographs</b> (Dal Pizzol and Amaral): EfficientNet-B0, with ~6× fewer parameters, matches ResNet50 in AUC (0.855 vs. 0.856) and is better calibrated, on 2,996 teeth, with 3 seeds and bootstrap 95% CIs.</li>
      <li><b>Brain tumors in MRI</b> (Amaral and Dal Pizzol): with data leakage removed (perceptual hashing and grouped cross-validation), a pretrained ResNet-18 reached an AUC of 0.92 in cross-validation.</li></ul>`],
    ['Projects', `<ul>
      <li><b>Parnas (CrediFab)</b>, 2026.1: led 12 people through 22 user stories and 8 sprints. Flask, PostgreSQL, React and CI/CD on GitHub Actions.</li>
      <li><b>Juiz Online de Férias</b>, 2025–2026, team of 2: runs C, C++ and Python submissions with automatic grading, contests and a leaderboard. Flask and Docker.</li>
      <li><b>Search engine</b>, 2026, in development: crawler and inverted index written from scratch, without Lucene. Java 21, Spring Boot and MySQL.</li></ul>`],
    ['Technical skills', `<p><b>AI and Machine Learning:</b> PyTorch, torchvision, transfer learning, NLP, local LLMs (Ollama, qwen3), MCP servers, LLM evaluation, IBM watsonx Orchestrate, Pandas</p>
      <p><b>Languages:</b> Python, C, C++, TypeScript, Java, SQL · <b>Web and data:</b> Flask, FastAPI, React, Spring Boot, PostgreSQL, MySQL, SQLite</p>
      <p><b>DevOps and testing:</b> Docker, GitHub Actions, Pytest, Vitest, Playwright, Git, Linux, IBM LinuxONE · <b>Methods:</b> Scrum, XP</p>`],
    ['Education, teaching and languages', `<p><b>BSc in Software Engineering</b> — University of Brasília (UnB/FCTE) · Expected graduation: Dec 2028</p>
      <p><b>Undergraduate teaching assistant</b> (UnB, 2025.2 – 2026.1): Introductory Programming, Data Structures and Linear Algebra (~200 students)</p>
      <p><b>Portuguese:</b> native · <b>English:</b> advanced (Cambridge Linguaskill, 2022: B2 overall; C1+ in Listening, Reading and Speaking)</p>`],
  ],
};

const css = `@page{size:A4;margin:9mm 11.5mm 8mm}*{margin:0;padding:0;box-sizing:border-box}body{font:8.35pt/1.27 "Liberation Sans",Arial,sans-serif;color:#1a1a1a}
h1{font-size:16.5pt;line-height:1.15}a{color:inherit;text-decoration:none}.papel{font-size:9.6pt;color:#444}.contato{font-size:8pt;margin-top:1pt}
h2{font-size:8.8pt;text-transform:uppercase;letter-spacing:.06em;border-bottom:.8pt solid #333;margin:4.6pt 0 2.2pt}
.i+.i{margin-top:2.4pt}.l{display:flex;justify-content:space-between;gap:8pt}.l span{color:#444;white-space:nowrap}.s{color:#444}ul{padding-left:11pt}`;

const nav = await chromium.launch({ executablePath: process.env.PW_CHROMIUM ?? '/usr/bin/chromium' });
for (const c of [pt, en]) {
  const p = await nav.newPage();
  await p.setContent(`<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"><title>${c.titulo}</title><style>${css}</style></head><body>
    <h1>Eduardo Jesus Dal Pizzol</h1><p class="papel">${c.papel}</p><p class="contato">${c.cidade} • <a href="mailto:edupizzol16@gmail.com">edupizzol16@gmail.com</a> • ${contato}</p>
    ${c.secoes.map(([h, corpo]) => `<h2>${h}</h2>${corpo}`).join('')}</body></html>`);
  await p.pdf({ path: `public/${c.arquivo}.pdf`, preferCSSPageSize: true, tagged: true });
}
await nav.close();
