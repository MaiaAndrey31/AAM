import { useEffect, useRef } from 'react';
import { animate } from 'framer-motion';
import emblema from '../assets/logo/emblema.webp';
import nome from '../assets/logo/nome.webp';
import { loaderSequence, loaderTiming } from '../config/loaderSequence.js';

/** Posição de cada parte dentro do quadrado da logo (1254x1254). */
const part = (x, y, w, h) => ({
  left: `${(x / 1254) * 100}%`,
  top: `${(y / 1254) * 100}%`,
  width: `${(w / 1254) * 100}%`,
  height: `${(h / 1254) * 100}%`,
});
const EMBLEMA_BOX = part(85, 25, 1105, 895);
const NOME_BOX = part(70, 950, 1115, 240);

const EASE_FLIGHT = [0.65, 0, 0.2, 1];

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.fetchPriority = 'high'; // na frente dos quadros do hero
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** Carrega e já decodifica, para a animação não engasgar ao desenhar. */
const loadDecoded = (src) => loadImage(src).then((img) => img.decode().then(() => img, () => img));

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Desenha a boneca na tela inteira, alinhada à logo. `drop` = queda extra (px do vídeo). */
function drawDoll(canvas, logoEl, img, [x, y, w, h], drop = 0) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(window.innerWidth * dpr);
  const height = Math.round(window.innerHeight * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const { logoBox } = loaderSequence;
  const box = logoEl.getBoundingClientRect();
  const scale = box.width / logoBox.size;
  const top = box.top + (y + drop - logoBox.y) * scale;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, box.left + (x - logoBox.x) * scale, top, w * scale, h * scale);
  return top < window.innerHeight; // ainda visível?
}

/**
 * Abertura: logo com a boneca → ela pula para fora da tela → a logo viaja até o menu.
 *
 * onReveal: o site por baixo pode começar a entrar.
 * onDone: a logo chegou ao menu; o loader pode sair da página.
 * Um clique/toque pula a animação.
 */
export default function Loader({ onReveal, onDone }) {
  const rootRef = useRef(null);
  const backdropRef = useRef(null);
  const logoRef = useRef(null);
  const emblemaRef = useRef(null);
  const nomeRef = useRef(null);
  const canvasRef = useRef(null);
  const callbacksRef = useRef({ onReveal, onDone });

  useEffect(() => {
    callbacksRef.current = { onReveal, onDone };
  }, [onReveal, onDone]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const logo = logoRef.current;
    const { frames, fps, fall, getFrameSrc } = loaderSequence;
    let cancelled = false;
    let leaving = false;
    let rafId = 0;

    // A página por baixo não rola enquanto a abertura está na tela.
    const blockScroll = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    root.addEventListener('wheel', blockScroll, { passive: false });
    root.addEventListener('touchmove', blockScroll, { passive: false });

    const leave = async () => {
      if (leaving || cancelled) return;
      leaving = true;
      cancelAnimationFrame(rafId);
      callbacksRef.current.onReveal();

      const seconds = loaderTiming.flight / 1000;
      const from = emblemaRef.current.getBoundingClientRect();
      const target = document.querySelector('[data-nav-logo]')?.getBoundingClientRect();
      animate(canvas, { opacity: 0 }, { duration: 0.2 });
      animate(nomeRef.current, { opacity: 0 }, { duration: 0.3 });
      animate(backdropRef.current, { opacity: 0 }, { duration: seconds * 0.8, ease: 'easeInOut' });
      const flight = target?.width
        ? {
            x: target.left + target.width / 2 - (from.left + from.width / 2),
            y: target.top + target.height / 2 - (from.top + from.height / 2),
            scale: target.width / from.width,
          }
        : { opacity: 0 };
      await animate(emblemaRef.current, flight, { duration: seconds, ease: EASE_FLIGHT });
      if (!cancelled) callbacksRef.current.onDone();
    };

    const play = (images) =>
      new Promise((resolve) => {
        const last = frames.length - 1;
        let start = 0;
        const tick = (now) => {
          if (cancelled || leaving) return;
          if (!start) start = now;
          const position = ((now - start) / 1000) * fps;
          const index = Math.min(Math.floor(position), last);
          const t = Math.max(0, position - last); // quadros de queda livre
          const visible = drawDoll(
            canvas,
            logo,
            images[index],
            frames[index],
            fall.speed * t + (fall.acceleration * t * t) / 2,
          );
          if (visible) rafId = requestAnimationFrame(tick);
          else resolve();
        };
        rafId = requestAnimationFrame(tick);
      });

    const run = async () => {
      const first = loadDecoded(getFrameSrc(0));
      const parts = [emblemaRef.current, nomeRef.current].map((img) => img.decode());
      // A logo tem prioridade: os outros quadros só são pedidos depois dela.
      const all = Promise.all([first, ...parts]).then(([img]) =>
        Promise.all([img, ...frames.slice(1).map((_, i) => loadDecoded(getFrameSrc(i + 1)))]),
      );
      const timeout = wait(loaderTiming.maxWait).then(() => null);

      // Logo e boneca aparecem juntas.
      const shown = Promise.all([first, ...parts])
        .then(([img]) => {
          if (cancelled || leaving) return;
          drawDoll(canvas, logo, img, frames[0]);
          animate([logo, canvas], { opacity: 1 }, { duration: 0.45, ease: 'easeOut' });
          return wait(loaderTiming.minLogo);
        })
        .catch(() => {});

      const images = await Promise.race([all, timeout]).catch(() => null);
      if (images) await shown;
      if (cancelled || leaving) return;
      if (images) {
        await play(images);
        await wait(loaderTiming.hold);
      }
      leave();
    };

    root.addEventListener('click', leave);
    run();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      root.removeEventListener('wheel', blockScroll);
      root.removeEventListener('touchmove', blockScroll);
      root.removeEventListener('click', leave);
    };
  }, []);

  return (
    <div ref={rootRef} className="fixed inset-0 z-[9000] overflow-hidden" role="status" aria-label="Abrindo o site do Ateliê Amanda Maia">
      <div ref={backdropRef} className="absolute inset-0 bg-brand-porcelain" />
      <div
        ref={logoRef}
        className="absolute left-1/2 top-1/2 aspect-square w-[min(92vw,72svh,600px)] -translate-x-1/2 -translate-y-1/2 opacity-0"
      >
        <img ref={emblemaRef} src={emblema} fetchPriority="high" alt="" className="absolute max-w-none will-change-transform" style={EMBLEMA_BOX} />
        <img ref={nomeRef} src={nome} fetchPriority="high" alt="" className="absolute max-w-none" style={NOME_BOX} />
      </div>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-0" aria-hidden="true" />
    </div>
  );
}
