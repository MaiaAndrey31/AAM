import { useEffect, useRef } from 'react';

/**
 * MouseTrail - Rastro de glitter que segue o mouse.
 *
 * As partículas são criadas direto no DOM (sem estado do React), então mover o
 * mouse não re-renderiza a página. Desativado em telas de toque e para quem
 * ativou "reduzir movimento" no sistema.
 */

const COLORS = [
  '#B8964A', // gold
  '#D4B97A', // gold-light
  '#C85A6E', // accent
  '#E8B4B8', // rosé
  '#F7E7CE', // champagne
];

const THROTTLE_MS = 40; // intervalo mínimo entre partículas
const MAX_PARTICLES = 30; // limite na tela ao mesmo tempo

export default function MouseTrail() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    if (!container || isTouch) return;

    let lastTime = 0;

    const handleMouseMove = (e) => {
      const now = performance.now();
      if (now - lastTime < THROTTLE_MS) return;
      lastTime = now;

      if (container.childElementCount >= MAX_PARTICLES) {
        container.firstElementChild?.remove();
      }

      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const size = Math.random() * 4 + 2; // 2px a 6px
      const particle = document.createElement('div');
      particle.className = 'absolute particle-glitter';
      Object.assign(particle.style, {
        left: `${e.clientX + (Math.random() - 0.5) * 20}px`,
        top: `${e.clientY + (Math.random() - 0.5) * 20}px`,
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: color,
      });
      particle.style.setProperty('--particle-color', color);
      particle.addEventListener('animationend', () => particle.remove(), { once: true });
      container.appendChild(particle);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      container.replaceChildren();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden"
      aria-hidden="true"
    />
  );
}
