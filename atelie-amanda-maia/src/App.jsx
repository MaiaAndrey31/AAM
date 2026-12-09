import { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import {
  Loader,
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
  const [loading, setLoading] = useState(true);
  // A abertura roda em todo carregamento; o site entra enquanto a logo ainda está viajando até o menu.
  const [entered, setEntered] = useState(false);

  return (
    // reducedMotion="never": as animações rodam mesmo com "reduzir movimento" ativo no sistema
    <MotionConfig reducedMotion="never">
      <div className="min-h-screen bg-surface">
        <MouseTrail />
        <Navbar entered={entered} showLogo={!loading} />
        <main>
          <Hero entered={entered} />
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
        {loading && (
          <Loader
            onReveal={() => setEntered(true)}
            onDone={() => setLoading(false)}
          />
        )}
      </div>
    </MotionConfig>
  );
}

export default App;
