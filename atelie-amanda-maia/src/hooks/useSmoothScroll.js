import { useEffect } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Rolagem suave com inércia (desktop/mouse). No toque, o celular já tem
 * inércia nativa, então o Lenis não interfere.
 * Ativo mesmo com "reduzir movimento" ligado no sistema.
 */
export default function useSmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08, // quanto menor, mais longa a "desaceleração"
      autoRaf: true,
      anchors: true,
      // O Lenis respeita "reduzir movimento" por padrão (desliga a suavidade e faz
      // os links do menu pularem de uma vez). Aqui o site mantém tudo ativo.
      respectReducedMotion: false,
    });

    return () => lenis.destroy();
  }, []);
}
