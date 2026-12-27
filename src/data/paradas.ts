// As paradas do voo. A cena 3D e o HTML usam a mesma lista de ids.
// az: 0 = câmera ao sul do alvo, olhando para o leste do Eixo (−z).
// lado: 1 = monumento à direita (placa à esquerda), −1 = o contrário, 0 = centro.
export type Parada = {
  id: string;
  alvo: [number, number, number];
  dist: number;
  az: number;
  el: number;
  lado: -1 | 0 | 1;
  /** 0 = antes do sol nascer, 1 = noite fechada */
  hora: number;
  /** quanto a câmera gira enquanto a placa está parada */
  giro: number;
  /** desloca o monumento para baixo na tela (fração da altura) */
  descer?: number;
};

export const paradas: Parada[] = [
  { id: 'eixo', alvo: [0, 15, -215], dist: 262, az: 0, el: -1.6, lado: 0, hora: 0, giro: 0, descer: 0.07 },
  { id: 'esplanada', alvo: [0, 9, -120], dist: 112, az: -5, el: 9, lado: 1, hora: 0.07, giro: 6 },
  { id: 'estagios', alvo: [0, 8, -120], dist: 150, az: 9, el: 17, lado: 0, hora: 0.1, giro: -6, descer: 0.12 },
  { id: 'ministerio', alvo: [32, 5, -72], dist: 50, az: -36, el: 9, lado: 1, hora: 0.13, giro: 12 },
  { id: 'obra', alvo: [-36, 11, -126], dist: 66, az: 36, el: 6, lado: -1, hora: 0.2, giro: -12 },
  { id: 'mirante', alvo: [0, 8, -420], dist: 196, az: 6, el: 19, lado: 0, hora: 0.28, giro: -10, descer: 0.16 },
  { id: 'pmi', alvo: [0, 20, -215], dist: 84, az: -12, el: 9, lado: 1, hora: 0.35, giro: 14 },
  { id: 'civicwater', alvo: [-84, 6, -318], dist: 66, az: 28, el: 10, lado: -1, hora: 0.43, giro: -14 },
  { id: 'humanobill', alvo: [66, 25, -412], dist: 102, az: -24, el: 2, lado: 1, hora: 0.5, giro: 14 },
  { id: 'lina', alvo: [-60, 14, -510], dist: 70, az: 24, el: 7, lado: -1, hora: 0.58, giro: -18 },
  { id: 'spendproof', alvo: [66, 36, -612], dist: 128, az: -22, el: -8, lado: 1, hora: 0.68, giro: 14 },
  { id: 'counterspec', alvo: [-66, 27, -716], dist: 92, az: 22, el: -6, lado: -1, hora: 0.77, giro: -16 },
  { id: 'darkfactory', alvo: [66, 4, -816], dist: 84, az: -30, el: 24, lado: 1, hora: 0.86, giro: 16 },
  { id: 'skillgap', alvo: [-66, 11, -866], dist: 84, az: 24, el: 5, lado: -1, hora: 0.885, giro: -14 },
  { id: 'pesquisa', alvo: [-10, 7, -985], dist: 96, az: 26, el: 12, lado: -1, hora: 0.91, giro: -10 },
  { id: 'engenharia', alvo: [0, 6, -985], dist: 170, az: -24, el: 30, lado: 0, hora: 0.95, giro: 16 },
  { id: 'programacao', alvo: [0, 8, -1240], dist: 210, az: -34, el: 15, lado: 1, hora: 0.97, giro: 10 },
  { id: 'contato', alvo: [0, 13, -1240], dist: 146, az: 26, el: 5, lado: -1, hora: 1, giro: -10 },
];
