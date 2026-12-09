import { useState } from 'react';
import { motion, AnimatePresence, useMotionValueEvent, useScroll } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import SparkleButton from './SparkleButton.jsx';
import { intro } from '../config/introTimeline.js';
import emblema from '../assets/logo/emblema-menu.webp';

/** Barra aparece primeiro; depois cada item entra da esquerda, um após o outro. */
const headerBar = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { delay: intro.header.delay, duration: intro.header.barDuration },
  },
};
/** `custom` = posição do item da esquerda para a direita (0 = logo). */
const headerItem = {
  hidden: { opacity: 0, x: -32 },
  visible: (order = 0) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: intro.header.delay + intro.header.barDuration + order * intro.header.stagger,
      duration: intro.header.itemDuration,
      ease: intro.header.ease,
    },
  }),
};

const navItems = [
  { label: 'Home', href: '#' },
  { label: 'Portfólio', href: '#portfolio' },
  { label: 'Processo', href: '#processo' },
  { label: 'Sobre', href: '#amanda' },
  // Depoimentos: desativado até a Amanda ter depoimentos reais (ver App.jsx)
  // { label: 'Depoimentos', href: '#depoimentos' },
];

/** A partir de quantos px de rolagem o cabeçalho ganha fundo próprio. */
const SCROLLED_AFTER = 24;

/**
 * entered: o site pode entrar (abertura terminou ou não vai aparecer).
 * showLogo: falso enquanto a logo da abertura ainda está viajando até aqui.
 */
export default function Navbar({ entered = true, showLogo = true }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (y) => setIsScrolled(y > SCROLLED_AFTER));

  const scrollToSection = (href) => {
    if (href === '#') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      <motion.header
        variants={headerBar}
        initial="hidden"
        animate={entered ? 'visible' : 'hidden'}
        className={`w-full top-0 sticky z-50 border-b transition-[background-color,border-color,box-shadow] duration-500 ${
          isScrolled
            ? 'bg-white/75 backdrop-blur-md border-brand-cacao/10 shadow-[0_4px_24px_rgba(46,34,38,0.06)]'
            : 'bg-brand-porcelain border-transparent'
        }`}
      >
        <div className="flex justify-between items-center w-full px-margin-edge py-4 max-w-container-max mx-auto">
          <div className="flex items-center gap-2 md:gap-3">
            {/* Destino da logo da abertura: fica fora das animações do cabeçalho. */}
            <img
              data-nav-logo
              src={emblema}
              alt=""
              width="217"
              height="176"
              className={`-my-2 h-11 w-auto max-w-none md:h-14 ${showLogo ? '' : 'invisible'}`}
            />
            <motion.div variants={headerItem} custom={0} className="font-brand-display text-[20px] min-[400px]:text-[22px] md:text-[26px] font-medium leading-none tracking-[0.01em] text-brand-cacao whitespace-nowrap">
              <span className="italic">Ateliê</span> Amanda Maia
            </motion.div>
          </div>
          <nav className="hidden md:flex items-center gap-stack-lg" aria-label="Navegação principal">
            {navItems.map((item, index) => (
              <motion.a
                variants={headerItem}
                custom={index + 1}
                key={item.href}
                href={item.href}
                onClick={(e) => { e.preventDefault(); scrollToSection(item.href); }}
                className={`${index === 0
                  ? 'text-primary font-bold border-b-2 border-primary'
                  : 'text-on-surface-variant hover:text-primary transition-colors'
                  } font-label-caps text-label-caps`}
              >
                {item.label}
              </motion.a>
            ))}
          </nav>
          <motion.div variants={headerItem} custom={navItems.length + 1} className="hidden md:block">
            <SparkleButton
              onClick={() => scrollToSection('#orcamento')}
              variant="primary"
              size="sm"
            >
              Orçamento
            </SparkleButton>
          </motion.div>
          <motion.button
            variants={headerItem}
            custom={1}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-on-surface"
            aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="menu-mobile"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </motion.button>
        </div>
      </motion.header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            id="menu-mobile"
            className="fixed inset-0 z-40 md:hidden"
          >
            <div
              className="absolute inset-0 bg-on-surface/20 backdrop-blur-sm"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <motion.div
              className="absolute top-16 left-4 right-4 bg-surface rounded-2xl shadow-xl p-6"
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
            >
              <div className="flex flex-col gap-4">
                {navItems.map((item, index) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={(e) => { e.preventDefault(); scrollToSection(item.href); }}
                    className={`${index === 0
                      ? 'text-primary font-bold'
                      : 'text-on-surface-variant hover:text-primary transition-colors'
                      } py-2 text-lg font-medium border-b border-outline-variant/30 last:border-0`}
                  >
                    {item.label}
                  </a>
                ))}
                <SparkleButton
                  onClick={() => scrollToSection('#orcamento')}
                  variant="primary"
                  size="md"
                  className="mt-2"
                >
                  Orçamento
                </SparkleButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
