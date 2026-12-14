export const MIN_FONT_SIZE = 8;
export const MAX_FONT_SIZE = 72;

/**
 * The only inline style text may keep: a whole-pixel font size the toolbar's dial could set.
 * Anything else (colours, fonts, sizes in pt from Word) is dropped, so text falls back to the theme.
 */
export function allowedTextStyle(style: string): string {
  const px = /(?:^|;)\s*font-size:\s*(\d+)px\s*(?:;|$)/i.exec(style)?.[1];
  const size = Number(px);
  return px && size >= MIN_FONT_SIZE && size <= MAX_FONT_SIZE ? `font-size: ${size}px;` : "";
}
