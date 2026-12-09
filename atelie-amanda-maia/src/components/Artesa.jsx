import { useCallback, useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import useMediaQuery from '../hooks/useMediaQuery.js';
import bonecaSrc from '../assets/artesa/boneca.webp';
import amandaSrc from '../assets/artesa/amanda-atelie.webp';

/**
 * Seção "Conheça a artesã": a boneca de biscuit aparece inteira; com a
 * rolagem, a câmera mergulha no olho esquerdo dela (à direita de quem olha).
 * Dentro da íris surge a Amanda no ateliê, e o "buraco" do olho cresce até
 * a foto dela ocupar a seção inteira.
 *
 * Tudo desenhado num <canvas> a partir de duas imagens (nada de vídeo).
 * Medidas em pixels das imagens originais (1672x941).
 */
const DOLL = { w: 1672, h: 941 };
/** Centro e raio da íris do olho esquerdo da boneca. */
const EYE = { x: 904, y: 275, r: 25 };
/** Brilhos do olho (desenhados por cima da Amanda, para parecer reflexo). */
const HIGHLIGHTS = [
  { x: 887, y: 270, r: 3.6 },
  { x: 911, y: 268, r: 2.4 },
];
/** Largura da boneca na imagem (para caber na tela no começo). */
const DOLL_WIDTH = 580;
const AMANDA = { w: 1672, h: 941 };
/**
 * Ponto da foto da Amanda que fica sempre no centro do olho (rosto, um pouco
 * acima do queixo). O cabelo encosta no topo da foto, então `HEAD_TOP` é a
 * distância desse ponto até o topo: com ela a cabeça cabe inteira na íris.
 */
const FACE = { x: 1105, y: 250 };
const HEAD_TOP = 250;

/** Cor do fundo da foto da boneca (cantos), usada para completar a tela. */
const DOLL_BG = '#EED7E2';

/** Trechos da rolagem (0 a 1). */
const ZOOM = [0.08, 0.7];
/** A Amanda começa a aparecer na íris com este raio (px na tela) e fica opaca neste. */
const REVEAL_R = [45, 150];

const SPRING = { stiffness: 80, damping: 20, mass: 1, restDelta: 0.0005 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smoothstep = (v) => {
  const p = clamp01(v);
  return p * p * (3 - 2 * p);
};
const lerp = (a, b, t) => a + (b - a) * t;

/** Altura atual do header fixo, para a área fixa ocupar exatamente o resto da tela. */
function useHeaderHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const header = document.querySelector('header');
    if (!header) return undefined;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.target.offsetHeight));
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  return height;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function scrollToSection(event, href) {
  event.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
}

/** Posições que dependem do tamanho da tela. */
function computeLayout(W, H, isMobile) {
  // Boneca inteira, com o topo da imagem colado no topo da tela: o laço encosta
  // na borda de cima da foto, então não dá para completar acima dele. Embaixo o
  // fundo é liso e é completado esticando a última linha.
  // Celular: boneca menor, texto de abertura embaixo dela.
  const s0 = Math.min((H * (isMobile ? 0.68 : 0.9)) / DOLL.h, (W * 0.92) / DOLL_WIDTH);
  const dollX = W / 2 - (DOLL.w / 2) * s0;
  const dollY = 0;
  const eye0 = { x: dollX + EYE.x * s0, y: dollY + EYE.y * s0 };
  // Foto da Amanda no fim: cobre a tela, alinhada pelo topo (nunca corta a
  // cabeça; se sobrar, corta embaixo). No celular o rosto fica no meio.
  const sA = Math.max(W / AMANDA.w, H / AMANDA.h);
  const focusX = isMobile ? (FACE.x / AMANDA.w) * 1.05 : 0.5;
  const ax = (W - AMANDA.w * sA) * Math.min(1, focusX);
  const ay = 0;
  const faceFinal = { x: ax + FACE.x * sA, y: ay + FACE.y * sA };
  // O olho termina onde fica o rosto na foto final; o zoom acaba quando a íris
  // cobre a tela inteira a partir desse ponto.
  const farthest = Math.hypot(Math.max(faceFinal.x, W - faceFinal.x), Math.max(faceFinal.y, H - faceFinal.y));
  const zoomK = (farthest * 1.1) / (EYE.r * s0);
  // Zoom (S) em que a foto da Amanda chega ao tamanho final (raio da íris = HEAD_TOP * sA).
  const fullK = Math.max(1.01, (HEAD_TOP * sA) / (EYE.r * s0));
  return { W, H, s0, eye0, zoomK, fullK, sA, ax, ay, faceFinal };
}

/**
 * Cores das bordas da foto da boneca (média de faixas), para completar a tela
 * com degradês lisos em vez de esticar pixels (que formavam listras).
 */
function sampleEdges(img) {
  const N = 24;
  const c = document.createElement('canvas');
  c.width = N;
  c.height = 1;
  const cx = c.getContext('2d', { willReadFrequently: true });
  // Faixa de 4 px da borda, reduzida a N cores (média de cada trecho).
  const strip = (sx, sy, sw, sh, vertical) => {
    cx.save();
    if (vertical) {
      // Coluna: gira para caber na linha de N pixels.
      cx.translate(N, 0);
      cx.rotate(Math.PI / 2);
      cx.drawImage(img, sx, sy, sw, sh, 0, 0, 1, N);
    } else {
      cx.drawImage(img, sx, sy, sw, sh, 0, 0, N, 1);
    }
    cx.restore();
    const d = cx.getImageData(0, 0, N, 1).data;
    const colors = Array.from({ length: N }, (_, i) => `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`);
    return vertical ? colors.reverse() : colors;
  };
  return {
    bottom: strip(0, img.naturalHeight - 4, img.naturalWidth, 4, false),
    left: strip(0, 0, 4, img.naturalHeight, true),
    right: strip(img.naturalWidth - 4, 0, 4, img.naturalHeight, true),
  };
}

function gradient(ctx, x0, y0, x1, y1, colors) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

/** Desenha a foto da boneca e completa o resto da tela com as cores das bordas. */
function drawDoll(ctx, img, edges, x, y, s, W, H) {
  const w = DOLL.w * s;
  const h = DOLL.h * s;
  if (x > 0 || y > 0 || x + w < W || y + h < H) {
    ctx.fillStyle = DOLL_BG;
    ctx.fillRect(0, 0, W, H);
    if (edges) {
      if (y + h < H) {
        ctx.fillStyle = gradient(ctx, x, 0, x + w, 0, edges.bottom);
        ctx.fillRect(0, y + h - 1, W, H - y - h + 1);
      }
      if (x > 0) {
        ctx.fillStyle = gradient(ctx, 0, y, 0, y + h, edges.left);
        ctx.fillRect(0, 0, x + 1, H);
      }
      if (x + w < W) {
        ctx.fillStyle = gradient(ctx, 0, y, 0, y + h, edges.right);
        ctx.fillRect(x + w - 1, 0, W - x - w + 1, H);
      }
    }
  }
  ctx.drawImage(img, x, y, w, h);
}

function ArtesaScroll({ isMobile }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const imagesRef = useRef({ doll: null, amanda: null, edges: null });
  const layoutRef = useRef(null);
  const headerHeight = useHeaderHeight();

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const progress = useSpring(scrollYProgress, SPRING);

  const introOpacity = useTransform(progress, [0.05, 0.14], [1, 0]);
  const finalOpacity = useTransform(progress, [0.66, 0.78], [0, 1]);
  const finalY = useTransform(progress, [0.66, 0.78], [24, 0]);
  const [finalActive, setFinalActive] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const L = layoutRef.current;
    const { doll, amanda, edges } = imagesRef.current;
    if (!canvas || !L || !doll) return;
    const ctx = canvas.getContext('2d');
    const dpr = canvas.width / L.W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';

    const p = progress.get();
    const t = smoothstep((p - ZOOM[0]) / (ZOOM[1] - ZOOM[0]));
    // Zoom exponencial (ritmo constante de "mergulho").
    const S = L.s0 * Math.exp(Math.log(L.zoomK) * t);
    const R = EYE.r * S;
    // O olho anda até o ponto do rosto na foto final e chega lá exatamente
    // quando a foto atinge o tamanho final; daí em diante só a íris cresce.
    const v = smoothstep(Math.log(S / L.s0) / Math.log(L.fullK));
    const C = { x: lerp(L.eye0.x, L.faceFinal.x, v), y: lerp(L.eye0.y, L.faceFinal.y, v) };
    const covered = R >= Math.hypot(Math.max(C.x, L.W - C.x), Math.max(C.y, L.H - C.y));

    const reveal = amanda ? smoothstep((R - REVEAL_R[0]) / (REVEAL_R[1] - REVEAL_R[0])) : 0;
    // Foto da Amanda com o rosto SEMPRE no centro do olho; a cabeça encosta
    // por dentro no topo da íris e cresce junto até o tamanho final.
    const kA = Math.min(L.sA, R / HEAD_TOP);
    const drawAmanda = () =>
      ctx.drawImage(amanda, C.x - FACE.x * kA, C.y - FACE.y * kA, AMANDA.w * kA, AMANDA.h * kA);

    if (covered && reveal >= 1) {
      drawAmanda();
      return;
    }

    drawDoll(ctx, doll, edges, C.x - EYE.x * S, C.y - EYE.y * S, S, L.W, L.H);

    if (reveal > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(C.x, C.y, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = reveal;
      drawAmanda();
      // Borda escura da íris, para a foto parecer dentro do olho (some quando o olho cresce).
      const ring = 1 - smoothstep((R - 200) / 400);
      if (ring > 0) {
        const g = ctx.createRadialGradient(C.x, C.y, R * 0.72, C.x, C.y, R);
        g.addColorStop(0, 'rgba(20, 50, 25, 0)');
        g.addColorStop(1, `rgba(20, 50, 25, ${0.75 * ring})`);
        ctx.fillStyle = g;
        ctx.fillRect(C.x - R, C.y - R, R * 2, R * 2);
      }
      ctx.restore();
    }

    // Brilhos do olho por cima, como reflexo; somem no mergulho.
    const shine = 1 - smoothstep((R - 60) / 120);
    if (shine > 0) {
      ctx.save();
      ctx.globalAlpha = shine * 0.95;
      ctx.fillStyle = '#fff';
      HIGHLIGHTS.forEach((h) => {
        ctx.beginPath();
        ctx.arc(C.x + (h.x - EYE.x) * S, C.y + (h.y - EYE.y) * S, h.r * S, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
  }, [progress]);

  // Carrega as duas imagens quando a seção se aproxima.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        Promise.all([loadImage(bonecaSrc), loadImage(amandaSrc)]).then(([doll, amanda]) => {
          if (cancelled) return;
          imagesRef.current = { doll, amanda, edges: doll ? sampleEdges(doll) : null };
          draw();
        });
      },
      { rootMargin: '150% 0px 150% 0px' },
    );
    observer.observe(section);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [draw]);

  // Resolução do canvas = tamanho na tela (nitidez em telas retina).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      layoutRef.current = computeLayout(rect.width, rect.height, isMobile);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw, isMobile]);

  useMotionValueEvent(progress, 'change', (value) => {
    requestAnimationFrame(draw);
    setFinalActive(value >= 0.72);
  });

  return (
    <section
      id="amanda"
      ref={sectionRef}
      className="relative"
      style={{ height: isMobile ? '420vh' : '450vh', backgroundColor: DOLL_BG }}
      aria-label="Conheça a artesã Amanda Maia"
    >
      <div
        className="sticky overflow-hidden"
        style={{ top: headerHeight, height: `calc(100svh - ${headerHeight}px)` }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          role="img"
          aria-label="Boneca de biscuit; a câmera entra no olho dela e revela a artesã Amanda Maia no ateliê"
        />

        {/* Abertura, sobre a boneca */}
        <motion.div
          className={`pointer-events-none absolute z-10 ${
            isMobile
              ? 'inset-x-0 bottom-0 px-6 pb-10 text-center'
              : 'inset-y-0 left-0 flex w-[34%] flex-col justify-center pl-[6vw]'
          }`}
          style={{ opacity: introOpacity }}
        >
          <p className="font-brand-display italic text-lg lg:text-2xl text-brand-rose">conheça a artesã</p>
          <h2 className="mt-1 lg:mt-3 font-brand-display font-medium text-[30px] leading-[1.08] lg:text-[52px] lg:leading-[1.04] tracking-[-0.01em] text-brand-cacao">
            Cada peça nasce de um olhar de amor.
          </h2>
          <p className="mt-2 lg:mt-4 font-brand-body text-[15px] lg:text-lg text-brand-cacao-soft">
            Olhe bem de pertinho e descubra quem está por trás dele…
          </p>
        </motion.div>

        {/* Final, sobre a foto da Amanda */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            opacity: finalOpacity,
            background: isMobile
              ? 'linear-gradient(to top, rgba(28,18,20,0.92) 0%, rgba(28,18,20,0.75) 38%, rgba(28,18,20,0) 62%)'
              : 'linear-gradient(90deg, rgba(28,18,20,0.88) 0%, rgba(28,18,20,0.7) 34%, rgba(28,18,20,0) 58%)',
          }}
        />
        <motion.div
          className={`absolute z-20 ${
            isMobile
              ? 'inset-x-0 bottom-0 px-6 pb-8'
              : 'inset-y-0 left-0 flex w-[46%] max-w-[640px] flex-col justify-center pl-[6vw] pr-8'
          }`}
          style={{ opacity: finalOpacity, y: finalY, pointerEvents: finalActive ? 'auto' : 'none' }}
          aria-hidden={!finalActive}
        >
          <p className="font-brand-display italic text-lg lg:text-2xl text-brand-gold">por trás de cada olhar</p>
          <h2 className="mt-1 lg:mt-3 font-brand-display font-medium text-[32px] leading-[1.05] lg:text-[60px] lg:leading-[1.02] tracking-[-0.01em] text-white">
            Prazer, eu sou a Amanda.
          </h2>
          <p className="mt-3 lg:mt-5 font-brand-display italic text-lg lg:text-2xl text-white/85">
            “Modelando com amor, uma lembrança da sua vida.”
          </p>
          <p className="mt-3 lg:mt-5 font-brand-body text-[14px] lg:text-[17px] leading-relaxed text-white/75">
            Há mais de 12 anos transformo sentimentos em peças únicas de biscuit. Cada topo de bolo,
            cada noivinho, cada lembrancinha é feito à mão, do primeiro detalhe ao último olhar.
          </p>
          <div className="mt-4 lg:mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href="#orcamento"
              onClick={(e) => scrollToSection(e, '#orcamento')}
              tabIndex={finalActive ? 0 : -1}
              className="inline-block rounded-full bg-brand-rose px-6 py-3 lg:px-8 lg:py-4 font-brand-body text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              Quero uma peça da Amanda
            </a>
            <span className="font-brand-body text-[13px] lg:text-sm text-white/70">
              <strong className="font-brand-display text-2xl lg:text-3xl font-medium text-brand-gold">12+</strong>{' '}
              anos criando em biscuit
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default function Artesa() {
  const isDesktop = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 4/3)');
  return <ArtesaScroll key={isDesktop ? 'desktop' : 'mobile'} isMobile={!isDesktop} />;
}
