import { useState, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';

// Para adicionar um depoimento, basta incluir um item aqui. As setas e os
// pontinhos de navegação só aparecem quando houver mais de um.
const testimonials = [
  {
    id: 1,
    name: 'Mariana e Carlos',
    role: 'Noivos de setembro',
    piece: 'Topo de bolo de casamento',
    text: 'O topo de bolo ficou perfeito! Amanda capturou exatamente o que queríamos. Todos os convidados elogiaram e foi a peça mais fotografada do casamento. Superou todas as expectativas!',
    rating: 5,
  },
];

// Iniciais para o monograma (ex.: "Mariana e Carlos" -> "M&C")
const getInitials = (name) =>
  name
    .split(' ')
    .filter((word) => word.length > 2)
    .map((word) => word[0].toUpperCase())
    .slice(0, 2)
    .join('&');

function scrollToSection(event, href) {
  event.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
}

const fadeUp = (isInView, delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  animate: isInView ? { opacity: 1, y: 0 } : {},
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] },
});

export default function Depoimentos() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-120px' });

  const hasMany = testimonials.length > 1;
  const current = testimonials[currentIndex];

  const goTo = (index) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex((index + testimonials.length) % testimonials.length);
  };

  return (
    <section
      id="depoimentos"
      ref={ref}
      className="relative overflow-hidden bg-brand-porcelain px-6 py-24 sm:px-margin-edge lg:py-36"
      aria-labelledby="depoimentos-titulo"
    >
      {/* Brilho suave de fundo, no tom das outras seções */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 50% 45%, rgba(244,233,230,0.95) 0%, rgba(251,247,244,0) 70%)',
        }}
      />

      <div className="relative mx-auto max-w-4xl text-center">
        {/* Cabeçalho */}
        <motion.div {...fadeUp(isInView)}>
          <p className="font-brand-display italic text-lg lg:text-2xl text-brand-rose">palavra de quem recebeu</p>
          <h2
            id="depoimentos-titulo"
            className="mt-1 lg:mt-3 font-brand-display font-medium text-[32px] leading-[1.08] lg:text-[52px] lg:leading-[1.04] tracking-[-0.01em] text-brand-cacao"
          >
            Histórias que viraram lembrança.
          </h2>
        </motion.div>

        {/* Ornamento: fio dourado com losango */}
        <motion.div
          {...fadeUp(isInView, 0.15)}
          aria-hidden="true"
          className="mx-auto mt-8 lg:mt-10 flex items-center justify-center gap-3"
        >
          <span className="h-px w-12 lg:w-20 bg-gradient-to-r from-transparent to-brand-gold/70" />
          <span className="h-1.5 w-1.5 rotate-45 bg-brand-gold" />
          <span className="h-px w-12 lg:w-20 bg-gradient-to-l from-transparent to-brand-gold/70" />
        </motion.div>

        {/* Depoimento */}
        <motion.div {...fadeUp(isInView, 0.3)} className="relative mt-6 lg:mt-8">
          {/* Aspas grandes decorativas */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -top-6 lg:-top-12 -translate-x-1/2 select-none font-brand-display text-[140px] lg:text-[220px] leading-none text-brand-gold/20"
          >
            “
          </span>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.figure
              key={current.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative pt-10 lg:pt-16"
            >
              <div
                className="flex justify-center gap-1.5 text-brand-gold"
                role="img"
                aria-label={`${current.rating} de 5 estrelas`}
              >
                {[...Array(current.rating)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 lg:h-5 lg:w-5 fill-current" strokeWidth={1.25} />
                ))}
              </div>

              <blockquote className="mx-auto mt-6 lg:mt-8 max-w-3xl font-brand-display italic text-[22px] leading-[1.45] sm:text-[26px] lg:text-[34px] lg:leading-[1.4] text-brand-cacao">
                <p>{current.text}</p>
              </blockquote>

              <figcaption className="mt-10 lg:mt-12 flex flex-col items-center gap-4">
                <div
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full border border-brand-gold/60 bg-white font-brand-display italic text-xl text-brand-rose shadow-[0_8px_24px_rgba(184,149,90,0.18)]"
                >
                  {getInitials(current.name)}
                </div>
                <div>
                  <p className="font-brand-display text-2xl lg:text-[28px] font-medium text-brand-cacao">{current.name}</p>
                  <p className="mt-1 font-brand-body text-[12px] lg:text-[13px] uppercase tracking-[0.18em] text-brand-cacao-soft">
                    {current.role}
                    {current.piece && (
                      <>
                        <span className="mx-2 text-brand-gold" aria-hidden="true">·</span>
                        {current.piece}
                      </>
                    )}
                  </p>
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>

          {hasMany && (
            <div className="mt-10 flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={() => goTo(currentIndex - 1)}
                aria-label="Depoimento anterior"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-cacao/15 text-brand-cacao-soft transition-colors hover:border-brand-rose hover:text-brand-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-rose"
              >
                <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
              </button>
              <div className="flex gap-2">
                {testimonials.map((t, i) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Ver depoimento ${i + 1}`}
                    aria-current={i === currentIndex}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === currentIndex ? 'w-6 bg-brand-gold' : 'w-1.5 bg-brand-cacao/20 hover:bg-brand-cacao/40'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => goTo(currentIndex + 1)}
                aria-label="Próximo depoimento"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-brand-cacao/15 text-brand-cacao-soft transition-colors hover:border-brand-rose hover:text-brand-rose focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-rose"
              >
                <ArrowRight className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
          )}
        </motion.div>

        {/* Chamada para a encomenda */}
        <motion.div {...fadeUp(isInView, 0.45)} className="mt-14 lg:mt-20">
          <a
            href="#orcamento"
            onClick={(e) => scrollToSection(e, '#orcamento')}
            className="inline-block rounded-full bg-brand-rose px-6 py-3 lg:px-8 lg:py-4 font-brand-body text-[15px] lg:text-base font-medium text-white transition-colors hover:bg-brand-rose-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-cacao"
          >
            Quero a minha história em biscuit
          </a>
        </motion.div>
      </div>
    </section>
  );
}
