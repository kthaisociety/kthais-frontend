const MAX_DIMENSION = 1600;
const SKIP_BELOW_BYTES = 200 * 1024;
const WEBP_QUALITY = 0.9;
const JPEG_QUALITY = 0.9;

let webpEncodeSupported: boolean | null = null;

// Safari/WebKit silently returns PNG from canvas.toBlob("image/webp"), so check once.
function supportsWebpEncoding(): boolean {
  if (webpEncodeSupported !== null) return webpEncodeSupported;
  try {
    const testCanvas = document.createElement("canvas");
    testCanvas.width = 1;
    testCanvas.height = 1;
    webpEncodeSupported = testCanvas
      .toDataURL("image/webp")
      .startsWith("data:image/webp");
  } catch {
    webpEncodeSupported = false;
  }
  return webpEncodeSupported;
}

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, "") || "profile";
  return `${base}${ext}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Downscales and re-encodes a profile image before upload so multi-MB camera
 * originals become ~80-150 KB WebP/JPEG files. Leaves GIFs, already-small
 * images, or unreadable files untouched as a safe fallback.
 */
export async function compressProfileImage(file: File): Promise<File> {
  if (
    typeof document === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/gif" ||
    file.type === "image/svg+xml"
  ) {
    return file;
  }

  let bitmap: ImageBitmap | null = null;
  const canvas = document.createElement("canvas");

  try {
    // createImageBitmap applies EXIF orientation automatically in modern browsers.
    bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    if (width <= 0 || height <= 0) return file;

    const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height));
    if (scale === 1 && file.size <= SKIP_BELOW_BYTES) {
      return file;
    }

    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    canvas.width = targetW;
    canvas.height = targetH;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    const useWebp = supportsWebpEncoding();
    const targetMime = useWebp ? "image/webp" : "image/jpeg";
    const quality = useWebp ? WEBP_QUALITY : JPEG_QUALITY;

    if (!useWebp) {
      // Avoid black backgrounds when converting transparent PNGs to JPEG.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetW, targetH);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const blob = await canvasToBlob(canvas, targetMime, quality);
    if (!blob || blob.type !== targetMime) return file;
    if (scale === 1 && blob.size >= file.size) return file;

    const ext = targetMime === "image/webp" ? ".webp" : ".jpg";
    return new File([blob], replaceExtension(file.name, ext), {
      type: targetMime,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    bitmap?.close();
    canvas.width = 0;
    canvas.height = 0;
  }
}
