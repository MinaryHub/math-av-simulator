import { THEME_META } from '../three/shaders';
import type { ColorTheme } from '../types';

export interface PosterExportOptions {
  glCanvas: HTMLCanvasElement;
  modeId: string;
  title: string;
  liveFormula: string;
  meaning: string;
  accentHex: string;
  theme: ColorTheme;
}

/**
 * Exports a museum-grade 1600×2000 archival art poster framing the live 3D WebGL artwork
 * with golden-ratio margins, hairline mat border, title, live formula signature, and edition stamp.
 */
export function exportGalleryPoster(opts: PosterExportOptions): void {
  const { glCanvas, modeId, title, liveFormula, meaning, accentHex, theme } = opts;

  const W = 1600;
  const H = 2000;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const themeMeta = THEME_META[theme] ?? THEME_META.cyber;

  // 1. Deep archival matte obsidian background
  ctx.fillStyle = '#060911';
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial glow behind artwork
  const radGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 60, W * 0.5, H * 0.42, W * 0.65);
  radGrad.addColorStop(0, `${accentHex}1F`);
  radGrad.addColorStop(1, 'rgba(6, 9, 17, 0)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Outer hairline gallery frame
  const outerPad = 56;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(outerPad, outerPad, W - outerPad * 2, H - outerPad * 2);

  // 3. Artwork window (golden-ratio proportioned upper mat)
  const artX = 112;
  const artY = 120;
  const artW = W - artX * 2; // 1376
  const artH = 1320;

  ctx.save();
  ctx.beginPath();
  ctx.rect(artX, artY, artW, artH);
  ctx.clip();

  // Fill art background in theme base color
  ctx.fillStyle = themeMeta.bg;
  ctx.fillRect(artX, artY, artW, artH);

  // Cover-fit source WebGL canvas centered cleanly inside artwork window
  const srcW = glCanvas.width || 1280;
  const srcH = glCanvas.height || 720;
  const scale = Math.max(artW / srcW, artH / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const drawX = artX + (artW - drawW) * 0.5;
  const drawY = artY + (artH - drawH) * 0.5;
  ctx.drawImage(glCanvas, drawX, drawY, drawW, drawH);
  ctx.restore();

  // Inner gallery bezel around artwork
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(artX, artY, artW, artH);

  // 4. Museum Plaque Typography (Bottom Zone)
  const textX = artX;
  let y = artY + artH + 78;

  // Accent dot + Exhibition Kicker
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(textX + 8, y - 6, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.font = '600 22px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.fillText('MATHEMATICAL COSMOS  ·  GENERATIVE EDITION', textX + 28, y);

  // Main Artwork Title
  y += 68;
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 46px ui-sans-serif, system-ui, -apple-system, sans-serif';
  ctx.fillText(title, textX, y, artW);

  // Live Formula Signature in luminous accent monospace
  y += 58;
  ctx.fillStyle = themeMeta.primary;
  ctx.font = '500 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(liveFormula, textX, y, artW);

  // Curatorial description (2 wrapped lines)
  y += 52;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.88)';
  ctx.font = '400 23px ui-sans-serif, system-ui, -apple-system, sans-serif';
  const words = meaning.split(' ');
  let line = '';
  let lineCount = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > artW && line) {
      ctx.fillText(line, textX, y);
      line = words[i];
      y += 34;
      lineCount++;
      if (lineCount >= 2) break;
    } else {
      line = test;
    }
  }
  if (line && lineCount < 2) {
    ctx.fillText(line, textX, y);
  }

  // Bottom archival divider & metadata stamp
  const footerY = H - 102;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(artX, footerY - 26);
  ctx.lineTo(artX + artW, footerY - 26);
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.font = '500 19px ui-monospace, SFMono-Regular, Menlo, monospace';
  const stamp = `PALETTE: ${theme.toUpperCase()}  ·  REAL-TIME GPU WEBGL  ·  ${new Date().toISOString().slice(0, 10)}`;
  ctx.fillText(stamp, artX, footerY + 6);

  const link = document.createElement('a');
  link.download = `math-cosmos-poster-${modeId}-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
