import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from '@napi-rs/canvas';
import PDFDocument from 'pdfkit';
import { certificateCopy, formatIssueDate } from './certificateCopy.js';
import { normalizeLevel } from './certificate.js';

/**
 * The certificate is drawn server-side on a canvas (Skia), which shapes and
 * orders every script correctly — Arabic joins and runs right to left, Chinese
 * and Japanese render in their own glyphs — and the result is placed on an A4
 * PDF page. Drawing it in one place is what keeps the PDF identical to what the
 * learner sees in the app.
 */

const here = path.dirname(fileURLToPath(import.meta.url));

const FONT_CANDIDATES = [
  path.resolve(here, '../assets/fonts'), // dist/assets/fonts (copied at build time)
  path.resolve(here, '../../assets/fonts'),
  path.resolve(here, '../../../backend/assets/fonts'),
  path.resolve(process.cwd(), 'backend/assets/fonts'),
  path.resolve(process.cwd(), 'assets/fonts'),
];

/** Designer artwork, dropped in without touching any logic. */
const ART_CANDIDATES = [
  path.resolve(here, '../assets/certificate'),
  path.resolve(here, '../../assets/certificate'),
  path.resolve(here, '../../../backend/assets/certificate'),
  path.resolve(process.cwd(), 'backend/assets/certificate'),
  path.resolve(process.cwd(), 'assets/certificate'),
];

function firstExisting(candidates: string[]): string | null {
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

const FONT_DIR = firstExisting(FONT_CANDIDATES);
const ART_DIR = firstExisting(ART_CANDIDATES);

const FONT_FILES = {
  latin: 'latin-sub.ttf',
  arabic: 'arabic-sub.ttf',
  cjkJp: 'jp-sub.ttf',
  cjkKr: 'kr-sub.ttf',
} as const;

const FAMILY = {
  latin: 'LingoVerseLatin',
  arabic: 'LingoVerseArabic',
  cjkJp: 'LingoVerseCJKJP',
  cjkKr: 'LingoVerseCJKKR',
} as const;

let fontsRegistered = false;

function registerFonts(): void {
  if (fontsRegistered) return;
  if (!FONT_DIR) {
    throw new Error('Certificate fonts not found: expected backend/assets/fonts');
  }
  for (const [key, file] of Object.entries(FONT_FILES)) {
    const fontPath = path.join(FONT_DIR, file);
    if (!fs.existsSync(fontPath)) {
      throw new Error(`Certificate font missing: ${file}`);
    }
    GlobalFonts.registerFromPath(fontPath, FAMILY[key as keyof typeof FAMILY]);
  }
  fontsRegistered = true;
}

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const CJK = /[\u3000-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uFF00-\uFFEF]/;

function fontFor(text: string): string {
  if (ARABIC.test(text)) return FAMILY.arabic;
  if (HANGUL.test(text)) return FAMILY.cjkKr;
  if (CJK.test(text)) return FAMILY.cjkJp;
  return FAMILY.latin;
}

interface DrawOptions {
  y: number;
  size: number;
  color?: string;
  align?: 'center' | 'left' | 'right';
  x?: number;
  maxWidth?: number;
  lineHeight?: number;
  rtl?: boolean;
}

interface DrawResult {
  y: number;
}

function wrapLines(ctx: SKRSContext2D, text: string, maxWidth: number): string[] {
  const hasSpaces = /\s/.test(text.trim());
  if (!hasSpaces) {
    // Chinese, Japanese and Korean wrap between characters.
    const lines: string[] = [];
    let current = '';
    for (const char of text) {
      const next = current + char;
      if (ctx.measureText(next).width > maxWidth && current) {
        lines.push(current);
        current = char;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawText(ctx: SKRSContext2D, text: string, options: DrawOptions): DrawResult {
  const {
    y,
    size,
    color = '#160f2e',
    align = 'center',
    x = PAGE_WIDTH / 2,
    maxWidth = CONTENT_WIDTH,
    lineHeight,
    rtl = false,
  } = options;

  ctx.save();
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.font = `${size}px ${fontFor(text)}`;

  const lines = wrapLines(ctx, text, maxWidth);
  const step = lineHeight || Math.round(size * 1.35);
  let cursor = y;
  for (const line of lines) {
    ctx.fillText(line, x, cursor);
    cursor += step;
  }
  ctx.restore();
  return { y: cursor };
}

const DPI = 200;
const A4_PT = { width: 595.28, height: 841.89 };
const PAGE_WIDTH = Math.round((A4_PT.width / 72) * DPI); // 1653
const PAGE_HEIGHT = Math.round((A4_PT.height / 72) * DPI); // 2339
const CONTENT_WIDTH = PAGE_WIDTH - 320;
const INK = '#160f2e';
const VIOLET = '#6d28d9';
const GOLD = '#b7791f';
const MUTED = '#5b5570';

function roundedRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Placeholder seal and signature. A designer can drop seal.png and
 * signature.png into backend/assets/certificate and they are used instead,
 * with no change to this file.
 */
async function drawSeal(ctx: SKRSContext2D, centreX: number, centreY: number, radius: number, sealText: string, rtl: boolean): Promise<void> {
  const artPath = ART_DIR ? path.join(ART_DIR, 'seal.png') : null;
  if (artPath && fs.existsSync(artPath)) {
    ctx.drawImage(await loadImage(artPath), centreX - radius, centreY - radius, radius * 2, radius * 2);
    return;
  }

  ctx.save();
  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = VIOLET;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.font = `42px ${FAMILY.latin}`;
  ctx.fillText('LV', centreX, centreY - 8);

  ctx.restore();

  drawText(ctx, sealText, { y: centreY + radius + 34, size: 16, color: MUTED, rtl });
}

async function drawSignature(ctx: SKRSContext2D, x: number, y: number, width: number): Promise<void> {
  const artPath = ART_DIR ? path.join(ART_DIR, 'signature.png') : null;
  if (artPath && fs.existsSync(artPath)) {
    ctx.drawImage(await loadImage(artPath), x - width / 2, y - 90, width, 90);
    return;
  }
  // Placeholder hand-drawn line, replaced by the real signature image.
  ctx.save();
  ctx.strokeStyle = '#2b2350';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y - 30);
  ctx.bezierCurveTo(x - width / 4, y - 78, x - width / 8, y + 4, x, y - 34);
  ctx.bezierCurveTo(x + width / 8, y - 66, x + width / 3, y - 6, x + width / 2, y - 40);
  ctx.stroke();
  ctx.restore();
}

export interface CertificateRenderInput {
  certificateId: string;
  holderName: string;
  languageCode: string;
  level: string;
  issuedAt: string;
  verificationUrl: string;
}

export async function renderCertificateImage(input: CertificateRenderInput): Promise<Buffer> {
  registerFonts();
  const copy = certificateCopy(input.languageCode);
  const rtl = copy.dir === 'rtl';
  const date = formatIssueDate(input.issuedAt, copy.dir);
  // In a right-to-left line, an unmarked ISO date renders as 23-12-2026.
  // The direction marks keep the date and the id in their own left-to-right run.
  const dateRun = rtl ? `\u200E${date}\u200E` : date;
  const idRun = rtl ? `\u200E${input.certificateId}\u200E` : input.certificateId;
  const level = normalizeLevel(input.level);

  const canvas = createCanvas(PAGE_WIDTH, PAGE_HEIGHT);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);

  // Frame: a quiet double border, no illustration.
  ctx.strokeStyle = VIOLET;
  ctx.lineWidth = 3;
  roundedRect(ctx, 70, 70, PAGE_WIDTH - 140, PAGE_HEIGHT - 140, 26);
  ctx.stroke();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  roundedRect(ctx, 92, 92, PAGE_WIDTH - 184, PAGE_HEIGHT - 184, 18);
  ctx.stroke();

  await drawSeal(ctx, PAGE_WIDTH / 2, 400, 100, copy.sealLine, rtl);

  drawText(ctx, copy.title, { y: 610, size: 64, color: INK, rtl });
  drawText(ctx, copy.subtitle, { y: 690, size: 26, color: VIOLET, rtl });

  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(PAGE_WIDTH / 2 - 220, 745);
  ctx.lineTo(PAGE_WIDTH / 2 + 220, 745);
  ctx.stroke();
  ctx.restore();

  drawText(ctx, input.holderName, { y: 880, size: 72, color: INK, rtl, maxWidth: CONTENT_WIDTH });

  const body = copy.bodyTemplate
    .replace('{language}', copy.languageName)
    .replace('{level}', level)
    .replace('{date}', dateRun);
  drawText(ctx, body, { y: 990, size: 30, color: MUTED, rtl, maxWidth: CONTENT_WIDTH - 80, lineHeight: 46 });

  const facts = `${copy.labels.language}: ${copy.languageName}    ·    ${copy.labels.level}: ${level}    ·    ${copy.labels.issued}: ${dateRun}`;
  drawText(ctx, facts, { y: 1250, size: 26, color: INK, rtl });

  drawText(ctx, `${copy.labels.id}: ${idRun}`, { y: 1320, size: 24, color: MUTED, rtl });
  if (input.verificationUrl) {
    const verifyRun = rtl ? `\u200E${input.verificationUrl}\u200E` : input.verificationUrl;
    drawText(ctx, `${copy.labels.verify}: ${verifyRun}`, { y: 1370, size: 19, color: VIOLET, rtl, maxWidth: CONTENT_WIDTH });
  }

  await drawSignature(ctx, PAGE_WIDTH / 2, 1980, 420);
  ctx.save();
  ctx.strokeStyle = '#cfc8e6';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(PAGE_WIDTH / 2 - 210, 1990);
  ctx.lineTo(PAGE_WIDTH / 2 + 210, 1990);
  ctx.stroke();
  ctx.restore();

  drawText(ctx, 'LingoVerse', { y: 2035, size: 26, color: INK });
  drawText(ctx, copy.issuerLine, { y: 2075, size: 18, color: MUTED, rtl });

  return canvas.toBuffer('image/png');
}

export async function renderCertificatePdf(input: CertificateRenderInput): Promise<Buffer> {
  const image = await renderCertificateImage(input);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `Certificate of completion · LingoVerse · ${input.certificateId}`,
        Author: 'LingoVerse',
        Subject: 'CEFR-aligned course completion',
        Creator: 'LingoVerse',
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.image(image, 0, 0, { width: A4_PT.width, height: A4_PT.height });
    doc.end();
  });
}
