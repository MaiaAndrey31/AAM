import { useCallback, useEffect, useRef } from 'react';
import { useMotionValueEvent } from 'framer-motion';
import useImageSequence from '../hooks/useImageSequence.js';

/**
 * Desenha num <canvas> o quadro da sequência correspondente ao progresso
 * (MotionValue de 0 a 1). A imagem cobre todo o canvas, como object-fit: cover,
 * mantendo visível o ponto `sequence.focus`.
 */
export default function ScrollSequence({
  sequence,
  progress,
  className = '',
  label,
  enabled = true,
  coarseFirst = false,
}) {
  // fit: 'cover' (padrão, como o hero) ou 'height' (altura inteira, ver draw).
  const { frameCount, getFrameSrc, focus, fit = 'cover', anchor, zoomToCover } = sequence;
  const canvasRef = useRef(null);
  const currentRef = useRef(-1);
  const onFrameLoadRef = useRef(() => {});

  const framesRef = useImageSequence({
    frameCount,
    getFrameSrc,
    enabled,
    coarseFirst,
    onFrameLoad: (index) => onFrameLoadRef.current(index),
  });

  const frameForProgress = useCallback(
    () => Math.round(Math.min(1, Math.max(0, progress.get())) * (frameCount - 1)),
    [progress, frameCount],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const frames = framesRef.current;
    if (!canvas || !frames.length) return;

    // Quadro desejado; se ainda não carregou, usa o mais próximo já pronto.
    const target = frameForProgress();
    currentRef.current = target;
    let img = frames[target];
    for (let d = 1; !img && d < frameCount; d += 1) {
      img = frames[target - d] || frames[target + d];
    }
    if (!img) return;

    const ctx = canvas.getContext('2d');

    if (fit === 'height') {
      // Altura inteira sempre visível (nada cortado em cima/embaixo). O ponto
      // `anchor.frameX` do quadro fica em `anchor.screenX` da tela; se sobrar
      // espaço nas laterais, ele é preenchido com o próprio quadro espelhado,
      // para céu e chão continuarem sem emenda.
      // Ignora as colunas da borda do quadro (costumam ser mais escuras e
      // apareceriam como uma linha na emenda com o espelho).
      const EDGE = 4;
      const sw = img.naturalWidth - EDGE * 2;
      const sh = img.naturalHeight;
      // `zoomToCover: [início, fim]` (progresso): nesse trecho o quadro cresce
      // suavemente até cobrir a tela inteira, centralizado (some o espelho).
      let t = 0;
      if (zoomToCover) {
        const [from, to] = zoomToCover;
        const p = Math.min(1, Math.max(0, (progress.get() - from) / (to - from)));
        t = p * p * (3 - 2 * p);
      }
      const fitScale = canvas.height / sh;
      const coverScale = Math.max(canvas.width / sw, canvas.height / sh);
      const scale = fitScale + (Math.max(coverScale, fitScale) - fitScale) * t;
      const w = sw * scale;
      const h = sh * scale;
      const anchoredX = canvas.width * anchor.screenX - w * anchor.frameX;
      const x = anchoredX + ((canvas.width - w) / 2 - anchoredX) * t;
      const y = (canvas.height - h) / 2;
      const drawAt = (dx) => ctx.drawImage(img, EDGE, 0, sw, sh, dx, y, w, h);
      if (t > 0) ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawAt(x);
      if (x > 0) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(-1, 1);
        drawAt(0);
        ctx.restore();
      }
      if (x + w < canvas.width) {
        ctx.save();
        ctx.translate(x + 2 * w, 0);
        ctx.scale(-1, 1);
        drawAt(0);
        ctx.restore();
      }
      return;
    }

    const scale = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, (canvas.width - w) * focus.x, (canvas.height - h) * focus.y, w, h);
  }, [framesRef, frameCount, frameForProgress, fit, anchor, focus, zoomToCover, progress]);

  // Redesenha quando chega o quadro atual (ou o primeiro disponível).
  useEffect(() => {
    onFrameLoadRef.current = (index) => {
      const current = frameForProgress();
      if (index === current || !framesRef.current[current]) draw();
    };
  }, [draw, framesRef, frameForProgress]);

  // Mantém a resolução do canvas igual ao tamanho na tela (nitidez em telas retina).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  useMotionValueEvent(progress, 'change', () => {
    const zooming = zoomToCover && progress.get() > zoomToCover[0] - 0.02 && progress.get() < zoomToCover[1] + 0.02;
    if (zooming || frameForProgress() !== currentRef.current) requestAnimationFrame(draw);
  });

  return <canvas ref={canvasRef} className={className} role="img" aria-label={label} />;
}
