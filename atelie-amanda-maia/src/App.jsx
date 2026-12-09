import { MotionConfig } from 'framer-motion';
import {
  Navbar,
  Hero,
  Astronauta,
  Portfolio,
  Herois,
  Casamento,
  Futebol,
  ComoFunciona,
  Artesa,
  Encomendar,
  Footer,
  WhatsAppButton,
  MouseTrail,
} from './components';
import useSmoothScroll from './hooks/useSmoothScroll.js';

function App() {
  useSmoothScroll();

  return (
    // reducedMotion="never": as animações rodam mesmo com "reduzir movimento" ativo no sistema
    <MotionConfig reducedMotion="never">
      <div className="min-h-screen bg-surface">
        <MouseTrail />
        <Navbar />
        <main>
          <Hero />
          <Astronauta />
          <Portfolio />
          <Herois />
          <Casamento />
          <Futebol />
          <ComoFunciona />
          <Artesa />
          {/* Depoimentos desativado até a Amanda ter depoimentos reais (com autorização). */}
          {/* <Depoimentos /> */}
          <Encomendar />
        </main>
        <Footer />
        <WhatsAppButton />
      </div>
    </MotionConfig>
  );
}

export default App;
