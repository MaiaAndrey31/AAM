import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  transform,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'framer-motion';
import noivoImg from '../assets/casamento/noivo.webp';
import noivaImg from '../assets/casamento/noiva.webp';
import casalImg from '../assets/casamento/casal.webp';
import buqueImg from '../assets/casamento/buque.webp';

/**
 * Seção "Casamento": o noivo de biscuit desce junto com a página (sem travar a
 * tela), trocando de lado a cada bloco de texto, até pousar ao lado da noiva.
 * Quando ele encaixa, entra a foto da peça real (recortada, sem fundo) com os
 * dois fazendo o coração.
 *
 * As três imagens estão na mesma escala: noiva.webp e casal.webp têm o tamanho
 * da foto do casal (1122x1402) e o noivo tem a posição final abaixo, em frações
 * dessa foto (medida casando o rosto de cada um com a foto do casal).
 */
const STAGE_RATIO = 1402 / 1122;
/** Buquê recortado da imagem da noiva: fica na frente do noivo, como na peça. */
const BOUQUET_IN_STAGE = { left: 0.3458, top: 0.6904, width: 0.2326, height: 0.1876 };
const GROOM_IN_STAGE = { left: 0.0749, top: 0.0613, width: 0.4091, height: 0.7689 };
/** Onde as mãos se encontram na foto do casal (origem dos coraçõezinhos). */
const HEART_POINT = { x: 0.5, y: 0.49 };

/** Fundo da seção, puxado para o tom do fundo da foto do casal. */
const BG = '#F3E3DA';

/** Mola da descida: segue a rolagem com leve atraso e para sem tranco. */
const SPRING_Y = { stiffness: 110, damping: 24, mass: 1, restDelta: 0.3 };
/** Mola da troca de lado: mais solta, com um balanço no fim. */
const SPRING_X = { stiffness: 55, damping: 13, mass: 1, restDelta: 0.3 };

/**
 * Troca para a foto do casal. Só opacidade (barato para o navegador, sem
 * filtros): o casal aparece inteiro por cima e só depois os bonecos sozinhos
 * somem por baixo, para não "piscar". Na volta, o inverso.
 */
const CASAL_IN = { duration: 0.3, ease: 'easeOut' };
const CASAL_OUT = { duration: 0.25, delay: 0.08, ease: 'easeIn' };
const SOLO_OUT = { duration: 0.25, delay: 0.3 };
const SOLO_IN = { duration: 0.08 };
const CASAL_HIDDEN = 0.001;
const GLOW = { duration: 1.05, times: [0, 0.22, 0.38, 1], ease: 'easeOut' };

/** Sombra suave desenhada com gradiente (sem filtro nas imagens). */
const groundShadow = 'radial-gradient(closest-side, rgba(74, 50, 50, 0.28), rgba(74, 50, 50, 0.1) 60%, transparent)';

const stages = [
  {
    label: 'Topo de bolo',
    title: 'Todo topo de bolo começa com uma pessoa só.',
    text: 'Cabelo no lugar, camisa branca e o sorriso de quem já sabe o que vem por aí.',
  },
  {
    label: 'Feito à mão',
    title: 'Cada detalhe é modelado à mão.',
    text: 'A barba, o olhar, o jeitinho de cada um. Nada sai de fôrma: a Amanda esculpe vocês dois do jeito que vocês são.',
  },
  {
    label: 'Para sempre',
    title: 'Até encontrar a outra metade.',
    text: 'Um topo de bolo feito sob medida para o dia mais importante de vocês.',
  },
];

function scrollToSection(event, href) {
  event.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
}

function StageText({ stage, children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.5 }}
      transition={{ duration: 0.7, ease: 'easeOut' }}
      className={`max-w-[440px] ${className}`}
    >
      <p className="font-brand-display italic text-lg lg:text-2xl text-brand-rose">{stage.label}</p>
      <h3 className="mt-1 lg:mt-3 font-brand-display font-medium text-[26px] leading-[1.08] sm:text-[32px] lg:text-[52px] lg:leading-[1.04] tracking-[-0.01em] text-brand-cacao">
        {stage.title}
      </h3>
      <p className="mt-3 lg:mt-5 font-brand-body text-[15px] lg:text-lg leading-relaxed text-brand-cacao-soft">
        {stage.text}
      </p>
      {children}
    </motion.div>
  );
}

/** Coraçõezinhos que sobem do ponto onde as mãos se encontram. */
const HEARTS = [
  { dx: -48, dy: -70, s: 0.7, d: 0 },
  { dx: -22, dy: -115, s: 1, d: 0.1 },
  { dx: 6, dy: -85, s: 0.65, d: 0.2 },
  { dx: 30, dy: -125, s: 0.9, d: 0.05 },
  { dx: 55, dy: -75, s: 0.7, d: 0.25 },
  { dx: -4, dy: -150, s: 0.8, d: 0.32 },
]

/** Brilho nas mãos no instante da troca. Sempre montado e só muda a opacidade (leve para o navegador). */
function SwapGlow({ opacity }) {
  return (
    <motion.div
      className="pointer-events-none absolute z-30 aspect-square w-[46%] rounded-full"
      style={{
        left: `${HEART_POINT.x * 100}%`,
        top: `${HEART_POINT.y * 100}%`,
        x: '-50%',
        y: '-50%',
        opacity,
        willChange: 'opacity',
        background:
          'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,240,236,0.75) 28%, rgba(255,222,228,0.35) 50%, transparent 70%)',
      }}
      aria-hidden="true"
    />
  );
}

/** Coraçõezinhos: estado próprio, para o encaixe não redesenhar a seção inteira. */
function JoinHearts({ joined }) {
  const [burst, setBurst] = useState(0);
  useMotionValueEvent(joined, 'change', (v) => {
    if (v === 1) setBurst((n) => n + 1);
    else setBurst(0);
  });
  return burst > 0 ? <HeartBurst key={burst} /> : null;
}

function HeartBurst() {
  return (
    <div
      className="pointer-events-none absolute z-30"
      style={{ left: `${HEART_POINT.x * 100}%`, top: `${HEART_POINT.y * 100}%` }}
      aria-hidden="true"
    >
      {HEARTS.map((h, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 24 24"
          className="absolute -left-2.5 -top-2.5 h-5 w-5 text-[#E07A93]"
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.2 }}
          animate={{ opacity: [0, 1, 1, 0], x: h.dx, y: h.dy, scale: h.s }}
          transition={{ duration: 1.8, delay: 0.15 + h.d, ease: 'easeOut' }}
        >
          <path
            fill="currentColor"
            d="M12 21s-7.5-4.6-10-9.3C.3 8.4 2.2 4.5 6 4.5c2.2 0 3.6 1.2 4.4 2.5h3.2c.8-1.3 2.2-2.5 4.4-2.5 3.8 0 5.7 3.9 4 7.2C19.5 16.4 12 21 12 21z"
          />
        </motion.svg>
      ))}
    </div>
  );
}

export default function Casamento() {
  const sectionRef = useRef(null);
  const slot1Ref = useRef(null);
  const slot2Ref = useRef(null);
  const stageRef = useRef(null);
  const casalRef = useRef(null);

  // Medidas em px, relativas ao topo/esquerda da seção.
  const layoutRef = useRef(null);
  const [groomSize, setGroomSize] = useState(null);
  const atEndRef = useRef(false);
  const joinedRef = useRef(false);
  const joinedFlag = useMotionValue(0);
  // Opacidades animadas direto (sem re-render do React na hora do encaixe).
  // O casal nunca fica em 0: com 0,1% o navegador já deixa a foto desenhada.
  const casalOpacity = useMotionValue(CASAL_HIDDEN);
  const soloOpacity = useMotionValue(1);
  const glowOpacity = useMotionValue(CASAL_HIDDEN);
  const swapAnims = useRef([]);

  const setJoined = useCallback(
    (value) => {
      if (joinedRef.current === value) return;
      joinedRef.current = value;
      joinedFlag.set(value ? 1 : 0);
      swapAnims.current.forEach((c) => c.stop());
      swapAnims.current = value
        ? [
            animate(casalOpacity, 1, CASAL_IN),
            animate(soloOpacity, 0, SOLO_OUT),
            animate(glowOpacity, [CASAL_HIDDEN, 0.85, 0.85, CASAL_HIDDEN], GLOW),
          ]
        : [animate(soloOpacity, 1, SOLO_IN), animate(casalOpacity, CASAL_HIDDEN, CASAL_OUT), animate(glowOpacity, CASAL_HIDDEN, SOLO_IN)];
    },
    [casalOpacity, soloOpacity, glowOpacity, joinedFlag],
  );

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, SPRING_X);
  const y = useSpring(targetY, SPRING_Y);
  // Inclina na direção em que anda, como se desse passinhos.
  const rotateRaw = useTransform(useVelocity(x), [-900, 0, 900], [-7, 0, 7], { clamp: true });
  const rotate = useSpring(rotateRaw, { stiffness: 140, damping: 18 });

  const { scrollY } = useScroll();

  /** Posição alvo do noivo para a rolagem atual. */
  const update = useCallback(
    (jump = false) => {
      const L = layoutRef.current;
      const section = sectionRef.current;
      if (!L || !section) return;
      const vh = window.innerHeight;
      // Ponto da tela que o noivo acompanha (um pouco abaixo do meio, por causa do menu fixo).
      const focus = vh * 0.55 - section.getBoundingClientRect().top;
      const cy = Math.min(Math.max(focus, L.c1), L.c3);
      const d12 = L.c2 - L.c1;
      const d23 = L.c3 - L.c2;
      const cx = transform(
        cy,
        [L.c1, L.c1 + d12 * 0.3, L.c2 - d12 * 0.15, L.c2 + d23 * 0.25, L.c3 - d23 * 0.1, L.c3],
        [L.x1, L.x1, L.x2, L.x2, L.x3, L.x3],
      );
      targetX.set(cx - L.w / 2);
      targetY.set(cy - L.h / 2);
      atEndRef.current = focus >= L.c3 - 1;
      if (jump) {
        x.jump(targetX.get());
        y.jump(targetY.get());
      }
      if (!atEndRef.current) setJoined(false);
    },
    [targetX, targetY, x, y, setJoined],
  );

  const measure = useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const s1 = slot1Ref.current;
    const s2 = slot2Ref.current;
    if (!section || !stage || !s1 || !s2) return;
    const base = section.getBoundingClientRect();
    const rel = (el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left - base.left, top: r.top - base.top, width: r.width, height: r.height };
    };
    const st = rel(stage);
    const w = st.width * GROOM_IN_STAGE.width;
    const h = st.height * GROOM_IN_STAGE.height;
    const a = rel(s1);
    const b = rel(s2);
    layoutRef.current = {
      w,
      h,
      x1: a.left + a.width / 2,
      c1: a.top + a.height / 2,
      x2: b.left + b.width / 2,
      c2: b.top + b.height / 2,
      x3: st.left + st.width * GROOM_IN_STAGE.left + w / 2,
      c3: st.top + st.height * GROOM_IN_STAGE.top + h / 2,
    };
    setGroomSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    update(true);
  }, [update]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(sectionRef.current);
    ro.observe(stageRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  // Decodifica a foto do casal antes do encaixe, para não travar na hora.
  useEffect(() => {
    casalRef.current?.decode?.().catch(() => {});
  }, []);

  // Fontes carregadas mudam a altura dos textos: mede de novo.
  useEffect(() => {
    document.fonts?.ready.then(measure);
  }, [measure]);

  useMotionValueEvent(scrollY, 'change', () => update(false));

  // Encaixou: a mola chegou ao lugar dele ao lado da noiva.
  const checkJoin = () => {
    if (!atEndRef.current || joinedRef.current) return;
    if (Math.abs(x.get() - targetX.get()) < 3 && Math.abs(y.get() - targetY.get()) < 3) setJoined(true);
  };
  useMotionValueEvent(x, 'change', checkJoin);
  useMotionValueEvent(y, 'change', checkJoin);

  const slotStyle = groomSize ? { height: groomSize.h, width: groomSize.w } : undefined;

  return (
    <section
      id="casamento"
      ref={sectionRef}
      className="relative isolate overflow-hidden py-16 lg:py-24"
      style={{ backgroundColor: BG }}
      aria-label="Topo de bolo de casamento: o noivo encontra a noiva"
    >
      {/* Noivo: acompanha a rolagem pela seção inteira. */}
      {groomSize && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-10 select-none"
          style={{
            x,
            y,
            rotate,
            opacity: soloOpacity,
            width: groomSize.w,
            height: groomSize.h,
            transformOrigin: '50% 100%',
            willChange: 'transform, opacity',
          }}
        >
          <img src={noivoImg} alt="" draggable={false} className="relative h-full w-full" />
        </motion.div>
      )}

      <div className="mx-auto max-w-container-max px-6 lg:px-margin-edge">
        {/* 1: texto à esquerda, noivo à direita */}
        <div className="grid min-h-[80svh] grid-cols-[minmax(0,1fr)_auto] items-center gap-4 lg:grid-cols-2 lg:gap-10">
          <StageText stage={stages[0]} />
          <div className="flex justify-end lg:justify-center">
            <div ref={slot1Ref} style={slotStyle} className="min-h-[200px]" />
          </div>
        </div>

        {/* 2: noivo à esquerda, texto à direita */}
        <div className="grid min-h-[80svh] grid-cols-[auto_minmax(0,1fr)] items-center gap-4 lg:grid-cols-2 lg:gap-10">
          <div className="flex justify-start lg:justify-center">
            <div ref={slot2Ref} style={slotStyle} className="min-h-[200px]" />
          </div>
          <div className="lg:justify-self-end">
            <StageText stage={stages[1]} />
          </div>
        </div>

        {/* 3: texto à esquerda, noiva esperando à direita (no celular: noiva em cima, texto embaixo) */}
        <div className="flex min-h-[80svh] flex-col justify-center gap-8 pt-10 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10 lg:pt-0">
          <StageText stage={stages[2]} className="order-2 lg:order-1">
            <a
              href="#orcamento"
              onClick={(e) => scrollToSection(e, '#orcamento')}
              className="mt-6 lg:mt-8 inline-block rounded-full bg-brand-rose px-6 py-3 lg:px-8 lg:py-4 font-brand-body text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-cacao"
            >
              Quero o topo do nosso bolo
            </a>
          </StageText>

          <div className="order-1 flex justify-center lg:order-2">
            <div
              ref={stageRef}
              className="relative w-[min(86vw,380px)] lg:w-[min(36vw,460px)]"
              style={{ aspectRatio: `1 / ${STAGE_RATIO}` }}
            >
              <div
                className="absolute left-[8%] top-[88%] h-[9%] w-[86%]"
                style={{ background: groundShadow }}
                aria-hidden="true"
              />
              <motion.img
                src={noivaImg}
                alt="Noiva de biscuit esperando o noivo, em cima da base com o buquê"
                draggable={false}
                className="absolute inset-0 h-full w-full select-none"
                style={{ opacity: soloOpacity, willChange: 'opacity' }}
              />
              {/* Buquê por cima do noivo (z-10): os pés dele ficam atrás das flores. */}
              <motion.img
                src={buqueImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute z-[15] select-none"
                style={{
                  left: `${BOUQUET_IN_STAGE.left * 100}%`,
                  top: `${BOUQUET_IN_STAGE.top * 100}%`,
                  width: `${BOUQUET_IN_STAGE.width * 100}%`,
                  height: `${BOUQUET_IN_STAGE.height * 100}%`,
                  opacity: soloOpacity,
                  willChange: 'opacity',
                }}
              />
              {/* Sempre montada e já desenhada (camada própria), só muda a opacidade. */}
              <motion.img
                ref={casalRef}
                src={casalImg}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute inset-0 z-20 h-full w-full select-none"
                style={{ opacity: casalOpacity, willChange: 'opacity' }}
              />
              <SwapGlow opacity={glowOpacity} />
              <JoinHearts joined={joinedFlag} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
