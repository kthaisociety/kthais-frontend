// Images of a word for AsciiGrid to draw. Canvas-only, so call them on the client.

/** One large word, for the white page header. */
export function createWordMask(word: string): string | undefined {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;

  ctx.fillStyle = "white";
  ctx.font = "bold 200px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(word, 50, 50);
  return canvas.toDataURL("image/png");
}

/** The word tiled in staggered rows, like the contact page. */
export function createTiledMask(word: string): string | undefined {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;

  ctx.fillStyle = "white";
  ctx.font = "bold 120px Arial, Helvetica, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  const text = `${word} `;
  const wordWidth = Math.max(ctx.measureText(text).width, 1);
  const lineHeight = 140;
  for (let row = 0, y = 0; y < canvas.height + lineHeight; row += 1, y += lineHeight) {
    const offsetX = row % 2 === 0 ? 0 : -wordWidth * 0.35;
    for (let x = offsetX; x < canvas.width + wordWidth; x += wordWidth) {
      ctx.fillText(text, x, y);
    }
  }
  return canvas.toDataURL("image/png");
}
