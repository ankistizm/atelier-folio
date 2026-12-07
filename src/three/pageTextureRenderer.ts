import { SPREADS, ThemePalette } from '../data/themes';
import { PlannerState, SpreadId } from '../types/planner';
import { getDayPartsTr, getMonthGrid, getMonthKey, getWeekDays } from '../utils/dates';

const TEX_W = 860;
const TEX_H = 1152;

function truncate(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let s = text;
  while (s.length > 3 && ctx.measureText(s + '…').width > maxW) {
    s = s.slice(0, -1);
  }
  return s + '…';
}

function drawPaperBase(
  ctx: CanvasRenderingContext2D,
  palette: ThemePalette,
  side: 'left' | 'right',
  footerText: string
): void {
  ctx.fillStyle = palette.paperColor;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Subtle cotton fiber speckles
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = palette.isDarkPaper ? 'rgba(255,255,255,0.015)' : 'rgba(60,40,20,0.018)';
    ctx.fillRect(Math.random() * TEX_W, Math.random() * TEX_H, 1.5, 1.5);
  }

  // Spine crease shading
  const spineGrad =
    side === 'left'
      ? ctx.createLinearGradient(TEX_W - 78, 0, TEX_W, 0)
      : ctx.createLinearGradient(0, 0, 78, 0);

  if (side === 'left') {
    spineGrad.addColorStop(0, 'rgba(0,0,0,0)');
    spineGrad.addColorStop(1, palette.isDarkPaper ? 'rgba(0,0,0,0.46)' : 'rgba(35,22,12,0.16)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(TEX_W - 78, 0, 78, TEX_H);
  } else {
    spineGrad.addColorStop(0, palette.isDarkPaper ? 'rgba(0,0,0,0.46)' : 'rgba(35,22,12,0.16)');
    spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spineGrad;
    ctx.fillRect(0, 0, 78, TEX_H);
  }

  // Ruled lines
  ctx.fillStyle = palette.paperLineColor;
  for (let y = 136; y < TEX_H - 64; y += 36) {
    ctx.fillRect(54, y, TEX_W - 108, 1);
  }

  // Margin rule
  ctx.fillStyle = palette.paperMarginColor;
  ctx.globalAlpha = 0.4;
  ctx.fillRect(78, 92, 1.5, TEX_H - 150);
  ctx.globalAlpha = 1;

  // Footer page mark
  ctx.fillStyle = palette.uiInkMuted;
  ctx.font = '500 15px "JetBrains Mono", monospace';
  ctx.textAlign = side === 'left' ? 'left' : 'right';
  ctx.fillText(footerText, side === 'left' ? 56 : TEX_W - 56, TEX_H - 30);
}

export function renderSpreadPageCanvas(
  canvas: HTMLCanvasElement,
  state: PlannerState,
  palette: ThemePalette,
  spreadId: SpreadId,
  side: 'left' | 'right',
  dateOverride?: string
): void {
  if (canvas.width !== TEX_W) canvas.width = TEX_W;
  if (canvas.height !== TEX_H) canvas.height = TEX_H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const targetDate = dateOverride ?? state.selectedDate;
  const spreadMeta = SPREADS.find((s) => s.id === spreadId) ?? SPREADS[2];

  if (!state.setupCompleted) {
    drawPaperBase(ctx, palette, side, side === 'left' ? '01' : '02');
    ctx.fillStyle = palette.uiInkPrimary;
    ctx.font = '700 38px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(side === 'left' ? 'Atelier Folio Kurulumu' : 'Basılı Ajanda Ayarları', 96, 120);
    return;
  }

  drawPaperBase(ctx, palette, side, `${spreadMeta.shortLabel} · ${targetDate}`);

  const padX = 96;
  const maxW = TEX_W - padX - 58;
  ctx.textAlign = 'left';

  if (spreadId === 'daily') {
    const parts = getDayPartsTr(targetDate);
    const dayEntry = state.days[targetDate];

    if (side === 'left') {
      // Big classic printed day numeral + month/weekday
      ctx.fillStyle = palette.uiAccent;
      ctx.font = '700 68px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(parts.dayNum, padX, 132);

      ctx.fillStyle = palette.uiInkPrimary;
      ctx.font = '700 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(parts.weekday, padX + 84, 108);
      ctx.fillStyle = palette.uiInkSecondary;
      ctx.font = '500 18px "Inter", sans-serif';
      ctx.fillText(`${parts.monthYear} · ${parts.weekNum}. Hafta`, padX + 84, 136);

      // Hourly grid lines & blocks
      const startH = state.settings.workStartHour ?? 8;
      const endH = state.settings.workEndHour ?? 21;
      const blocks = dayEntry?.schedule ?? [];
      let y = 200;
      for (let h = startH; h <= Math.min(endH, startH + 12); h++) {
        const hStr = String(h).padStart(2, '0');
        ctx.fillStyle = palette.uiInkMuted;
        ctx.font = '600 15px "JetBrains Mono", monospace';
        ctx.fillText(`${hStr}:00`, padX, y);

        const match = blocks.find((b) => b.time.startsWith(`${hStr}:`));
        if (match) {
          ctx.fillStyle = match.completed ? palette.uiInkMuted : palette.uiInkPrimary;
          ctx.font = '600 18px "Inter", sans-serif';
          ctx.fillText(truncate(ctx, match.title, maxW - 88), padX + 82, y);
        }
        y += 66;
      }
    } else {
      ctx.fillStyle = palette.uiInkPrimary;
      ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`Görevler & Notlar · ${parts.dayNum} ${parts.monthYear}`, padX, 118);

      const dayTasks = state.tasks.filter((t) => t.date === targetDate);
      let y = 192;
      if (dayTasks.length === 0) {
        ctx.fillStyle = palette.uiInkMuted;
        ctx.font = 'italic 18px "Inter", sans-serif';
        ctx.fillText('Bu gün için henüz görev eklenmedi.', padX, y);
      } else {
        dayTasks.slice(0, 8).forEach((t) => {
          ctx.strokeStyle = t.completed ? palette.uiSecondaryAccent : palette.uiAccent;
          ctx.lineWidth = 2;
          ctx.strokeRect(padX, y - 16, 18, 18);
          ctx.fillStyle = t.completed ? palette.uiInkMuted : palette.uiInkPrimary;
          ctx.font = '500 19px "Inter", sans-serif';
          ctx.fillText(truncate(ctx, `[${t.priority}] ${t.title}`, maxW - 36), padX + 32, y);
          y += 58;
        });
      }

      if (dayEntry?.reflection) {
        ctx.fillStyle = palette.uiInkSecondary;
        ctx.font = '400 17px "Inter", sans-serif';
        ctx.fillText(truncate(ctx, dayEntry.reflection, maxW), padX, 760);
      }
    }
    return;
  }

  if (spreadId === 'monthly') {
    const monthKey = getMonthKey(targetDate);
    const [yNum, mNum] = monthKey.split('-').map(Number);
    const monthLabel = new Date(yNum, mNum - 1, 1).toLocaleDateString('tr-TR', {
      month: 'long',
      year: 'numeric',
    });

    if (side === 'left') {
      ctx.fillStyle = palette.uiInkPrimary;
      ctx.font = '700 38px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(monthLabel.toUpperCase(), padX, 122);

      let y = 208;
      const monthDeadlines = state.deadlines.filter((d) => d.date.startsWith(monthKey));
      monthDeadlines.slice(0, 8).forEach((d) => {
        ctx.fillStyle = palette.uiAccent;
        ctx.font = '600 16px "JetBrains Mono", monospace';
        ctx.fillText(`${d.date} · ${d.kind}`, padX, y);
        ctx.fillStyle = palette.uiInkPrimary;
        ctx.font = '500 19px "Inter", sans-serif';
        ctx.fillText(truncate(ctx, d.title, maxW), padX, y + 28);
        y += 80;
      });
    } else {
      ctx.fillStyle = palette.uiInkPrimary;
      ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(`${monthLabel} Takvimi`, padX, 114);

      const cells = getMonthGrid(targetDate, state.settings.weekStartsMonday);
      const cellW = maxW / 7;
      const cellH = 128;
      const startX = padX;
      const startY = 175;
      const headers = state.settings.weekStartsMonday
        ? ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
        : ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = palette.uiInkMuted;
      headers.forEach((hd, i) => ctx.fillText(hd, startX + i * cellW + 8, startY - 12));

      cells.forEach((cell, idx) => {
        const col = idx % 7;
        const row = Math.floor(idx / 7);
        const cx = startX + col * cellW;
        const cy = startY + row * cellH;
        ctx.strokeStyle = palette.uiBorder;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, cy, cellW, cellH);

        ctx.fillStyle = cell.inCurrentMonth ? palette.uiInkPrimary : palette.uiInkMuted;
        ctx.font = cell.iso === targetDate ? '700 16px "JetBrains Mono", monospace' : '500 15px "JetBrains Mono", monospace';
        ctx.fillText(String(cell.dayNum), cx + 8, cy + 24);
      });
    }
    return;
  }

  if (spreadId === 'weekly') {
    const weekDays = getWeekDays(targetDate, state.settings.weekStartsMonday);
    const slice = side === 'left' ? weekDays.slice(0, 4) : weekDays.slice(4, 7);
    ctx.fillStyle = palette.uiInkPrimary;
    ctx.font = '700 34px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(side === 'left' ? 'Pazartesi – Perşembe' : 'Cuma – Pazar & Hedefler', padX, 118);

    let y = 192;
    slice.forEach((wd) => {
      ctx.fillStyle = palette.uiAccent;
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(`${wd.dayNum} ${wd.dayLong}`, padX, y);
      const blocks = state.days[wd.iso]?.schedule ?? [];
      blocks.slice(0, 3).forEach((b, bi) => {
        ctx.fillStyle = palette.uiInkPrimary;
        ctx.font = '400 16px "Inter", sans-serif';
        ctx.fillText(truncate(ctx, `${b.time} ${b.title}`, maxW), padX + 12, y + 28 + bi * 24);
      });
      y += 210;
    });
    return;
  }

  // Academic / Notes / Settings simple header snapshot
  ctx.fillStyle = palette.uiInkPrimary;
  ctx.font = '700 36px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(side === 'left' ? spreadMeta.leftTitle : spreadMeta.rightTitle, padX, 120);
}
