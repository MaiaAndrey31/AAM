/**
 * Seção do futebol: o menino de biscuit desce da bola, chuta e a bola vem
 * na câmera até tampar a tela (o vídeo termina todo preto).
 *
 * Origem: midia-original/futebol/bola-tela.mp4 (fora do site) (2560x1440, 24 fps, 243 quadros).
 *  - desktop: 1 a cada 2 quadros, 1280x720
 *  - mobile:  1 a cada 3 quadros, recorte quadrado 720x720 que acompanha a ação
 *    (peça inteira → menino + bola → bola no centro)
 *
 * Linha do tempo do vídeo (0 a 1): sentado 0–0,25 · pulo 0,25–0,38 ·
 * em pé 0,38–0,68 · chute 0,68–0,78 · bola vindo 0,78–0,96 · preto 0,97–1.
 */
const BASE_PATH = '/videos/futebol/frames';

const frameSrc = (folder) => (index) =>
  `${BASE_PATH}/${folder}/frame-${String(index + 1).padStart(3, '0')}.webp`;

/** Ponto do vídeo em que cada texto de `futebolStages` começa. */
const STAGE_STARTS = [0, 0.27, 0.66, 0.8, 0.965];

/**
 * Fim do vídeo: `veil` = trecho em que o preto cobre também o que está em volta
 * da cena (o quadro já está quase preto); `text` = entrada do texto final.
 */
export const FUTEBOL_BLACK = { veil: [0.945, 0.965], text: [0.965, 0.99] };

/** Cor do fundo do vídeo (em cima e embaixo), para emendar no celular. */
export const FUTEBOL_BACKDROP = { top: '#F8E1D4', bottom: '#FDEDE6' };

export const futebolSequence = {
  desktop: {
    frameCount: 122,
    width: 1280,
    height: 720,
    /**
     * Vídeo inteiro na altura; o centro do quadro fica a 44% da tela, um pouco à
     * esquerda, para sobrar o lado direito para o texto. Laterais preenchidas
     * com o próprio fundo (espelhado).
     */
    fit: 'height',
    anchor: { frameX: 0.5, screenX: 0.44 },
    /** Quando a bola vem na câmera, o vídeo cresce até cobrir a tela (sem bola espelhada nas laterais). */
    zoomToCover: [0.76, 0.9],
    focus: { x: 0.5, y: 0.5 },
    scrollLength: '450vh',
    stageStarts: STAGE_STARTS,
    getFrameSrc: frameSrc('desktop'),
  },
  mobile: {
    frameCount: 81,
    width: 720,
    height: 720,
    focus: { x: 0.5, y: 0.5 },
    scrollLength: '400vh',
    stageStarts: STAGE_STARTS,
    getFrameSrc: frameSrc('mobile'),
  },
};

/** Textos por etapa. `title: null` = sem texto (a bola está vindo). O último aparece no preto. */
export const futebolStages = [
  {
    label: 'tema futebol',
    title: 'Todo craque merece um dia de campeão.',
    text: 'Camisa do time do coração, chuteira, bola e a idade em destaque. Tudo modelado à mão.',
  },
  {
    label: 'aquecimento',
    title: 'Desce do topo do bolo, encara a bola…',
    text: 'O cabelo, o sorriso, o escudo na camisa: cada detalhe para a peça ter a cara da criança.',
  },
  {
    label: 'é gol',
    title: '…e chuta direto para a sua festa!',
    text: '',
  },
  { label: '', title: null, text: '' },
  {
    label: 'sua vez',
    title: 'Agora a bola está com você.',
    text: 'Conte o time do coração e o tema da festa. A Amanda modela o craque da sua família.',
  },
];
