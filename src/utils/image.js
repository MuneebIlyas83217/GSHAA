// Team member photos are stored inline (data URL) inside the company document,
// so they must stay small or every API response that includes the company grows
// by megabytes. Compress to a small square-ish JPEG before persisting.

const MAX_DIMENSION = 256;
const JPEG_QUALITY = 0.8;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the image.'));
    img.src = src;
  });
}

/**
 * Downscale and re-encode an image (File or data URL) to a compact JPEG data URL.
 * Returns the original data URL if compression would make it larger.
 */
export async function compressImage(source, { maxDimension = MAX_DIMENSION, quality = JPEG_QUALITY } = {}) {
  const original = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImage(original);

  const width = img.width || maxDimension;
  const height = img.height || maxDimension;
  const scale = Math.min(1, maxDimension / Math.max(width, height));
  const outWidth = Math.max(1, Math.round(width * scale));
  const outHeight = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return original;

  // White backdrop so transparent PNGs don't turn black when encoded as JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outWidth, outHeight);
  ctx.drawImage(img, 0, 0, outWidth, outHeight);

  const compressed = canvas.toDataURL('image/jpeg', quality);
  return compressed.length < original.length ? compressed : original;
}

/** True when a stored photo is an inline data URL larger than `maxBytes`. */
export function isOversizedDataUrl(value, maxBytes = 60000) {
  return typeof value === 'string' && value.startsWith('data:') && value.length > maxBytes;
}
