/**
 * Seção do astronauta: o boneco anda pela lua e pula na vela "1" do Pedro,
 * controlado pela rolagem.
 *
 * Origem: astronauta-video-completo.mp4 (vídeo-fonte apagado em 2026-12-07; não está no projeto)
 * (1920x1080, 24 fps, 275 quadros = caminhada + tchau + pulo + pouso).
 *  - desktop: 1 a cada 2 quadros, 1280x720
 *  - mobile:  1 a cada 3 quadros, recorte 4:5 do centro (vela + astronauta), 640x800
 *
 * Linha do tempo do vídeo (0 a 1): caminhada 0–0,31 · tchau 0,31–0,48 ·
 * pulo 0,48–0,83 · acomodação 0,83–1.
 */
const BASE_PATH = '/videos/astronauta/frames';

const frameSrc = (folder) => (index) =>
  `${BASE_PATH}/${folder}/frame-${String(index + 1).padStart(3, '0')}.webp`;

/** Ponto da rolagem em que cada texto de `astronautaStages` começa. */
const STAGE_STARTS = [0, 0.16, 0.45, 0.86];

export const astronautaSequence = {
  desktop: {
    frameCount: 138,
    width: 1280,
    height: 720,
    /** Vídeo inteiro na altura; o centro da vela (48,5% do quadro) fica a 60% da tela, longe do texto. */
    fit: 'height',
    anchor: { frameX: 0.485, screenX: 0.6 },
    focus: { x: 0.5, y: 0.5 },
    scrollLength: '450vh',
    stageStarts: STAGE_STARTS,
    getFrameSrc: frameSrc('desktop'),
  },
  mobile: {
    frameCount: 92,
    width: 640,
    height: 800,
    /**
     * Cobre a área toda (sem cópias espelhadas nas laterais). Em celulares de
     * tela mais baixa a área fica mais larga que 4:5 e o corte sai do céu e do
     * chão; em telas altas sai das laterais, centrado na vela + astronauta.
     */
    focus: { x: 0.5, y: 0.55 },
    scrollLength: '400vh',
    stageStarts: STAGE_STARTS,
    getFrameSrc: frameSrc('mobile'),
  },
};

export const astronautaStages = [
  {
    label: 'qualquer tema',
    title: 'Às vezes, a ideia vem lá de longe…',
    text: 'Um desenho, um sonho, a paixão do momento da criança. Tudo pode virar biscuit.',
  },
  {
    label: 'passo a passo',
    title: 'Um pequeno passo para o astronauta…',
    text: 'O capacete, o visor, as estrelinhas do traje: cada detalhe é modelado à mão.',
  },
  {
    label: 'o grande dia',
    title: '…e um grande salto para a festa do Pedro.',
    text: 'A peça chega pronta para ser o centro da mesa e das fotos.',
  },
  {
    label: 'sua ideia',
    title: 'Se você imagina, a Amanda modela.',
    text: 'Astronauta, princesa, dinossauro, futebol: conte o tema da festa e ela cria a sua peça.',
  },
];
