import { useEffect, useRef } from 'react';

/**
 * Pré-carrega uma sequência de imagens e devolve uma ref com o array de
 * HTMLImageElement (posição vazia = ainda carregando).
 *
 * O primeiro e o último quadro são pedidos antes dos demais, para que o hero
 * tenha algo para mostrar o quanto antes. `onFrameLoad` é chamado a cada
 * quadro pronto (útil para redesenhar o canvas).
 *
 * `coarseFirst`: pede primeiro 1 a cada 8 quadros, depois 1 a cada 4, e assim
 * por diante. Em conexões lentas a animação já funciona (com menos quadros)
 * enquanto o resto chega.
 */
function loadOrder(frameCount, coarseFirst) {
  const order = [0, frameCount - 1];
  const seen = new Set(order);
  const steps = coarseFirst ? [8, 4, 2, 1] : [1];
  steps.forEach((step) => {
    for (let i = 0; i < frameCount; i += step) {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    }
  });
  return order;
}

export default function useImageSequence({
  frameCount,
  getFrameSrc,
  enabled = true,
  coarseFirst = false,
  onFrameLoad,
}) {
  const framesRef = useRef([]);
  const onLoadRef = useRef(onFrameLoad);

  useEffect(() => {
    onLoadRef.current = onFrameLoad;
  }, [onFrameLoad]);

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    const frames = new Array(frameCount);
    framesRef.current = frames;

    loadOrder(frameCount, coarseFirst).forEach((index) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        frames[index] = img;
        onLoadRef.current?.(index);
      };
      img.src = getFrameSrc(index);
    });

    return () => {
      cancelled = true;
    };
  }, [frameCount, getFrameSrc, enabled, coarseFirst]);

  return framesRef;
}
