import { describeRingSector, hourToAngle, polarToCartesian } from "./dial";
import type { ActivityConfig, ReviewResult } from "@/types";

/** 将拨盘渲染为 canvas 图片并触发下载 */
export async function exportReviewImage(
  activities: ActivityConfig[],
  boundaries: number[],
  review: ReviewResult,
): Promise<void> {
  const W = 800;
  const H = 1100;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 背景
  const bg = ctx.createRadialGradient(W / 2, 200, 50, W / 2, 200, 700);
  bg.addColorStop(0, "#15224A");
  bg.addColorStop(0.6, "#0B1437");
  bg.addColorStop(1, "#070D26");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 星点装饰
  ctx.fillStyle = "rgba(244,236,216,0.5)";
  const stars = [
    [80, 100], [720, 80], [150, 60], [680, 150], [60, 300], [740, 350],
    [100, 980], [700, 1020], [200, 1060], [620, 1050],
  ];
  for (const [sx, sy] of stars) {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 标题
  ctx.fillStyle = "#F4ECD8";
  ctx.font = '600 42px "Cormorant Garamond", serif';
  ctx.textAlign = "center";
  ctx.fillText("今日拨盘复盘", W / 2, 70);

  ctx.fillStyle = "#9AA3C7";
  ctx.font = '14px "JetBrains Mono", monospace';
  ctx.fillText(review.date, W / 2, 96);

  // 分隔线
  ctx.strokeStyle = "rgba(232,193,106,0.4)";
  ctx.beginPath();
  ctx.moveTo(W / 2 - 120, 112);
  ctx.lineTo(W / 2 + 120, 112);
  ctx.stroke();

  // 拨盘
  const cx = W / 2;
  const cy = 320;
  const rOuter = 160;
  const rInner = 90;

  // 外环
  ctx.strokeStyle = "rgba(232,193,106,0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, rOuter + 8, 0, Math.PI * 2);
  ctx.stroke();

  // 扇区
  activities.forEach((act, i) => {
    const start = boundaries[i];
    const end = boundaries[(i + 1) % activities.length];
    const startAngle = (hourToAngle(start) - 90) * (Math.PI / 180);
    const endAngle = (hourToAngle(end) - 90) * (Math.PI / 180);
    const span = ((end - start) % 24 + 24) % 24;
    if (span <= 0) return;

    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, startAngle, endAngle);
    ctx.arc(cx, cy, rInner, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = act.color + "cc";
    ctx.fill();
    ctx.strokeStyle = "rgba(7,13,38,0.5)";
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // 中心评分
  ctx.fillStyle = "#F4ECD8";
  ctx.font = '600 48px "Cormorant Garamond", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(review.balanceScore), cx, cy - 8);
  ctx.fillStyle = "#9AA3C7";
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillText("/ 100", cx, cy + 24);
  ctx.textBaseline = "alphabetic";

  // 各活动点评
  let y = 540;
  ctx.font = '600 18px "Noto Serif SC", serif';
  ctx.fillStyle = "#E8C16A";
  ctx.textAlign = "left";
  ctx.fillText("各活动点评", 80, y);
  y += 28;

  review.segmentComments.forEach((c) => {
    // 色点
    ctx.beginPath();
    ctx.arc(92, y - 5, 5, 0, Math.PI * 2);
    ctx.fillStyle = c.color;
    ctx.fill();

    ctx.fillStyle = "#F4ECD8";
    ctx.font = '500 15px "Noto Serif SC", serif';
    ctx.fillText(`${c.name}  ${c.hours.toFixed(1)}h · ${c.percent}%`, 108, y);
    y += 22;

    if (c.comment) {
      ctx.fillStyle = "#9AA3C7";
      ctx.font = '13px "Noto Serif SC", serif';
      ctx.fillText(c.comment, 108, y);
      y += 20;
    }

    // 较昨日
    if (review.comparison) {
      const cmp = review.comparison.find((x) => x.activityId === c.activityId);
      if (cmp && cmp.deltaHours !== 0) {
        const sign = cmp.deltaHours > 0 ? "+" : "";
        ctx.fillStyle = cmp.deltaHours > 0 ? "#E07A5F" : "#81B29A";
        ctx.font = '12px "JetBrains Mono", monospace';
        ctx.fillText(`较昨日 ${sign}${cmp.deltaHours.toFixed(1)}h`, 108, y);
        y += 18;
      }
    }
    y += 8;
  });

  // 偏离警示
  if (review.deviationStreaks.length > 0) {
    y += 8;
    ctx.fillStyle = "#E07A5F";
    ctx.font = '600 15px "Noto Serif SC", serif';
    ctx.fillText("⚠ 连续偏离警示", 80, y);
    y += 24;
    review.deviationStreaks.forEach((s) => {
      ctx.fillStyle = "#E07A5F";
      ctx.font = '13px "Noto Serif SC", serif';
      ctx.fillText(
        `${s.name} 已连续 ${s.days} 天偏${s.direction === "low" ? "少" : "多"}`,
        96,
        y,
      );
      y += 20;
    });
  }

  // 箴言
  y = H - 100;
  ctx.strokeStyle = "rgba(232,193,106,0.25)";
  ctx.beginPath();
  ctx.moveTo(80, y);
  ctx.lineTo(W - 80, y);
  ctx.stroke();
  y += 30;
  ctx.fillStyle = "#9AA3C7";
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("今日箴言", W / 2, y);
  y += 28;
  ctx.fillStyle = "#F4ECD8";
  ctx.font = 'italic 17px "Cormorant Garamond", "Noto Serif SC", serif';
  wrapText(ctx, `「${review.suggestion}」`, W / 2, y, W - 160, 24);

  // 底部水印
  ctx.fillStyle = "rgba(154,163,199,0.5)";
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("HOROLOGIUM VITAE · 人生拨盘", W / 2, H - 24);

  // 触发下载
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-dial-${review.date}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, "image/png");
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const chars = text.split("");
  let line = "";
  let yy = y;
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = ch;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}
