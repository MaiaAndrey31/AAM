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
import { astronautaSequence, astronautaStages } from '../config/astronautaSequence.js';
import { stageIndexAt } from '../config/heroStages.js';

/** Cor do céu no topo do vídeo: o fundo da seção emenda com a imagem. */
const SPACE = '#051036';

const sequenceLabel =
  'Astronauta de biscuit caminhando na lua, acenando e pulando até a vela de número 1 com o nome Pedro';

/**
 * Mola: a animação segue a rolagem com um leve atraso e desacelera ao parar.
 * Um pouco mais firme que a do hero, para alcançar a pose final antes de a
 * tela destravar.
 */
const SPRING = { stiffness: 80, damping: 20, mass: 1, restDelta: 0.0005 };

/**
 * O vídeo termina neste ponto da rolagem; o resto da seção segura a pose final.
 * Assim a mola alcança o último quadro antes de a tela destravar, e o
 * astronauta já está parado quando a seção começa a subir.
 */
const VIDEO_END = 0.75;

/**
 * Rolagem extra no fim da seção: a cena continua fixa (na pose final) enquanto
 * a seção seguinte (Portfolio) sobe por cima dela, como uma folha. O Portfolio
 * tem margem negativa do mesmo tamanho (-mt-[100svh]) para começar a subir aqui.
 */
const COVER_LENGTH = '100svh';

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

function StageText({ stage, isLast }) {
  return (
    <>
      <p className="font-brand-display italic text-lg lg:text-2xl text-brand-lilac">{stage.label}</p>
      <h3 className="mt-1 lg:mt-3 font-brand-display font-medium text-[28px] leading-[1.08] lg:text-[56px] lg:leading-[1.04] tracking-[-0.01em] text-white">
        {stage.title}
      </h3>
      <p className="mt-2 lg:mt-5 max-w-md font-brand-body text-[15px] lg:text-lg leading-relaxed text-white/75">
        {stage.text}
      </p>
      {isLast && (
        <a
          href="#orcamento"
          onClick={(e) => scrollToSection(e, '#orcamento')}
          className="mt-4 lg:mt-8 inline-block rounded-full bg-brand-rose px-6 py-3 lg:px-8 lg:py-4 font-brand-body text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Quero uma peça assim
        </a>
      )}
    </>
  );
}

/**
 * Seção fixa na tela enquanto a pessoa rola: o astronauta vem andando pela
 * lua, acena e pula na vela, e o texto acompanha cada etapa.
 * Desktop: vídeo ocupando a tela, texto à esquerda sobre o céu.
 * Celular: texto em cima, cena embaixo.
 */
function AstronautaScroll({ sequence, isMobile }) {
  const sectionRef = useRef(null);
  // Trecho da rolagem que comanda o vídeo (sem a parte em que o Portfolio cobre a cena).
  const trackRef = useRef(null);
  const headerHeight = useHeaderHeight();
  const [stageIndex, setStageIndex] = useState(0);
  // Só baixa os quadros quando a seção está chegando perto da tela.
  const isNear = useInView(sectionRef, { once: true, margin: '150% 0px 150% 0px' });
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ['start start', 'end end'] });
  const videoProgress = useTransform(scrollYProgress, [0, VIDEO_END], [0, 1], { clamp: true });
  const progress = useSpring(videoProgress, SPRING);

  useMotionValueEvent(progress, 'change', (value) =>
    setStageIndex(stageIndexAt(value, sequence.stageStarts)),
  );

  const stage = astronautaStages[stageIndex];
  const isLast = stageIndex === astronautaStages.length - 1;

  const textBlock = (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={stageIndex}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        <StageText stage={stage} isLast={isLast} />
      </motion.div>
    </AnimatePresence>
  );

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
      id="astronauta"
      ref={sectionRef}
      className="relative"
      style={{ height: `calc(${sequence.scrollLength} + ${COVER_LENGTH})`, backgroundColor: SPACE }}
      aria-label="Do espaço para a festa: um astronauta de biscuit"
    >
      <div
        ref={trackRef}
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{ height: sequence.scrollLength }}
        aria-hidden="true"
      />
      <div
        className="sticky overflow-hidden"
        style={{ top: headerHeight, height: `calc(100svh - ${headerHeight}px)` }}
      >
        {isMobile ? (
          <div className="flex h-full flex-col">
            <div className="relative z-10 min-h-[220px] px-6 pt-8 pb-2">{textBlock}</div>
            <div className="relative min-h-0 flex-1">
              {canvas}
              {/* Emenda suave entre o fundo do texto e o céu do vídeo. */}
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-16"
                style={{ background: `linear-gradient(${SPACE}, transparent)` }}
              />
            </div>
          </div>
        ) : (
          <>
            <div className="absolute inset-0">{canvas}</div>
            {/* Escurece o lado esquerdo do céu para o texto ficar legível. */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-[55%]"
              style={{ background: `linear-gradient(90deg, ${SPACE}cc 0%, ${SPACE}66 55%, transparent 100%)` }}
            />
            <div className="relative z-10 mx-auto flex h-full max-w-container-max flex-col justify-center px-6 lg:px-margin-edge">
              <div className="max-w-[400px] xl:max-w-[460px]">
                <div className="min-h-[340px]">{textBlock}</div>
                <ol className="mt-10 flex gap-2" aria-hidden="true">
                  {astronautaStages.map((s, i) => (
                    <li
                      key={s.label}
                      className={`h-[2px] w-8 transition-colors duration-500 ${i <= stageIndex ? 'bg-brand-gold' : 'bg-white/20'}`}
                    />
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default function Astronauta() {
  // Mesmo critério do hero: tela larga o suficiente para texto e cena lado a lado.
  const isDesktop = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 4/3)');
  const device = isDesktop ? 'desktop' : 'mobile';

  return <AstronautaScroll key={device} sequence={astronautaSequence[device]} isMobile={!isDesktop} />;
}
