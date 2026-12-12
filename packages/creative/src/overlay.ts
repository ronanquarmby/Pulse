export const EXPORT_SIZES = {
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
} as const;

export type OverlayAspect = keyof typeof EXPORT_SIZES;

export type OverlaySpec = {
  aspect: OverlayAspect;
  title: string;
  footer: string;
  outline: boolean;
  shadow: boolean;
  margin: number;
  scale: number;
  offsetX: number;
  offsetY: number;
  format: "png" | "jpeg";
};

const FONT = "Arial, 'DejaVu Sans', 'Noto Sans', sans-serif";

export function assertOverlaySpec(spec: OverlaySpec) {
  if (spec.aspect !== "4:5" && spec.aspect !== "1:1") throw new Error("validation");
  if (spec.format !== "png" && spec.format !== "jpeg") throw new Error("validation");
  if (!Number.isInteger(spec.margin) || spec.margin < 32 || spec.margin > 160) throw new Error("validation");
  if (spec.scale < 1 || spec.scale > 2) throw new Error("validation");
  if (!Number.isInteger(spec.offsetX) || !Number.isInteger(spec.offsetY)) throw new Error("validation");
  if (Math.abs(spec.offsetX) > 400 || Math.abs(spec.offsetY) > 400) throw new Error("validation");
  wrapOverlayText(spec.title, 22, 3);
  wrapOverlayText(spec.footer, 32, 2);
}

export function wrapOverlayText(text: string, maxChars: number, maxLines: number) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (word.length > maxChars) throw new Error("overlay_too_long");
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
    if (lines.length > maxLines) throw new Error("overlay_too_long");
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) throw new Error("overlay_too_long");
  return lines;
}

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function overlaySvg(spec: OverlaySpec) {
  assertOverlaySpec(spec);
  const size = EXPORT_SIZES[spec.aspect];
  const title = wrapOverlayText(spec.title, 22, 3);
  const footer = wrapOverlayText(spec.footer, 32, 2);
  const paint = [
    spec.outline ? `stroke="#102033" stroke-width="6" paint-order="stroke fill"` : "",
    spec.shadow ? `filter="url(#shadow)"` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const titleBand = title.length === 0 ? "" : `<rect x="${spec.margin}" y="${spec.margin}" width="${size.width - spec.margin * 2}" height="${title.length * 68 + 24}" fill="#102033" fill-opacity="0.45"/>`;
  const footerHeight = footer.length * 52 + 24;
  const footerY = size.height - spec.margin - footerHeight;
  const footerBand = footer.length === 0 ? "" : `<rect x="${spec.margin}" y="${footerY}" width="${size.width - spec.margin * 2}" height="${footerHeight}" fill="#102033" fill-opacity="0.45"/>`;
  const titleText = title
    .map((line, index) => `<text x="${spec.margin + 16}" y="${spec.margin + 64 + index * 68}">${escapeXml(line)}</text>`)
    .join("");
  const footerText = footer
    .map((line, index) => `<text x="${spec.margin + 16}" y="${footerY + 48 + index * 52}" font-size="36">${escapeXml(line)}</text>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}">
  <defs>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#102033" flood-opacity="0.85"/>
    </filter>
  </defs>
  ${titleBand}
  ${footerBand}
  <g fill="#ffffff" font-family="${FONT}" font-size="54" font-weight="700" ${paint}>
    ${titleText}
    ${footerText}
  </g>
</svg>`;
}
