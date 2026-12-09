import { useState, useRef, useId, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';
import { Send, CheckCircle, BadgeCheck, Clock, Gift } from 'lucide-react';
import SparkleButton from './SparkleButton.jsx';
import useMediaQuery from '../hooks/useMediaQuery.js';

/*
 * Seção "Faça sua encomenda".
 * Vídeo da boneca de biscuit empurrando o painel até ele travar. Toca sozinho
 * quando a seção aparece, pausa se a pessoa sair no meio e retoma quando ela
 * volta. Quando o painel trava, os campos do formulário são "pressionados"
 * dentro dele. Há uma cena deitada (computador) e uma em pé (celular).
 * A versão antiga, só com a massinha, está em _backup/Encomendar.massinha.jsx.
 */

const productTypes = [
  { value: '', label: 'Selecione o produto' },
  { value: 'topo-bolo-casamento', label: 'Topo de Bolo Casamento' },
  { value: 'topo-bolo-infantil', label: 'Topo de Bolo Infantil' },
  { value: 'lembrancinhas', label: 'Lembrancinhas' },
  { value: 'boneco-personalizado', label: 'Boneco Personalizado' },
];

const benefits = [
  { icon: BadgeCheck, title: 'Orçamento gratuito', text: 'Sem compromisso e com consultoria criativa.' },
  { icon: Clock, title: 'Prazo de produção', text: 'De 15 a 30 dias úteis (reserve sua data).' },
  { icon: Gift, title: 'Embalagem especial', text: 'Presente pronto com toda a delicadeza que sua peça merece.' },
];

// "2026-12-25" -> "25/12/2026"
const formatDate = (isoDate) => {
  if (!isoDate) return 'Não informada';
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
};

// Data de hoje no fuso local, no formato aceito pelo <input type="date">
const getToday = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().split('T')[0];
};

const EMPTY_FORM = { nome: '', whatsapp: '', tipo: '', data: '', observacoes: '' };

/** Estado e envio do formulário (abre o WhatsApp com a mensagem pronta). */
function useOrderForm() {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    const message = `Olá! Gostaria de fazer uma encomenda.\n\nNome: ${formData.nome}\nWhatsApp: ${formData.whatsapp}\nTipo de Produto: ${productTypes.find(p => p.value === formData.tipo)?.label || formData.tipo}\nData do Evento: ${formatDate(formData.data)}\nObservações: ${formData.observacoes || 'Nenhuma'}`;

    const whatsappNumber = '5511975578672';
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

    window.open(whatsappUrl, '_blank');

    setSubmitStatus('success');
    setFormData(EMPTY_FORM);
    setIsSubmitting(false);
    setTimeout(() => setSubmitStatus(null), 5000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return { formData, handleChange, handleSubmit, isSubmitting, submitStatus, today: getToday() };
}

/* ------------------------------------------------------------------ */
/* Biscuit: campos pressionados, pecinhas, etiqueta                    */
/* ------------------------------------------------------------------ */

const EASE_OUT = [0.22, 1, 0.36, 1];
const FIELD_STEP = 0.11;

// Cada campo "afunda" sob o dedo e volta, como massa sendo pressionada
const pressIn = {
  hidden: { opacity: 0, scaleX: 1.18, scaleY: 0.3 },
  visible: ({ i, start }) => ({
    opacity: 1,
    scaleX: [1.18, 0.95, 1.035, 0.995, 1],
    scaleY: [0.3, 1.12, 0.94, 1.02, 1],
    transition: {
      delay: start + i * FIELD_STEP,
      duration: 0.75,
      times: [0, 0.35, 0.6, 0.82, 1],
      ease: 'easeOut',
      opacity: { delay: start + i * FIELD_STEP, duration: 0.18 },
    },
  }),
};

function ClayField({ index, start, show, children }) {
  return (
    <motion.div
      custom={{ i: index, start }}
      variants={pressIn}
      initial="hidden"
      animate={show ? 'visible' : 'hidden'}
      style={{ transformOrigin: '50% 100%' }}
    >
      {children}
    </motion.div>
  );
}

/* Pecinhas de biscuit que ficaram prontas na bancada.
   Desenhadas em SVG com luz no alto à esquerda, para parecer massa modelada. */

function ClayFlower({ id }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full">
      <defs>
        <radialGradient id={`${id}-petal`} cx="35%" cy="25%" r="85%">
          <stop offset="0%" stopColor="#FBE3E8" />
          <stop offset="45%" stopColor="#E7A3B1" />
          <stop offset="100%" stopColor="#B85A6E" />
        </radialGradient>
        <radialGradient id={`${id}-core`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#FFF4D6" />
          <stop offset="55%" stopColor="#E3C27E" />
          <stop offset="100%" stopColor="#A8823F" />
        </radialGradient>
      </defs>
      {[0, 72, 144, 216, 288].map((angle) => (
        <g key={angle} transform={`rotate(${angle} 24 24)`}>
          <ellipse cx="24" cy="12.5" rx="7.2" ry="9.6" fill={`url(#${id}-petal)`} />
          {/* vinco da pétala, marcado com a ferramenta */}
          <path d="M24 20 L24 7" stroke="#A84D62" strokeOpacity="0.35" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="24" cy="24" r="5.8" fill={`url(#${id}-core)`} />
      <circle cx="22.4" cy="22.6" r="0.8" fill="#8E6A2E" opacity="0.5" />
      <circle cx="25.6" cy="23.2" r="0.8" fill="#8E6A2E" opacity="0.5" />
      <circle cx="23.8" cy="25.9" r="0.8" fill="#8E6A2E" opacity="0.5" />
    </svg>
  );
}

function ClayHeart({ id }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full">
      <defs>
        <radialGradient id={`${id}-heart`} cx="32%" cy="25%" r="90%">
          <stop offset="0%" stopColor="#F6C9D2" />
          <stop offset="40%" stopColor="#D4778B" />
          <stop offset="100%" stopColor="#9A3C51" />
        </radialGradient>
      </defs>
      <path
        d="M24 41 C10 31 5 23 5 16.5 C5 10.5 9.5 6 15 6 C19 6 22.2 8.3 24 11.5 C25.8 8.3 29 6 33 6 C38.5 6 43 10.5 43 16.5 C43 23 38 31 24 41 Z"
        fill={`url(#${id}-heart)`}
      />
      <ellipse cx="14.5" cy="14" rx="4.5" ry="3" fill="#ffffff" opacity="0.45" transform="rotate(-30 14.5 14)" />
    </svg>
  );
}

function ClayLeaf({ id }) {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full">
      <defs>
        <radialGradient id={`${id}-leaf`} cx="35%" cy="30%" r="90%">
          <stop offset="0%" stopColor="#DCE6CF" />
          <stop offset="45%" stopColor="#A9BE94" />
          <stop offset="100%" stopColor="#6F8A5E" />
        </radialGradient>
      </defs>
      <path d="M7 41 C7 22 20 8 42 6 C41 26 28 40 7 41 Z" fill={`url(#${id}-leaf)`} />
      <g stroke="#5E774F" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" fill="none">
        <path d="M10 38 C19 29 28 19 38 10" />
        <path d="M18 30 L16 22" />
        <path d="M24 24 L23 16" />
        <path d="M20 28 L28 29" />
        <path d="M27 21 L34 21" />
      </g>
    </svg>
  );
}

// A boneca está à esquerda do painel, então as pecinhas vão para a direita
const PIECES_WIDE = [
  { Shape: ClayLeaf, size: 'h-9 w-9', pos: '-right-3 top-[5.6rem]', rotate: -8, delay: 0.75 },
  { Shape: ClayFlower, size: 'h-12 w-12', pos: '-right-6 top-14', rotate: 14, delay: 0.85 },
  { Shape: ClayHeart, size: 'h-10 w-10', pos: '-right-5 bottom-28', rotate: -10, delay: 1.05 },
];
// Celular: painel quase na borda direita da tela, pecinhas menores e mais para dentro
const PIECES_STACK = [
  { Shape: ClayLeaf, size: 'h-7 w-7', pos: '-right-1 top-[4.4rem]', rotate: -8, delay: 0.75 },
  { Shape: ClayFlower, size: 'h-9 w-9', pos: '-right-3 top-11', rotate: 14, delay: 0.85 },
  { Shape: ClayHeart, size: 'h-8 w-8', pos: '-right-3 bottom-24', rotate: -10, delay: 1.05 },
];

function ClayPieces({ list, show, idPrefix }) {
  return list.map(({ Shape, size, pos, rotate, delay }, i) => (
    <motion.span
      key={i}
      aria-hidden="true"
      className={`pointer-events-none absolute z-20 block ${size} ${pos}`}
      style={{ filter: 'drop-shadow(0 5px 5px rgba(46,34,38,0.22))' }}
      initial={{ opacity: 0, y: -36, scale: 0.6, rotate: rotate - 30 }}
      animate={
        show
          ? { opacity: [0, 1, 1, 1], y: [-36, 0, -5, 0], scale: [0.6, 1.1, 0.96, 1], rotate: [rotate - 30, rotate + 4, rotate - 2, rotate] }
          : {}
      }
      transition={{ delay, duration: 0.7, times: [0, 0.45, 0.72, 1], ease: 'easeOut' }}
    >
      <Shape id={`${idPrefix}-p${i}`} />
    </motion.span>
  ));
}

/** Etiqueta "solicitar orçamento" carimbada sobre a massa. */
function StampBadge({ show, delay }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 -top-4 z-20 flex justify-center">
      <motion.div
        className="whitespace-nowrap rounded-full bg-brand-rose px-6 py-2 font-brand-display text-lg italic text-white shadow-[0_10px_24px_-8px_rgba(176,72,95,0.6)] sm:px-8 sm:text-xl"
        initial={{ opacity: 0, scale: 0, rotate: -14 }}
        animate={show ? { opacity: 1, scale: [0, 1.25, 0.92, 1.04, 1], rotate: [-14, 5, -2, 0, 0] } : {}}
        transition={{ delay, duration: 0.6, ease: 'easeOut' }}
      >
        solicitar orçamento
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Formulário e texto                                                  */
/* ------------------------------------------------------------------ */

const fieldBase =
  'w-full rounded-2xl border border-brand-gold/25 bg-white/85 px-4 font-brand-body text-brand-cacao ' +
  'placeholder:text-brand-cacao-soft/50 shadow-[inset_0_2px_4px_rgba(46,34,38,0.06)] outline-none transition-all duration-300 ' +
  'hover:border-brand-gold/45 focus:border-brand-rose/60 focus:bg-white ' +
  'focus:shadow-[inset_0_3px_8px_rgba(46,34,38,0.10),0_0_0_4px_rgba(176,72,95,0.10)]';

const labelBase = 'block font-brand-body font-medium uppercase tracking-[0.16em] text-brand-cacao-soft';

// "wide" = painel do computador (tipo e data lado a lado)
// "stack" = painel estreito do celular (um campo embaixo do outro). Fonte de 16px
// nos campos para o iPhone não dar zoom ao tocar.
const FORM_LAYOUT = {
  wide: {
    form: 'space-y-4 px-9 pb-7 pt-12',
    field: 'py-2.5 text-[15px]',
    label: 'mb-1.5 text-[12px]',
    row: 'grid grid-cols-2 gap-4',
    rows: 3,
    button: 'md',
    note: 'text-[15px]',
    noteText: 'Sua solicitação será enviada direto para o nosso WhatsApp.',
  },
  stack: {
    form: 'space-y-2.5 px-4 pb-3 pt-10',
    field: 'py-2 text-[16px]',
    label: 'mb-1 text-[11px]',
    row: 'space-y-2.5',
    rows: 2,
    button: 'sm',
    note: 'text-[13px] leading-tight',
    noteText: 'Enviada direto para o nosso WhatsApp.',
  },
};

/**
 * Campos do formulário. `start` = segundos até o primeiro campo ser pressionado,
 * contados a partir de quando `show` vira true.
 */
function OrderForm({ form, show, start, layout }) {
  const { formData, handleChange, handleSubmit, isSubmitting, submitStatus, today } = form;
  const L = FORM_LAYOUT[layout];
  const fieldClass = `${fieldBase} ${L.field}`;
  const labelClass = `${labelBase} ${L.label}`;
  const buttonDelay = start + 5 * FIELD_STEP + 0.1;

  return (
    <form onSubmit={handleSubmit} className={`relative z-10 ${L.form}`}>
      <ClayField index={0} start={start} show={show}>
        <label htmlFor="encomenda-nome" className={labelClass}>Nome completo</label>
        <input
          type="text"
          id="encomenda-nome"
          name="nome"
          autoComplete="name"
          value={formData.nome}
          onChange={handleChange}
          required
          className={fieldClass}
          placeholder="Seu nome"
        />
      </ClayField>

      <ClayField index={1} start={start} show={show}>
        <label htmlFor="encomenda-whatsapp" className={labelClass}>WhatsApp</label>
        <input
          type="tel"
          id="encomenda-whatsapp"
          name="whatsapp"
          autoComplete="tel"
          inputMode="tel"
          value={formData.whatsapp}
          onChange={handleChange}
          required
          className={fieldClass}
          placeholder="(00) 00000-0000"
        />
      </ClayField>

      <div className={L.row}>
        <ClayField index={2} start={start} show={show}>
          <label htmlFor="encomenda-tipo" className={labelClass}>Tipo de produto</label>
          <select
            id="encomenda-tipo"
            name="tipo"
            value={formData.tipo}
            onChange={handleChange}
            required
            className={`${fieldClass} cursor-pointer`}
          >
            {productTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </ClayField>

        <ClayField index={3} start={start} show={show}>
          <label htmlFor="encomenda-data" className={labelClass}>Data do evento</label>
          <input
            type="date"
            id="encomenda-data"
            name="data"
            min={today}
            value={formData.data}
            onChange={handleChange}
            className={fieldClass}
          />
        </ClayField>
      </div>

      <ClayField index={4} start={start} show={show}>
        <label htmlFor="encomenda-observacoes" className={labelClass}>Observações / detalhes</label>
        <textarea
          id="encomenda-observacoes"
          name="observacoes"
          value={formData.observacoes}
          onChange={handleChange}
          rows={L.rows}
          className={`${fieldClass} resize-none`}
          placeholder="Conte mais sobre o tema, cores e personagens…"
        />
      </ClayField>

      {/* Acabamento: o botão é a última peça, e recebe um brilho dourado */}
      <motion.div
        className="relative pt-1"
        initial={{ opacity: 0, scale: 0.6 }}
        animate={show ? { opacity: 1, scale: [0.6, 1.06, 0.97, 1] } : {}}
        transition={{ delay: buttonDelay, duration: 0.6, times: [0, 0.45, 0.75, 1], ease: 'easeOut' }}
      >
        <div className="relative overflow-hidden rounded-full">
          <SparkleButton
            type="submit"
            disabled={isSubmitting}
            variant="primary"
            size={L.button}
            className="w-full whitespace-nowrap !px-4 sm:!px-12"
          >
            {isSubmitting ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Enviando...
              </>
            ) : submitStatus === 'success' ? (
              <>
                <CheckCircle className="w-5 h-5" />
                Enviado com sucesso!
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                Fazer minha encomenda
              </>
            )}
          </SparkleButton>
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,236,190,0.75) 50%, rgba(255,255,255,0) 100%)',
            }}
            initial={{ x: '0%', opacity: 0 }}
            animate={show ? { x: ['0%', '450%'], opacity: [0, 1, 1, 0] } : {}}
            transition={{ delay: buttonDelay + 0.55, duration: 1.1, ease: 'easeInOut' }}
          />
        </div>
      </motion.div>

      <motion.p
        className={`text-center font-brand-display italic text-brand-cacao-soft ${L.note}`}
        initial={{ opacity: 0 }}
        animate={show ? { opacity: 1 } : {}}
        transition={{ delay: buttonDelay + 0.4, duration: 0.6 }}
      >
        {L.noteText}
      </motion.p>
    </form>
  );
}

function TextColumn({ show }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={show ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.8, ease: EASE_OUT }}
    >
      <p className="font-brand-display italic text-lg lg:text-2xl text-brand-rose">vamos criar juntos</p>
      <h2 className="mt-1 lg:mt-3 font-brand-display font-medium text-[34px] leading-[1.06] lg:text-[56px] lg:leading-[1.02] tracking-[-0.01em] text-brand-cacao">
        Faça sua encomenda.
      </h2>
      <p className="mt-5 lg:mt-7 max-w-lg font-brand-body text-[15px] lg:text-lg leading-relaxed text-brand-cacao-soft">
        Preencha o formulário e envie sua solicitação direto pelo WhatsApp. Respondemos em poucas
        horas com seu orçamento personalizado.
      </p>

      <div aria-hidden="true" className="mt-8 lg:mt-10 flex items-center gap-3">
        <span className="h-px w-16 bg-gradient-to-r from-brand-gold/70 to-transparent" />
        <span className="h-1.5 w-1.5 rotate-45 bg-brand-gold" />
      </div>

      <ul className="mt-8 lg:mt-10 space-y-7">
        {benefits.map(({ icon: Icon, title, text }, i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, y: 16 }}
            animate={show ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.2 + i * 0.12, ease: EASE_OUT }}
            className="flex gap-5"
          >
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full border border-brand-gold/40 bg-white text-brand-rose shadow-[0_8px_20px_-10px_rgba(184,149,90,0.5)]">
              <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-brand-display text-[22px] lg:text-2xl font-medium leading-tight text-brand-cacao">{title}</h3>
              <p className="mt-1 font-brand-body text-[14px] lg:text-[15px] text-brand-cacao-soft">{text}</p>
            </div>
          </motion.li>
        ))}
      </ul>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Cenas do vídeo                                                      */
/* ------------------------------------------------------------------ */

// Cor do fundo dos vídeos, para a seção continuar o fundo sem emenda
const VIDEO_BG = '#FEF6F2';
const EDGE_MASK =
  'linear-gradient(to right, transparent, #000 4%, #000 96%, transparent), ' +
  'linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent)';

const SCENES = {
  // Computador: vídeo deitado, texto à esquerda dentro do palco
  wide: {
    src: {
      webm: '/videos/encomendar/boneca-empurra.webm',
      mp4: '/videos/encomendar/boneca-empurra.mp4',
      poster: '/videos/encomendar/boneca-empurra-poster.webp',
    },
    vw: 1920,
    vh: 1080,
    crop: { top: 0, bottom: 0 },
    // Painel no quadro final, em pixels do vídeo
    panel: { x: 1107, y: 132, w: 626, h: 807 },
    lockAt: 4.0, // s: o painel trava aqui
    textAt: 5.0, // s: a boneca volta e encosta; o lado esquerdo fica livre
    formW: 500, // o formulário é desenhado nesta largura e escalado para caber no painel
    textDesignStage: 1440,
    pieces: PIECES_WIDE,
  },
  // Celular: vídeo em pé, texto acima do palco
  stack: {
    src: {
      webm: '/videos/encomendar/boneca-empurra-mobile.webm',
      mp4: '/videos/encomendar/boneca-empurra-mobile.mp4',
      poster: '/videos/encomendar/boneca-empurra-mobile-poster.webp',
    },
    vw: 1080,
    vh: 1920,
    // Faixas vazias de fundo cortadas em cima e embaixo, para o palco não ficar tão alto
    crop: { top: 200, bottom: 230 },
    panel: { x: 357, y: 314, w: 652, h: 1267 },
    lockAt: 3.4,
    textAt: null,
    formW: 262,
    pieces: PIECES_STACK,
  },
};

const pct = (v, total) => `${(v / total) * 100}%`;

function VideoScene({ layout }) {
  const S = SCENES[layout];
  const isWide = layout === 'wide';
  const form = useOrderForm();
  const textRef = useRef(null);
  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const clayId = 'clay' + useId().replace(/[^a-zA-Z0-9]/g, '');
  // Sem "once": acompanha a entrada e a saída da seção para pausar e retomar o vídeo
  const inView = useInView(stageRef, { amount: 0.55 });
  // Celular: o texto fica acima do vídeo e aparece ao chegar nele
  const textInView = useInView(textRef, { once: true, margin: '-60px' });
  const [stageW, setStageW] = useState(isWide ? S.textDesignStage : 390);
  const [formShown, setFormShown] = useState(false);
  const [textShown, setTextShown] = useState(false);

  const visibleH = S.vh - S.crop.top - S.crop.bottom;
  const formH = Math.round((S.formW * S.panel.h) / S.panel.w);

  // Escala do formulário (e do texto, no computador) conforme o tamanho do palco
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setStageW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Revela o formulário quando o painel trava e o texto quando a boneca encosta
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const revealAll = () => {
      setFormShown(true);
      setTextShown(true);
    };
    const onTime = () => {
      if (video.currentTime >= S.lockAt) setFormShown(true);
      if (S.textAt != null && video.currentTime >= S.textAt) setTextShown(true);
    };
    video.addEventListener('timeupdate', onTime);
    video.addEventListener('ended', revealAll);
    return () => {
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('ended', revealAll);
    };
  }, [S]);

  // Toca sozinho quando a seção aparece; pausa se a pessoa sair no meio
  // e retoma de onde parou quando ela voltar. Depois que termina, não toca de novo.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || video.ended) return undefined;

    if (!inView) {
      video.pause();
      return undefined;
    }

    const revealAll = () => {
      setFormShown(true);
      setTextShown(true);
    };
    // Se o navegador bloquear a reprodução automática, mostra direto o quadro final
    const jumpToEnd = () => {
      const end = () => {
        video.currentTime = Math.max(0, video.duration - 0.05);
      };
      if (video.readyState >= 1) end();
      else video.addEventListener('loadedmetadata', end, { once: true });
      revealAll();
    };
    video.play()?.catch((err) => {
      // AbortError = a pessoa saiu da seção antes de começar (pause); não é bloqueio
      if (err?.name === 'NotAllowedError') jumpToEnd();
    });
    // Rede lenta ou vídeo travado: o formulário nunca fica escondido
    // (o tempo só conta enquanto a seção está na tela)
    const safety = setTimeout(revealAll, 9000);

    return () => clearTimeout(safety);
  }, [inView]);

  const formScale = ((stageW * S.panel.w) / S.vw) / S.formW;
  const textScale = isWide ? Math.min(stageW / S.textDesignStage, 1.2) : 1;

  return (
    <section
      id="orcamento"
      className={`relative overflow-hidden ${isWide ? 'pb-6 pt-20' : 'pb-10 pt-20'}`}
      style={{ backgroundColor: VIDEO_BG }}
      aria-label="Faça sua encomenda"
    >
      {/* Celular: texto acima do vídeo */}
      {!isWide && (
        <div ref={textRef} className="px-6 pb-4">
          <TextColumn show={textInView} />
        </div>
      )}

      <div
        ref={stageRef}
        className="relative mx-auto overflow-hidden"
        style={{
          width: isWide ? 'min(100%, calc((100svh - 104px) * 16 / 9))' : 'min(100%, 480px)',
          aspectRatio: `${S.vw} / ${visibleH}`,
        }}
      >
        <video
          ref={videoRef}
          className="absolute max-w-none"
          // 4 px a mais em cada lado escondem a coluna de borda que a compressão escurece
          style={{
            left: -4,
            width: 'calc(100% + 8px)',
            top: `calc(${(-S.crop.top / visibleH) * 100}% - 4px)`,
            height: `calc(${(S.vh / visibleH) * 100}% + 8px)`,
            // Bordas do vídeo se dissolvem no fundo da seção (sem emenda visível)
            maskImage: EDGE_MASK,
            WebkitMaskImage: EDGE_MASK,
            maskComposite: 'intersect',
            WebkitMaskComposite: 'source-in',
          }}
          muted
          playsInline
          preload="auto"
          poster={S.src.poster}
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          tabIndex={-1}
        >
          <source src={S.src.webm} type="video/webm" />
          <source src={S.src.mp4} type="video/mp4" />
        </video>

        {/* Celular: o corte de cima e de baixo se dissolve no fundo */}
        {!isWide && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${VIDEO_BG} 0%, rgba(254,246,242,0) 6%, rgba(254,246,242,0) 94%, ${VIDEO_BG} 100%)`,
            }}
          />
        )}

        {/* Computador: texto à esquerda, aparece depois que a boneca volta e encosta */}
        {isWide && (
          <div className="absolute inset-y-0 z-10 flex items-center" style={{ left: '6%', width: '34%' }}>
            <div style={{ width: 490, transform: `scale(${textScale})`, transformOrigin: 'left center' }}>
              <TextColumn show={textShown} />
            </div>
          </div>
        )}

        {/* Formulário encaixado no painel do vídeo */}
        <div
          className="absolute z-10"
          style={{
            left: pct(S.panel.x, S.vw),
            top: pct(S.panel.y - S.crop.top, visibleH),
            width: pct(S.panel.w, S.vw),
            height: pct(S.panel.h, visibleH),
          }}
        >
          <div
            className="relative"
            style={{ width: S.formW, height: formH, transform: `scale(${formScale})`, transformOrigin: '0 0' }}
          >
            <StampBadge show={formShown} delay={0} />
            <ClayPieces list={S.pieces} show={formShown} idPrefix={clayId} />
            <OrderForm form={form} show={formShown} start={0.15} layout={layout} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Encomendar() {
  // Mesmo critério da seção da Amanda: vídeo deitado só em tela larga e "deitada"
  const isWide = useMediaQuery('(min-width: 1024px) and (min-aspect-ratio: 4/3)');
  // key: troca de cena (girar o tablet, redimensionar) recomeça o componente do zero
  return <VideoScene key={isWide ? 'wide' : 'stack'} layout={isWide ? 'wide' : 'stack'} />;
}
