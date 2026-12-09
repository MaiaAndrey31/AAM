import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import ScrollSequence from './ScrollSequence.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import {
  FUTEBOL_BACKDROP,
  FUTEBOL_BLACK,
  futebolSequence,
  futebolStages,
} from '../config/futebolSequence.js';
import { stageIndexAt } from '../config/heroStages.js';

const sequenceLabel =
  'Menino de biscuit com a camisa do time desce da bola, chuta e a bola vem na direção da tela até cobrir tudo';

/** Mesma mola da seção do astronauta: segue a rolagem e para na pose final antes de destravar. */
const SPRING = { stiffness: 80, damping: 20, mass: 1, restDelta: 0.0005 };

/** O vídeo termina neste ponto da rolagem; o resto segura a tela preta com o texto final. */
const VIDEO_END = 0.82;

const LAST = futebolStages.length - 1;

/**
 * Celular: trecho do vídeo em que a cena quadrada cresce até cobrir a tela
 * inteira (a bola vindo na câmera). Mesmo trecho do zoom do desktop.
 */
const MOBILE_ZOOM = [0.76, 0.9];
const smoothstep = (v) => {
  const p = Math.min(1, Math.max(0, v));
  return p * p * (3 - 2 * p);
};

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

function scrollToSection(event, href) {
  event.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
}

/** Texto das etapas com o menino em cena (letra escura sobre o fundo claro do vídeo). */
function SideText({ stageIndex }) {
  const stage = futebolStages[stageIndex];
  return (
    <AnimatePresence mode="wait" initial={false}>
      {stage.title && stageIndex !== LAST && (
        <motion.div
          key={stageIndex}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        >
          <p className="font-brand-display italic text-lg lg:text-2xl text-brand-rose">{stage.label}</p>
          <h3 className="mt-1 lg:mt-3 font-brand-display font-medium text-[28px] leading-[1.08] lg:text-[48px] lg:leading-[1.04] tracking-[-0.01em] text-brand-cacao">
            {stage.title}
          </h3>
          {stage.text && (
            <p className="mt-2 lg:mt-5 font-brand-body text-[15px] lg:text-lg leading-relaxed text-brand-cacao-soft">
              {stage.text}
            </p>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Texto final, centralizado sobre a tela preta depois que a bola cobre a câmera. */
function FinalText({ opacity, active }) {
  const stage = futebolStages[LAST];
  return (
    <motion.div
      className="absolute inset-0 z-20 flex items-center justify-center px-6 text-center"
      style={{ opacity, pointerEvents: active ? 'auto' : 'none' }}
      aria-hidden={!active}
    >
      <div className="max-w-2xl">
        <p className="font-brand-display italic text-xl lg:text-3xl text-brand-gold">{stage.label}</p>
        <h3 className="mt-2 lg:mt-4 font-brand-display font-medium text-[38px] leading-[1.05] lg:text-[80px] lg:leading-[1] tracking-[-0.01em] text-white">
          {stage.title}
        </h3>
        <p className="mx-auto mt-4 lg:mt-6 max-w-lg font-brand-body text-[15px] lg:text-lg leading-relaxed text-white/75">
          {stage.text}
        </p>
        <a
          href="#orcamento"
          onClick={(e) => scrollToSection(e, '#orcamento')}
          tabIndex={active ? 0 : -1}
          className="mt-6 lg:mt-10 inline-block rounded-full bg-brand-rose px-6 py-3 lg:px-8 lg:py-4 font-brand-body text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Quero um craque de biscuit
        </a>
      </div>
    </motion.div>
  );
}

/**
 * Seção fixa na tela enquanto a pessoa rola: o menino desce da bola, chuta e
 * a bola vem até cobrir a tela; no preto entra o texto final.
 * Desktop: vídeo ocupando a tela, texto à direita (lado vazio do vídeo).
 * Celular: texto em cima, cena quadrada embaixo, fundo na cor do vídeo.
 */
function FutebolScroll({ sequence, isMobile }) {
  const sectionRef = useRef(null);
  const headerHeight = useHeaderHeight();
  const [stageIndex, setStageIndex] = useState(0);
  // Só baixa os quadros quando a seção está chegando perto da tela.
  const isNear = useInView(sectionRef, { once: true, margin: '150% 0px 150% 0px' });
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  const videoProgress = useTransform(scrollYProgress, [0, VIDEO_END], [0, 1], { clamp: true });
  const progress = useSpring(videoProgress, SPRING);

  // Preto por cima de tudo (no celular cobre também o fundo claro em volta da cena).
  const blackOpacity = useTransform(progress, FUTEBOL_BLACK.veil, [0, 1]);
  const finalOpacity = useTransform(progress, FUTEBOL_BLACK.text, [0, 1]);
  // Véu claro atrás do texto lateral; some quando a bola vem e cobre esse lado.
  const veilOpacity = useTransform(progress, [0.74, 0.84], [1, 0]);

  // Celular: medidas da área fixa e da caixa da cena (sem o zoom), para saber
  // quanto a cena precisa crescer e andar para cobrir a tela toda.
  const stickyRef = useRef(null);
  const sceneBoxRef = useRef(null);
  const geometry = useRef({ scale: 1, dx: 0, dy: 0 });
  useEffect(() => {
    if (!isMobile) return undefined;
    const measure = () => {
      const sticky = stickyRef.current?.getBoundingClientRect();
      const box = sceneBoxRef.current?.getBoundingClientRect();
      if (!sticky || !box) return;
      const side = Math.min(box.width, box.height);
      geometry.current = {
        scale: Math.max(sticky.width / side, sticky.height / side),
        dx: sticky.left + sticky.width / 2 - (box.left + box.width / 2),
        dy: sticky.top + sticky.height / 2 - (box.top + box.height / 2),
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stickyRef.current);
    observer.observe(sceneBoxRef.current);
    return () => observer.disconnect();
  }, [isMobile]);
  const zoomT = useTransform(progress, (v) =>
    smoothstep((v - MOBILE_ZOOM[0]) / (MOBILE_ZOOM[1] - MOBILE_ZOOM[0])),
  );
  const sceneScale = useTransform(zoomT, (t) => 1 + (geometry.current.scale - 1) * t);
  const sceneX = useTransform(zoomT, (t) => geometry.current.dx * t);
  const sceneY = useTransform(zoomT, (t) => geometry.current.dy * t);
  // As bordas esfumadas somem enquanto a cena cresce (no fim, borda reta na tela).
  const sceneMask = useTransform(zoomT, (t) => {
    const v = 8 * (1 - t);
    const h = 6 * (1 - t);
    return `linear-gradient(transparent, #000 ${v}%, #000 ${100 - v}%, transparent), linear-gradient(90deg, transparent, #000 ${h}%, #000 ${100 - h}%, transparent)`;
  });

  useMotionValueEvent(progress, 'change', (value) =>
    setStageIndex(stageIndexAt(value, sequence.stageStarts)),
  );

  const isFinal = stageIndex === LAST;
  const backdrop = `linear-gradient(${FUTEBOL_BACKDROP.top}, ${FUTEBOL_BACKDROP.bottom})`;

  const canvas = (
    <ScrollSequence
      sequence={sequence}
      progress={progress}
      label={sequenceLabel}
      enabled={isNear}
      coarseFirst
      className="h-full w-full"
    />
  );

  return (
    <section
      id="futebol"
      ref={sectionRef}
      className="relative"
      style={{ height: sequence.scrollLength, background: backdrop }}
      aria-label="Tema futebol: um craque de biscuit"
    >
      <div
        ref={stickyRef}
        className="sticky overflow-hidden"
        style={{ top: headerHeight, height: `calc(100svh - ${headerHeight}px)`, background: backdrop }}
      >
        {isMobile ? (
          <div className="flex h-full flex-col">
            <div className="relative z-10 min-h-[190px] px-6 pt-8 pb-2">
              <SideText stageIndex={stageIndex} />
            </div>
            {/* Cena quadrada do maior tamanho que couber; bordas esfumadas no fundo.
                Quando a bola vem, ela cresce até cobrir a tela toda (MOBILE_ZOOM). */}
            <div
              ref={sceneBoxRef}
              className="relative flex min-h-0 flex-1 items-center justify-center [container-type:size]"
            >
              <motion.div
                style={{
                  width: 'min(100cqw, 100cqh)',
                  height: 'min(100cqw, 100cqh)',
                  x: sceneX,
                  y: sceneY,
                  scale: sceneScale,
                  maskImage: sceneMask,
                  WebkitMaskImage: sceneMask,
                  maskComposite: 'intersect',
                  WebkitMaskComposite: 'source-in',
                }}
              >
                {canvas}
              </motion.div>
            </div>
          </div>
        ) : (
          <>
            <div className="absolute inset-0">{canvas}</div>
            <motion.div
              className="pointer-events-none absolute inset-y-0 right-0 w-[42%]"
              style={{
                opacity: veilOpacity,
                background: `linear-gradient(270deg, ${FUTEBOL_BACKDROP.top}e6 0%, ${FUTEBOL_BACKDROP.top}99 55%, transparent 100%)`,
              }}
            />
            {/* Texto colado à direita da tela (não do container): é o lado vazio do vídeo. */}
            <motion.div
              className="relative z-10 flex h-full items-center justify-end pr-[4vw]"
              style={{ opacity: veilOpacity }}
            >
              <div className="w-[290px] 2xl:w-[380px]">
                <div className="min-h-[300px]">
                  <SideText stageIndex={stageIndex} />
                </div>
                <ol className="mt-8 flex gap-2" aria-hidden="true">
                  {futebolStages
                    .filter((s, i) => s.title && i !== LAST)
                    .map((s, i) => (
                      <li
                        key={s.label}
                        className={`h-[2px] w-8 transition-colors duration-500 ${
                          i <= Math.min(stageIndex, 2) ? 'bg-brand-gold' : 'bg-brand-cacao/15'
                        }`}
                      />
                    ))}
                </ol>
              </div>
            </motion.div>
          </>
        )}

        <motion.div
          className="pointer-events-none absolute inset-0 z-10 bg-black"
          style={{ opacity: blackOpacity }}
        />
        <FinalText opacity={finalOpacity} active={isFinal} />
      </div>
    </section>
  );
}

export default function Futebol() {
  // Mesmo critério do hero: tela larga o suficiente para texto e cena lado a lado.
  const isDesktop = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 4/3)');
  const device = isDesktop ? 'desktop' : 'mobile';

  return <FutebolScroll key={device} sequence={futebolSequence[device]} isMobile={!isDesktop} />;
}
