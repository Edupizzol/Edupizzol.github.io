import type { Linha } from './hackathons';
import type { Lang } from '../i18n';

type Mcti = { nome: string; titulo: string; resumo: string; etiqueta: string; ficha: [string, string][]; numeros: Linha[]; oQueFiz: string[]; proximos: string; nota: string };

/** Só o texto aprovado pelo Eduardo. O código do MCTI é interno: não acrescentar dados. */
export const mcti: Record<Lang, Mcti> = {
  pt: {
    nome: 'Ministério da Ciência, Tecnologia e Inovação (MCTI)',
    titulo: 'MCTI: estágio em desenvolvimento de software',
    resumo: 'Trabalhei com análise de dados em Python, arquitetura de banco de dados e treinamento e fine-tuning de modelos locais.',
    etiqueta: 'Código não público',
    ficha: [['Cargo', 'Estagiário em Desenvolvimento de Software'], ['Unidade', 'Coordenação do PADIS (CGSM)'], ['Local', 'Brasília/DF'], ['Período', 'Ago/2026 – Dez/2026']],
    numeros: [
      ['Linhas de RH separadas para revisão humana', '35 de 46', 'em 2 RDAs reais (198 páginas)'],
      ['Tempo das verificações de pessoal', '< 0,2 s', 'por RDA, nos mesmos 2 RDAs reais'],
      ['Tabelas da base histórica (SQLite)', '10', 'empresas, RDAs, projetos, itens, RH, entre outras'],
      ['LLM local integrado ao extrator', 'qwen3:14b', 'via Ollama, sem tirar dados sensíveis do ministério (LGPD)'],
      ['Alerta de rubrica possivelmente errada', 'Indício', 'para a análise do servidor, nunca uma decisão automática'],
    ],
    oQueFiz: [
      'Integrei um LLM local (qwen3:14b via Ollama) ao extrator, o que permitiu usar IA generativa sem tirar dados sensíveis do ministério (LGPD). Antes, fiz uma PoC e uma nota técnica de custo e infraestrutura que levaram a chefia a ampliar o escopo do projeto.',
      'Implementei NLP com grafos de coocorrência de palavras por rubrica: cada justificativa é comparada ao histórico para sinalizar despesas possivelmente lançadas na rubrica errada. Cada alerta é um indício para a análise do servidor, nunca uma decisão automática.',
      'Ampliei em Python as verificações de pagamentos de pessoal (descrições repetidas, colaborador sem RH, severidade por jornada). Em 2 RDAs reais (198 páginas), elas separaram 35 de 46 linhas de RH para revisão humana, em menos de 0,2 s por RDA.',
      'Modelei e implementei a base histórica do extrator em SQLite (10 tabelas: empresas, RDAs, projetos, itens, RH, entre outras), que permite comparar dispêndios entre empresas e anos.',
      'Construí a ferramenta de gabarito em que servidores rotulam os alertas como pertinentes ou não. Esses rótulos são a base para medir falsos positivos e para o futuro fine-tuning do LLM local.',
    ],
    proximos: 'Calibrar os limiares dos alertas com o gabarito dos servidores e fazer o fine-tuning do LLM local.',
    nota: 'Código interno do ministério, não público.',
  },
  en: {
    nome: 'Ministry of Science, Technology and Innovation (MCTI)',
    titulo: 'MCTI: software development internship',
    resumo: 'Worked on data analysis in Python, database architecture, and training and fine-tuning of local models.',
    etiqueta: 'Code not public',
    ficha: [['Position', 'Software Development Intern'], ['Unit', 'PADIS Coordination (CGSM)'], ['Location', 'Brasília, Brazil'], ['Period', 'Aug 2026 – Dec 2026']],
    numeros: [
      ['HR lines set aside for human review', '35 of 46', 'in 2 real RDAs, the annual R&D reports (198 pages)'],
      ['Personnel check time', '< 0.2 s', 'per RDA, in the same 2 real RDAs'],
      ['Tables in the historical database (SQLite)', '10', 'companies, RDAs, projects, items, HR, among others'],
      ['Local LLM integrated into the extractor', 'qwen3:14b', 'via Ollama, keeping sensitive data inside the ministry (LGPD, Brazil\'s data protection law)'],
      ['Alert for a possibly wrong expense category', 'A lead', 'for the civil servant to analyze, never an automatic decision'],
    ],
    oQueFiz: [
      'Integrated a local LLM (qwen3:14b via Ollama) into the extractor, which made it possible to use generative AI without sensitive data leaving the ministry (LGPD). Before that, I built a proof of concept and wrote a technical note on cost and infrastructure that led management to expand the project scope.',
      'Implemented NLP with word co-occurrence graphs per expense category: each justification is compared with the history to flag expenses possibly filed under the wrong category. Each alert is a lead for the civil servant to analyze, never an automatic decision.',
      'Extended the personnel payment checks in Python (repeated descriptions, staff without HR records, severity by working hours). In 2 real RDAs (198 pages), they set aside 35 of 46 HR lines for human review, in under 0.2 s per RDA.',
      'Designed and implemented the extractor\'s historical database in SQLite (10 tables: companies, RDAs, projects, items, HR, among others), which makes it possible to compare spending across companies and years.',
      'Built the labeling tool civil servants use to mark alerts as relevant or not. Those labels are the basis for measuring false positives and for the future fine-tuning of the local LLM.',
    ],
    proximos: 'Calibrate alert thresholds with the civil servants\' labels and fine-tune the local LLM.',
    nota: 'Internal ministry code, not public.',
  },
};
