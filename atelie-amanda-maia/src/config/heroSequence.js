/**
 * Sequências de quadros do hero (montagem do biscuit controlada pela rolagem).
 *
 * Os quadros ficam em /public para serem carregados sob demanda pelo navegador.
 * Origem (vídeos-fonte apagados em 2026-12-07; não estão no projeto):
 *  - desktop: video-hero-montagem.mp4 (16:9)
 *  - mobile:  video-hero-montagem-mobile.mp4 (9:16)
 *
 * `stageStarts`: ponto da rolagem (0 a 1) em que cada texto de heroStages.js
 * começa, sincronizado com o momento em que a peça correspondente aparece.
 */
const BASE_PATH = '/videos/hero/frames';

const frameSrc = (folder) => (index) =>
  `${BASE_PATH}/${folder}/frame-${String(index + 1).padStart(3, '0')}.webp`;

export const heroSequence = {
  desktop: {
    frameCount: 129,
    width: 1280,
    height: 720,
    /**
     * Vídeo inteiro na altura (nada cortado em cima/embaixo), encostado à direita,
     * onde fica a peça. A sobra à esquerda é preenchida com o quadro espelhado
     * (o lado esquerdo do vídeo é só o fundo liso, então a emenda não aparece).
     */
    fit: 'height',
    anchor: { frameX: 1, screenX: 1 },
    /** Usado só se `fit` voltar a ser 'cover'. */
    focus: { x: 0.85, y: 0.65 },
    /** Altura da rolagem dedicada à montagem (quanto maior, mais lenta). */
    scrollLength: '400vh',
    stageStarts: [0, 0.06, 0.18, 0.42, 0.66, 0.9],
    getFrameSrc: frameSrc('desktop'),
  },
  mobile: {
    frameCount: 189,
    width: 720,
    height: 1280,
    /** Peça sempre encostada embaixo: em telas baixas o corte sai do fundo liso de cima. */
    focus: { x: 0.5, y: 1 },
    scrollLength: '400vh',
    stageStarts: [0, 0.03, 0.1, 0.27, 0.47, 0.93],
    getFrameSrc: frameSrc('mobile'),
  },
};
