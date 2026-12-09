/**
 * Abertura do site: a boneca de biscuit levanta e pula para fora da logo.
 *
 * Cada quadro é só a boneca, recortada (fundo transparente) de
 * midia-original/loader/video-loader.mp4 (1280x720). A logo parada fica por trás,
 * em alta resolução.
 */
export const loaderSequence = {
  getFrameSrc: (index) => `/videos/loader/frames/frame-${String(index + 1).padStart(3, '0')}.webp`,
  fps: 30,
  /** Quadrado da logo dentro do vídeo original (px). */
  logoBox: { x: 363.33, y: 83.33, size: 553.33 },
  /** Queda depois do último quadro, até sair da tela (px do vídeo por quadro). */
  fall: { speed: 90, acceleration: 34 },
  /** Posição e tamanho da boneca em cada quadro: [x, y, largura, altura] em px do vídeo. */
  frames: [
    [635, 315, 126, 196], [635, 315, 126, 196], [635, 315, 126, 196], [635, 315, 126, 196], [635, 315, 126, 196],
    [635, 315, 126, 196], [635, 315, 126, 196], [635, 315, 126, 196], [635, 315, 124, 196], [635, 315, 124, 196],
    [634, 314, 122, 197], [634, 314, 122, 197], [634, 314, 122, 198], [634, 314, 122, 198], [634, 314, 122, 197],
    [633, 314, 123, 197], [633, 314, 123, 195], [632, 314, 124, 193], [632, 314, 125, 194], [631, 314, 125, 190],
    [628, 315, 126, 185], [625, 315, 132, 186], [625, 315, 133, 185], [624, 317, 133, 183], [623, 318, 131, 182],
    [622, 318, 133, 182], [622, 318, 133, 183], [624, 305, 127, 196], [623, 286, 130, 215], [622, 286, 131, 215],
    [621, 277, 135, 222], [615, 266, 144, 233], [615, 263, 144, 234], [615, 263, 144, 236], [615, 262, 144, 235],
    [614, 261, 146, 234], [615, 261, 144, 234], [615, 261, 144, 235], [615, 261, 145, 235], [614, 263, 146, 232],
    [612, 271, 148, 227], [612, 271, 149, 227], [610, 284, 152, 217], [608, 291, 154, 210], [606, 300, 156, 202],
    [606, 301, 156, 202], [606, 302, 156, 201], [605, 303, 156, 199], [609, 293, 152, 210], [609, 292, 152, 211],
    [604, 211, 149, 257], [603, 171, 151, 272], [563, 87, 209, 317], [555, 76, 221, 328], [545, 64, 240, 345],
    [537, 54, 252, 355], [529, 45, 265, 368], [524, 41, 275, 376], [521, 38, 282, 384], [516, 37, 287, 392],
    [511, 39, 296, 408], [510, 43, 299, 416], [509, 59, 305, 411], [511, 86, 304, 428], [531, 256, 257, 415],
  ],
};

/** Tempos da abertura (ms). */
export const loaderTiming = {
  /** Logo aparecendo e parada antes de a boneca se mexer. */
  minLogo: 700,
  /** Conexão lenta: passou disso, o site abre sem esperar a animação. */
  maxWait: 3500,
  /** Logo sozinha, depois do pulo. */
  hold: 300,
  /** Logo viajando até o menu. */
  flight: 900,
};
