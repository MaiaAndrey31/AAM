import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useMotionValue, useTransform } from 'framer-motion';
import pecaJoaoPedro from '../assets/herois/peca-joao-pedro.webp';
import HAND_TRACK from '../assets/herois/aranha-video/mao.json';

/**
 * Seção "super-heróis": sem rolagem. Quando aparece na tela, o herói da direita
 * cai do alto, solta a teia para fora da tela (borda esquerda) e puxa de lá a peça
 * de biscuit, que entra balançando e para no chão. A teia é desenhada no código (SVG).
 *
 * O herói é um vídeo com fundo transparente, tocado quadro a quadro num canvas
 * (249 quadros a 24 por segundo). Quadros 1–138: video-aranha-2 sem o trecho da mão
 * aberta; 139–249: video-aranha-final, em que ele solta o punho e vira de frente
 * (o começo parado foi acelerado). mao.json guarda, para cada quadro, onde está a mão
 * (fração do quadro), para a teia acompanhar.
 */

/** Quadros do vídeo, em ordem (a001 ... a249). */
const FRAME_URLS = Object.entries(
  import.meta.glob('../assets/herois/aranha-video/*.webp', { eager: true, query: '?url', import: 'default' }),
)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([, url]) => url);
const LAST_FRAME = FRAME_URLS.length - 1;
const FPS = 24;

/** Marcos do vídeo (índice do quadro, começando em 0). */
const FRAME_AIM = 37; // braço acabou de esticar: a teia sai aqui
const FRAME_FIST = 47; // a mão fecha (fim da teia saindo; depois começa o puxão)
const FRAME_PULL = 60; // começa a puxar o braço até o peito: a peça vem junto
const FRAME_RELEASE = 97; // o braço sai do peito: a teia se solta
const FRAME_FIST_CLOSED = 49; // a partir daqui mao.json marca o meio do punho fechado
const FRAME_TURN = 138; // começa o 2º vídeo: ele abre a mão e vira de frente (sem teia)
const FIST_COVER = 0.044; // raio da mão redesenhada por cima da teia (fração da largura do quadro)

/** Proporção do quadro do vídeo e da peça (largura / altura). */
const SPIDER_RATIO = 786 / 652;
const PIECE_RATIO = 820 / 992;

/** Onde a teia prende na peça: o nó das cordas brancas na barra (fração da imagem da peça). */
const PIECE_ANCHOR = { x: 0.33, y: 0.105 };

/** Cada linha do texto sobe e aparece, uma depois da outra. */
const TEXT_ITEM = {
  hidden: { opacity: 0, y: 20, transition: { duration: 0.2 } },
  shown: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } },
};

/** A peça entra um pouco acima do chão e desce enquanto é puxada. */
const PIECE_START_LIFT = 70;

/**
 * Desenho da teia (fios trançados), em coordenadas da cena, entre (x1, y1) e (x2, y2):
 * - core: o fio central, com uma leve ondulação;
 * - strands: fios finos enrolados em volta dele (senoides com fases diferentes);
 * - fibers: fiapos soltos que se afastam um pouco do fio, em pontos fixos a partir da mão.
 * Nas pontas, a ondulação diminui para os fios convergirem na mão e no nó da peça.
 */
const WEB_STRANDS = [
  { amp: 1.2, period: 13, phase: 0 },
  { amp: 1.2, period: 13, phase: Math.PI },
  { amp: 0.8, period: 9, phase: 1.6 },
];
const WEB_STEP = 1.5;

function buildWebPaths({ x1, y1, x2, y2 }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return { core: 'M0 0', strands: 'M0 0', fibers: 'M0 0' };
  const ux = dx / len;
  const uy = dy / len;
  const point = (along, off) =>
    `${(x1 + ux * along - uy * off).toFixed(1)} ${(y1 + uy * along + ux * off).toFixed(1)}`;
  const envelope = (along) => Math.min(1, along / 22, (len - along) / 22);
  const line = (from, to, offsetAt) => {
    let d = `M${point(from, offsetAt(from))}`;
    for (let along = from + WEB_STEP; along < to; along += WEB_STEP) d += `L${point(along, offsetAt(along))}`;
    return `${d}L${point(to, offsetAt(to))}`;
  };

  const core = line(0, len, (along) => 0.25 * Math.sin(along / 11) * envelope(along));
  const strands = WEB_STRANDS.map(({ amp, period, phase }) =>
    line(0, len, (along) => amp * Math.sin((2 * Math.PI * along) / period + phase) * envelope(along)),
  ).join('');

  let fibers = '';
  for (let k = 0, start = 34; start < len - 24; k += 1, start += 53 + ((k * 29) % 41)) {
    const size = 22 + ((k * 37) % 38);
    const end = Math.min(start + size, len - 12);
    const side = k % 2 ? 1 : -1;
    const bulge = 1.4 + ((k * 13) % 5) * 0.45;
    fibers += line(start, end, (along) => side * bulge * Math.sin((Math.PI * (along - start)) / (end - start)));
  }
  return { core, strands, fibers: fibers || 'M0 0' };
}

/**
 * Posição e tamanho de cada elemento (px, relativos à cena), a partir da largura.
 * Desktop/tablet: texto no alto à esquerda (sobre a cena), peça embaixo à esquerda,
 * herói embaixo à direita. Celular: texto em cima, cena embaixo, tudo menor.
 */
function computeLayout(width) {
  if (width >= 768) {
    const content = Math.min(width - 64, 1200);
    const left = (width - content) / 2;
    const height = width >= 1024 ? 780 : 680;
    const floor = height - 48;
    const spiderW = content * 0.54;
    const pieceW = content * 0.25;
    return {
      height,
      spider: { x: left + content - spiderW + content * 0.02, y: floor - spiderW / SPIDER_RATIO, w: spiderW },
      piece: { x: left + content * 0.12, y: floor - pieceW / PIECE_RATIO, w: pieceW },
    };
  }
  // Celular: o herói passa um pouco da borda direita (só a ponta do pé de trás),
  // para os dois ficarem maiores sem o braço dele cruzar a peça.
  const spiderW = width * 0.68;
  const pieceW = width * 0.4;
  const height = Math.max(spiderW / SPIDER_RATIO, pieceW / PIECE_RATIO) + 64;
  const floor = height - 32;
  return {
    height,
    spider: { x: width - spiderW * 0.9, y: floor - spiderW / SPIDER_RATIO, w: spiderW },
    piece: { x: 0, y: floor - pieceW / PIECE_RATIO, w: pieceW },
  };
}

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Carrega todos os quadros uma vez só (compartilhado entre montagens). */
let framesPromise = null;
function loadFrames() {
  if (!framesPromise) {
    framesPromise = Promise.all(
      FRAME_URLS.map(
        (url) =>
          new Promise((resolve) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = url;
          }),
      ),
    );
  }
  return framesPromise;
}

function scrollToSection(event, href) {
  event.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
}

export default function Herois() {
  const sceneRef = useRef(null);
  const width = useElementWidth(sceneRef);
  const layout = width ? computeLayout(width) : null;
  const stageRef = useRef(null);
  // Começa quando boa parte da cena está na tela; volta ao início quando a cena
  // sai inteira por baixo da tela (a pessoa subiu de volta), para rodar de novo
  // toda vez que alguém chega de cima.
  const isInView = useInView(sceneRef, { amount: 0.45 });
  const isAnyVisible = useInView(sceneRef, { amount: 0 });
  // Os quadros do vídeo começam a carregar quando a seção está chegando perto.
  const isNear = useInView(sceneRef, { margin: '1200px 0px', once: true });
  const [textShown, setTextShown] = useState(false);
  const runRef = useRef(0); // muda a cada início/reinício: cancela a sequência anterior
  const playedRef = useRef(false);
  const canvasRef = useRef(null);
  const handCanvasRef = useRef(null); // só a mão fechada, por cima da teia
  const imagesRef = useRef(null);

  // Deslocamentos animados (px), relativos à posição final de cada elemento.
  const pieceX = useMotionValue(0);
  const pieceY = useMotionValue(0);
  const pieceRotate = useMotionValue(0);
  const spiderY = useMotionValue(0);
  const spiderScaleY = useMotionValue(1);
  const frame = useMotionValue(0); // quadro atual do vídeo (pode ser fracionado durante a animação)
  const webProgress = useMotionValue(0); // 0 a 1: a teia saindo da mão até a borda
  const webOpacity = useMotionValue(0);
  const controlsRef = useRef([]);

  // Desenha no canvas o quadro atual.
  const drawFrame = () => {
    const canvas = canvasRef.current;
    const images = imagesRef.current;
    if (!canvas || !images) return;
    const img = images[Math.round(frame.get())];
    if (!img) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Mão fechada: redesenha um círculo do mesmo quadro em volta do punho numa camada
    // acima da teia, para a teia entrar na mão (e não passar por cima dela).
    const hand = handCanvasRef.current;
    if (!hand) return;
    const hctx = hand.getContext('2d');
    hctx.clearRect(0, 0, hand.width, hand.height);
    const index = Math.round(frame.get());
    if (index < FRAME_FIST_CLOSED || index >= FRAME_TURN) return;
    const [hx, hy] = HAND_TRACK[Math.min(index, HAND_TRACK.length - 1)];
    hctx.save();
    hctx.beginPath();
    hctx.arc(hx * hand.width, hy * hand.height, FIST_COVER * hand.width, 0, Math.PI * 2);
    hctx.clip();
    hctx.drawImage(img, 0, 0, hand.width, hand.height);
    hctx.restore();
  };
  useEffect(() => frame.on('change', drawFrame));

  useEffect(() => {
    if (!isNear) return;
    loadFrames().then((images) => {
      imagesRef.current = images;
      drawFrame();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNear]);

  // Canvas na resolução da tela (nítido em telas de alta densidade).
  const canvasW = layout ? layout.spider.w : 0;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvasW) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [canvas, handCanvasRef.current].forEach((c) => {
      if (!c) return;
      c.width = Math.round(canvasW * dpr);
      c.height = Math.round((canvasW / SPIDER_RATIO) * dpr);
    });
    drawFrame();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasW]);

  // Coloca tudo na posição inicial: texto escondido, herói acima da seção
  // e peça fora da tela, à esquerda (com folga extra porque entra inclinada).
  const reset = () => {
    runRef.current += 1;
    controlsRef.current.forEach((c) => c.stop());
    controlsRef.current = [];
    if (!layout) return;
    const spiderH = layout.spider.w / SPIDER_RATIO;
    const stageTop = stageRef.current?.offsetTop ?? 0;
    setTextShown(false);
    frame.set(0);
    webProgress.set(0);
    webOpacity.set(0);
    spiderScaleY.set(1);
    spiderY.set(-(stageTop + layout.spider.y + spiderH + 80));
    pieceX.set(-(layout.piece.x + layout.piece.w * 1.6 + 60));
    pieceY.set(-PIECE_START_LIFT);
    pieceRotate.set(-22);
  };

  const play = async () => {
    reset();
    const run = runRef.current;
    const alive = () => runRef.current === run;
    const go = (value, to, options) => {
      const control = animate(value, to, options);
      controlsRef.current.push(control);
      return control;
    };
    // Toca o vídeo do quadro atual até `to`, na velocidade normal (ou em `duration` segundos).
    const playTo = (to, duration = (to - frame.get()) / FPS) => go(frame, to, { duration, ease: 'linear' });

    // 1. O texto aparece aos poucos (enquanto isso, os quadros terminam de carregar).
    setTextShown(true);
    await Promise.all([wait(1100), loadFrames()]);
    if (!alive()) return;
    // 2. O herói cai do alto e aterrissa agachado, com um leve impacto; o vídeo começa no pouso.
    await go(spiderY, 0, { duration: 0.6, ease: [0.55, 0, 1, 0.45] });
    if (!alive()) return;
    go(spiderScaleY, [1, 0.9, 1.02, 1], { duration: 0.45, times: [0, 0.25, 0.65, 1], ease: 'easeOut' });
    await playTo(FRAME_AIM);
    if (!alive()) return;
    // 3. Solta a teia para fora da tela, devagar (ele fica parado com o braço esticado).
    webOpacity.set(1);
    await Promise.all([
      go(webProgress, 1, { duration: 0.9, ease: [0.25, 0.6, 0.35, 1] }),
      playTo(FRAME_FIST, 0.9),
    ]);
    if (!alive()) return;
    await wait(250);
    if (!alive()) return;
    // 4. Fecha a mão e puxa: a teia segue o punho e a peça entra balançando
    //    quando o braço vem até o peito.
    playTo(LAST_FRAME);
    await wait(((FRAME_PULL - FRAME_FIST) / FPS) * 1000);
    if (!alive()) return;
    go(pieceX, 0, { type: 'spring', stiffness: 55, damping: 13, mass: 1 });
    go(pieceY, 0, { duration: 1.1, ease: [0.5, 0, 0.3, 1] });
    go(pieceRotate, 0, { type: 'spring', stiffness: 60, damping: 5, restDelta: 0.05 });
    // 5. A peça parou e o braço sai do peito: a teia se solta.
    await wait(((FRAME_RELEASE - FRAME_PULL) / FPS) * 1000);
    if (!alive()) return;
    await go(webOpacity, 0, { duration: 0.5 });
  };

  // Posição inicial assim que o tamanho da cena é conhecido.
  const hasLayout = Boolean(layout);
  useEffect(() => {
    if (hasLayout && !playedRef.current) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasLayout]);

  useEffect(() => {
    if (!hasLayout) return;
    if (isInView && !playedRef.current) {
      playedRef.current = true;
      play();
    } else if (!isAnyVisible && playedRef.current) {
      // Saiu por baixo da tela (a pessoa voltou para cima): prepara para repetir.
      const top = sceneRef.current?.getBoundingClientRect().top ?? 0;
      if (top > 0) {
        playedRef.current = false;
        reset();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInView, isAnyVisible, hasLayout]);

  // Pontas da teia, recalculadas a cada quadro.
  const web = useTransform(
    [pieceX, pieceY, frame, webProgress],
    ([px, py, f, progress]) => {
      if (!layout) return { x1: 0, y1: 0, x2: 0, y2: 0 };
      const { spider, piece } = layout;
      const spiderH = spider.w / SPIDER_RATIO;
      const [hx, hy] = HAND_TRACK[Math.min(Math.round(f), HAND_TRACK.length - 1)];
      const x1 = spider.x + hx * spider.w;
      const y1 = spider.y + hy * spiderH;
      const tx = piece.x + px + PIECE_ANCHOR.x * piece.w;
      const ty = piece.y + py + PIECE_ANCHOR.y * (piece.w / PIECE_RATIO);
      return { x1, y1, x2: x1 + (tx - x1) * progress, y2: y1 + (ty - y1) * progress };
    },
  );
  const webPaths = useTransform(web, buildWebPaths);
  const webCore = useTransform(webPaths, (p) => p.core);
  const webStrands = useTransform(webPaths, (p) => p.strands);
  const webFibers = useTransform(webPaths, (p) => p.fibers);

  const WEB = (
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <motion.g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ opacity: webOpacity, filter: 'drop-shadow(0 0 1px rgba(255,255,255,0.25))' }}
      >
        <motion.path d={webFibers} stroke="rgba(232,228,220,0.6)" strokeWidth={0.7} />
        <motion.path d={webCore} stroke="#e9e4da" strokeWidth={1.6} />
        <motion.path d={webStrands} stroke="rgba(255,255,255,0.9)" strokeWidth={0.75} />
      </motion.g>
    </svg>
  );

  const spiderStyle = layout && {
    left: layout.spider.x,
    top: layout.spider.y,
    width: layout.spider.w,
    height: layout.spider.w / SPIDER_RATIO,
    y: spiderY,
    scaleY: spiderScaleY,
    transformOrigin: '50% 100%',
    filter: 'drop-shadow(0 18px 22px rgba(0,0,0,0.45))',
  };

  return (
    <section
      id="herois"
      className="relative overflow-hidden bg-brand-cacao"
      aria-label="Super-heróis em biscuit"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 60% 55% at 62% 78%, rgba(176,72,95,0.35), transparent 70%), radial-gradient(ellipse 45% 40% at 22% 85%, rgba(255,255,255,0.07), transparent 70%)',
      }}
    >
      <div ref={sceneRef} className="relative">
        {/* Texto: em cima no celular; no alto à esquerda, sobre a cena, a partir do tablet. */}
        <div className="relative z-20 px-6 pt-20 md:absolute md:inset-x-0 md:top-0 md:px-margin-edge md:pt-20">
          <motion.div
            className="mx-auto max-w-container-max"
            initial="hidden"
            animate={textShown ? 'shown' : 'hidden'}
            variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.22 } } }}
          >
            <div className="max-w-[440px] md:max-w-[620px]">
              <motion.span
                variants={TEXT_ITEM}
                className="block font-label-caps text-label-caps uppercase tracking-widest text-brand-gold"
              >
                Super-heróis
              </motion.span>
              <motion.h2
                variants={TEXT_ITEM}
                className="mt-3 font-headline-lg text-headline-lg-mobile md:text-headline-lg text-white"
              >
                Personagens que saem da tela.
              </motion.h2>
              <motion.p
                variants={TEXT_ITEM}
                className="mt-4 max-w-[500px] font-brand-body text-[15px] md:text-lg leading-relaxed text-white/75"
              >
                Os heróis preferidos da criança, feitos à mão, peça por peça, com o nome dela e todos os
                detalhes do tema.
              </motion.p>
              <motion.a
                variants={TEXT_ITEM}
                href="#orcamento"
                onClick={(e) => scrollToSection(e, '#orcamento')}
                className="mt-6 inline-block rounded-full bg-brand-rose px-6 py-3 font-brand-body text-[15px] font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:text-base"
              >
                Quero o herói da minha festa
              </motion.a>
            </div>
          </motion.div>
        </div>

        <div ref={stageRef} className="relative" style={{ height: layout ? layout.height : 480 }}>
          {layout && (
            <>

              {/* Peça: gira em torno do ponto onde a teia prende. */}
              <motion.img
                src={pecaJoaoPedro}
                alt="Topo de bolo de biscuit: menino com roupa de Homem-Aranha pendurado na teia, número 9 e o nome João Pedro"
                className="absolute select-none"
                draggable={false}
                style={{
                  left: layout.piece.x,
                  top: layout.piece.y,
                  width: layout.piece.w,
                  x: pieceX,
                  y: pieceY,
                  rotate: pieceRotate,
                  transformOrigin: `${PIECE_ANCHOR.x * 100}% ${PIECE_ANCHOR.y * 100}%`,
                  filter: 'drop-shadow(0 18px 22px rgba(0,0,0,0.45))',
                }}
              />

              {/* Herói: vídeo com fundo transparente, desenhado quadro a quadro. */}
              <motion.div className="absolute" style={spiderStyle} aria-hidden="true">
                <canvas ref={canvasRef} className="block h-full w-full" />
              </motion.div>

              {/* Teia na frente do herói: sai do pulso ao atirar e entra no punho ao puxar. */}
              {WEB}

              {/* Mão fechada por cima da teia (mesma posição e movimento do herói). */}
              <motion.div className="pointer-events-none absolute" style={{ ...spiderStyle, filter: 'none' }} aria-hidden="true">
                <canvas ref={handCanvasRef} className="block h-full w-full" />
              </motion.div>

            </>
          )}
        </div>
      </div>
    </section>
  );
}
