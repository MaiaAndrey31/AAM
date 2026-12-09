import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import ScrollSequence from './ScrollSequence.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';
import { heroSequence } from '../config/heroSequence.js';
import { heroStages, stageIndexAt } from '../config/heroStages.js';
import { intro } from '../config/introTimeline.js';

/** Entrada do vídeo: aparece primeiro, com leve aproximação. */
const videoIntro = {
  hidden: { opacity: 0, scale: 1.04 },
  visible: { opacity: 1, scale: 1, transition: intro.video },
};

/** Textos: entram da esquerda, um após o outro, depois do cabeçalho. */
const contentContainer = {
  hidden: {},
  visible: { transition: { delayChildren: intro.content.delay, staggerChildren: intro.content.stagger } },
};
const contentItem = {
  hidden: { opacity: 0, x: -48 },
  visible: { opacity: 1, x: 0, transition: { duration: intro.content.duration, ease: intro.content.ease } },
};

const sequenceLabel = 'Topo de bolo em biscuit sendo montado peça por peça: número 4 rosa, boneca de vestido rosa e arco de balões';

/** Mola da montagem: menos rigidez = continua por mais tempo depois que a rolagem para. */
const SPRING = { stiffness: 45, damping: 18, mass: 1, restDelta: 0.0005 };

/** Altura atual do header fixo, para o hero ocupar exatamente o resto da tela. */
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

function StageText({ stage }) {
  return (
    <>
      <p className="font-brand-display italic text-xl lg:text-2xl text-brand-rose">{stage.label}</p>
      <p className="mt-2 lg:mt-3 font-brand-display font-medium text-[34px] [@media(max-height:760px)]:text-[30px] leading-[1.05] lg:text-[64px] lg:leading-[1.02] tracking-[-0.01em] text-brand-cacao">
        {stage.title}
      </p>
      <p className="mt-3 [@media(max-height:760px)]:mt-2 lg:mt-5 max-w-md font-brand-body text-base [@media(max-height:760px)]:text-[15px] lg:text-lg leading-relaxed text-brand-cacao-soft">
        {stage.text}
      </p>
    </>
  );
}

function HeroActions() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-5 lg:gap-x-8 gap-y-4 font-brand-body">
      <a
        href="#orcamento"
        onClick={(e) => scrollToSection(e, '#orcamento')}
        className="whitespace-nowrap rounded-full bg-brand-rose px-5 py-3 sm:px-6 lg:px-8 lg:py-4 text-[14px] sm:text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-rose"
      >
        Encomendar minha peça
      </a>
      <a
        href="#portfolio"
        onClick={(e) => scrollToSection(e, '#portfolio')}
        className="whitespace-nowrap border-b border-brand-cacao pb-1 text-[14px] sm:text-[15px] lg:text-base font-medium text-brand-cacao transition-colors hover:border-brand-rose hover:text-brand-rose"
      >
        Ver trabalhos
      </a>
    </div>
  );
}

/**
 * Tela cheia: a peça se monta conforme a rolagem e o texto acompanha cada etapa.
 * Desktop: texto à esquerda, peça à direita. Celular: texto em cima, peça embaixo.
 */
function HeroScroll({ sequence, isMobile, entered }) {
  const entrance = entered ? 'visible' : 'hidden';
  const sectionRef = useRef(null);
  const headerHeight = useHeaderHeight();
  const [stageIndex, setStageIndex] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end end'] });
  // Mola: a montagem segue a rolagem com atraso e desacelera aos poucos ao parar.
  const progress = useSpring(scrollYProgress, SPRING);
  const hintOpacity = useTransform(scrollYProgress, [0, 0.04], [1, 0]);

  useMotionValueEvent(progress, 'change', (value) =>
    setStageIndex(stageIndexAt(value, sequence.stageStarts)),
  );

  const stage = heroStages[stageIndex];

  return (
    <section ref={sectionRef} className="relative bg-brand-porcelain" style={{ height: sequence.scrollLength }}>
      {/* Título fixo para leitores de tela e buscadores; o visual troca por etapa. */}
      <h1 className="sr-only">Ateliê Amanda Maia: topos de bolo e velas em biscuit feitos à mão</h1>

      <div
        className="sticky overflow-hidden"
        style={{ top: headerHeight, height: `calc(100svh - ${headerHeight}px)` }}
      >
        <motion.div className="absolute inset-0" variants={videoIntro} initial="hidden" animate={entrance}>
          <ScrollSequence
            sequence={sequence}
            progress={progress}
            enabled={entered}
            label={sequenceLabel}
            className="h-full w-full"
          />
        </motion.div>

        <div
          className={`relative z-10 mx-auto flex h-full max-w-container-max flex-col px-6 lg:px-margin-edge ${
            isMobile ? 'justify-start pt-6 [@media(max-height:760px)]:pt-4' : 'justify-center'
          }`}
        >
          <motion.div className="max-w-[520px]" variants={contentContainer} initial="hidden" animate={entrance}>
            <motion.div className={isMobile ? 'min-h-[190px] [@media(max-height:760px)]:min-h-[165px]' : 'min-h-[300px]'} variants={contentItem}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={stageIndex}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                >
                  <StageText stage={stage} />
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <motion.div className="mt-4 lg:mt-8" variants={contentItem}>
              <HeroActions />
            </motion.div>

            <motion.ol className="mt-12 hidden lg:flex gap-2" aria-hidden="true" variants={contentItem}>
              {heroStages.map((s, i) => (
                <li
                  key={s.label}
                  className={`h-[2px] w-8 transition-colors duration-500 ${i <= stageIndex ? 'bg-brand-gold' : 'bg-brand-cacao/15'}`}
                />
              ))}
            </motion.ol>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-6 lg:bottom-8 left-1/2 z-10 -translate-x-1/2"
          initial={{ opacity: 0 }}
          animate={{ opacity: entered ? 1 : 0 }}
          transition={{ delay: intro.content.delay + 0.6, duration: 0.8 }}
          aria-hidden="true"
        >
          <motion.p style={{ opacity: hintOpacity }} className="font-brand-display italic text-lg text-brand-cacao-soft">
            role para baixo
          </motion.p>
        </motion.div>
      </div>
    </section>
  );
}

export default function Hero({ entered = true }) {
  // Desktop = tela larga o suficiente para o texto e a peça lado a lado;
  // o resto (celular, tablet em pé) usa o vídeo vertical.
  const isDesktop = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 4/3)');
  const device = isDesktop ? 'desktop' : 'mobile';

  return <HeroScroll key={device} sequence={heroSequence[device]} isMobile={!isDesktop} entered={entered} />;
}
