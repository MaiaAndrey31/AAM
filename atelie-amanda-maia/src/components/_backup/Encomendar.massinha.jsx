import { useState, useRef, useId } from 'react';
import { motion, useInView } from 'framer-motion';
import { Send, CheckCircle, BadgeCheck, Clock, Gift } from 'lucide-react';
import SparkleButton from './SparkleButton.jsx';

const productTypes = [
  { value: '', label: 'Selecione o tipo de produto' },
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

/* ------------------------------------------------------------------ */
/* Modelagem em biscuit                                                */
/* Linha do tempo (s): bolinha cai e achata (0–0.6) → a massa abre no  */
/* cartão (0.4–1.4) → etiqueta é carimbada (1.0) → campos são          */
/* pressionados um a um (1.1+) → botão (acabamento) → brilho dourado.  */
/* Toca uma vez; os campos já aceitam clique durante a animação.       */
/* ------------------------------------------------------------------ */

const EASE_OUT = [0.22, 1, 0.36, 1];
const FIELDS_START = 1.1;
const FIELD_STEP = 0.11;

// Massa de biscuit: creme com luz no alto, borda interna levemente dourada
const CLAY_BG = 'radial-gradient(120% 90% at 28% 12%, #FFFDFB 0%, #F9F1EB 52%, #F2E5DC 100%)';
const CLAY_SHADOW =
  'inset 0 2px 0 rgba(255,255,255,0.95), inset 0 -12px 28px rgba(184,149,90,0.12), 0 34px 70px -24px rgba(46,34,38,0.28), 0 12px 28px -14px rgba(176,72,95,0.22)';
// Grão bem sutil, para a superfície não parecer plástico
const CLAY_GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.45 0 0 0 0 0.33 0 0 0 0 0.25 0 0 0 0.5 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

// Cada campo "afunda" sob o dedo e volta, como massa sendo pressionada
const pressIn = {
  hidden: { opacity: 0, scaleX: 1.18, scaleY: 0.3 },
  visible: (i) => ({
    opacity: 1,
    scaleX: [1.18, 0.95, 1.035, 0.995, 1],
    scaleY: [0.3, 1.12, 0.94, 1.02, 1],
    transition: {
      delay: FIELDS_START + i * FIELD_STEP,
      duration: 0.75,
      times: [0, 0.35, 0.6, 0.82, 1],
      ease: 'easeOut',
      opacity: { delay: FIELDS_START + i * FIELD_STEP, duration: 0.18 },
    },
  }),
};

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

const pieces = [
  // Folha antes da flor: a flor fica por cima, encostada nela
  { Shape: ClayLeaf, size: 'h-8 w-8 sm:h-9 sm:w-9', pos: '-left-1 top-[5.4rem] sm:-left-1 sm:top-[5.6rem]', rotate: 8, delay: 1.25 },
  { Shape: ClayFlower, size: 'h-11 w-11 sm:h-12 sm:w-12', pos: '-left-5 top-14 sm:-left-6', rotate: -14, delay: 1.35 },
  { Shape: ClayHeart, size: 'h-9 w-9 sm:h-10 sm:w-10', pos: '-right-4 bottom-32 sm:-right-5', rotate: 12, delay: 1.55 },
];

const fieldClass =
  'w-full rounded-2xl border border-brand-gold/25 bg-white/85 px-4 py-3 font-brand-body text-[15px] text-brand-cacao ' +
  'placeholder:text-brand-cacao-soft/50 shadow-[inset_0_2px_4px_rgba(46,34,38,0.06)] outline-none transition-all duration-300 ' +
  'hover:border-brand-gold/45 focus:border-brand-rose/60 focus:bg-white ' +
  'focus:shadow-[inset_0_3px_8px_rgba(46,34,38,0.10),0_0_0_4px_rgba(176,72,95,0.10)]';

const labelClass =
  'mb-2 block font-brand-body text-[12px] font-medium uppercase tracking-[0.16em] text-brand-cacao-soft';

function ClayField({ index, show, children }) {
  return (
    <motion.div
      custom={index}
      variants={pressIn}
      initial="hidden"
      animate={show ? 'visible' : 'hidden'}
      style={{ transformOrigin: '50% 100%' }}
    >
      {children}
    </motion.div>
  );
}

export default function Encomendar() {
  const today = getToday();
  const [formData, setFormData] = useState({
    nome: '',
    whatsapp: '',
    tipo: '',
    data: '',
    observacoes: '',
  });
  const ref = useRef(null);
  const cardRef = useRef(null);
  // Ids únicos para os gradientes dos SVGs (só letras e números, para valerem em url(#...))
  const clayId = 'clay' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  // A modelagem só começa quando o cartão está de fato na tela
  const molding = useInView(cardRef, { once: true, amount: 0.3 });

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
    setFormData({
      nome: '',
      whatsapp: '',
      tipo: '',
      data: '',
      observacoes: '',
    });
    setIsSubmitting(false);
    setTimeout(() => setSubmitStatus(null), 5000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const buttonDelay = FIELDS_START + 5 * FIELD_STEP + 0.1;

  return (
    <section
      className="relative overflow-hidden bg-brand-porcelain px-6 py-24 sm:px-margin-edge lg:py-36"
      id="orcamento"
      ref={ref}
    >
      {/* Brilho rosado de fundo, atrás do cartão */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 45% 55% at 75% 50%, rgba(244,233,230,0.95) 0%, rgba(251,247,244,0) 70%)',
        }}
      />

      <div className="relative mx-auto max-w-container-max">
        <div className="grid grid-cols-1 items-center gap-14 md:grid-cols-2 md:gap-20">
          {/* Texto */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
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
                  animate={isInView ? { opacity: 1, y: 0 } : {}}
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

          {/* Cartão de biscuit */}
          <div ref={cardRef} className="relative mt-6 md:mt-0">
            {/* 1. A bolinha de massa cai e achata na bancada */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-0 -ml-12 -mt-12 h-24 w-24 rounded-full"
              style={{ background: CLAY_BG, boxShadow: CLAY_SHADOW }}
              initial={{ opacity: 0, y: -140, scaleX: 1, scaleY: 1 }}
              animate={
                molding
                  ? {
                      opacity: [0, 1, 1, 1, 0],
                      y: [-140, 0, 0, 0, 0],
                      scaleX: [0.9, 1, 1.4, 1.15, 1.6],
                      scaleY: [1.1, 1, 0.65, 0.85, 0.5],
                    }
                  : {}
              }
              transition={{ duration: 0.75, times: [0, 0.4, 0.55, 0.75, 1], ease: 'easeOut' }}
            />

            {/* 2. A massa é aberta e vira o cartão (estica, passa do ponto e assenta) */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
              style={{ background: CLAY_BG, boxShadow: CLAY_SHADOW }}
              initial={{ opacity: 0, scaleX: 0.2, scaleY: 0.14, borderRadius: 400 }}
              animate={
                molding
                  ? {
                      opacity: [0, 1, 1, 1, 1, 1],
                      scaleX: [0.2, 0.55, 1.07, 0.975, 1.01, 1],
                      scaleY: [0.14, 0.4, 0.9, 1.035, 0.99, 1],
                      borderRadius: [400, 300, 90, 30, 36, 32],
                    }
                  : {}
              }
              transition={{ delay: 0.45, duration: 1.0, times: [0, 0.2, 0.5, 0.7, 0.86, 1], ease: 'easeOut' }}
            >
              <div className="absolute inset-0 opacity-[0.18] mix-blend-multiply" style={{ backgroundImage: CLAY_GRAIN }} />
            </motion.div>

            {/* Pecinhas de biscuit colocadas na bancada: caem de leve e assentam tortinhas */}
            {pieces.map(({ Shape, size, pos, rotate, delay }, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className={`pointer-events-none absolute z-20 block ${size} ${pos}`}
                style={{ filter: 'drop-shadow(0 5px 5px rgba(46,34,38,0.22))' }}
                initial={{ opacity: 0, y: -36, scale: 0.6, rotate: rotate - 30 }}
                animate={
                  molding
                    ? { opacity: [0, 1, 1, 1], y: [-36, 0, -5, 0], scale: [0.6, 1.1, 0.96, 1], rotate: [rotate - 30, rotate + 4, rotate - 2, rotate] }
                    : {}
                }
                transition={{ delay, duration: 0.7, times: [0, 0.45, 0.72, 1], ease: 'easeOut' }}
              >
                <Shape id={`${clayId}-p${i}`} />
              </motion.span>
            ))}

            {/* 3. Etiqueta carimbada sobre a massa */}
            <div className="pointer-events-none absolute inset-x-0 -top-4 z-20 flex justify-center">
              <motion.div
                className="whitespace-nowrap rounded-full bg-brand-rose px-6 py-2 font-brand-display text-lg italic text-white shadow-[0_10px_24px_-8px_rgba(176,72,95,0.6)] sm:px-8 sm:text-xl"
                initial={{ opacity: 0, scale: 0, rotate: -14 }}
                animate={molding ? { opacity: 1, scale: [0, 1.25, 0.92, 1.04, 1], rotate: [-14, 5, -2, 0, 0] } : {}}
                transition={{ delay: 1.0, duration: 0.6, ease: 'easeOut' }}
              >
                solicitar orçamento
              </motion.div>
            </div>

            {/* 4. Formulário: cada campo é pressionado na massa */}
            <form onSubmit={handleSubmit} className="relative z-10 space-y-5 p-6 pt-12 sm:p-10 sm:pt-14 md:p-12 md:pt-16">
              <ClayField index={0} show={molding}>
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

              <ClayField index={1} show={molding}>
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

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <ClayField index={2} show={molding}>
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

                <ClayField index={3} show={molding}>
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

              <ClayField index={4} show={molding}>
                <label htmlFor="encomenda-observacoes" className={labelClass}>Observações / detalhes</label>
                <textarea
                  id="encomenda-observacoes"
                  name="observacoes"
                  value={formData.observacoes}
                  onChange={handleChange}
                  rows="4"
                  className={`${fieldClass} resize-none`}
                  placeholder="Conte mais sobre o tema, cores e personagens…"
                />
              </ClayField>

              {/* 5. Acabamento: o botão é a última peça, e recebe um brilho dourado */}
              <motion.div
                className="relative pt-2"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={molding ? { opacity: 1, scale: [0.6, 1.06, 0.97, 1] } : {}}
                transition={{ delay: buttonDelay, duration: 0.6, times: [0, 0.45, 0.75, 1], ease: 'easeOut' }}
              >
                <div className="relative overflow-hidden rounded-full">
                  <SparkleButton
                    type="submit"
                    disabled={isSubmitting}
                    variant="primary"
                    size="lg"
                    className="w-full whitespace-nowrap !px-5 sm:!px-12"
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
                    animate={molding ? { x: ['0%', '450%'], opacity: [0, 1, 1, 0] } : {}}
                    transition={{ delay: buttonDelay + 0.55, duration: 1.1, ease: 'easeInOut' }}
                  />
                </div>
              </motion.div>

              <motion.p
                className="text-center font-brand-display text-[15px] italic text-brand-cacao-soft"
                initial={{ opacity: 0 }}
                animate={molding ? { opacity: 1 } : {}}
                transition={{ delay: buttonDelay + 0.4, duration: 0.6 }}
              >
                Sua solicitação será enviada direto para o nosso WhatsApp.
              </motion.p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
