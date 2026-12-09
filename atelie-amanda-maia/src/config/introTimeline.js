/**
 * Ordem de entrada da página (em segundos, a partir do fim da abertura — ver Loader.jsx):
 * 1. vídeo do hero  →  2. cabeçalho, item por item, da esquerda para a direita
 * →  3. textos do hero.
 */
const EASE_OUT = [0.22, 1, 0.36, 1];

const HEADER_DELAY = 0.5;
/** Logo + 5 links + botão. */
const HEADER_ITEMS = 7;

const header = {
  delay: HEADER_DELAY,
  /** Fundo da barra aparecendo. */
  barDuration: 0.4,
  /** Cada item do cabeçalho entra este tempo depois do anterior. */
  stagger: 0.12,
  itemDuration: 0.6,
  ease: EASE_OUT,
};

const headerEnd =
  header.delay + header.barDuration + (HEADER_ITEMS - 1) * header.stagger + header.itemDuration;

export const intro = {
  video: { delay: 0, duration: 1.0, ease: EASE_OUT },
  header,
  /** Os textos começam quando o último item do cabeçalho termina de entrar. */
  content: { delay: headerEnd, duration: 0.8, ease: EASE_OUT, stagger: 0.12 },
};
