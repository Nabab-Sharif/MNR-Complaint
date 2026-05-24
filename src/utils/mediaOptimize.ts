// Media optimization utilities — keeps uploads small for mobile data.

export const IMAGE_MAX_DIMENSION = 1280; // px (longest side)
export const IMAGE_TARGET_BYTES = 500 * 1024; // ~500 KB target
export const IMAGE_INPUT_MAX_BYTES = 15 * 1024 * 1024; // reject huge inputs (>15MB)
export const VOICE_MAX_DURATION_SEC = 120; // 2 min cap
export const VOICE_BITRATE = 24000; // 24 kbps opus — voice quality, tiny size

/**
 * Compress an image File via canvas. Resizes longest side to IMAGE_MAX_DIMENSION,
 * iteratively reduces JPEG quality until under IMAGE_TARGET_BYTES (or quality floor).
 */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  if (file.size > IMAGE_INPUT_MAX_BYTES) {
    throw new Error(`Image too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 15 MB.`);
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });

  let { width, height } = img;
  if (width > height && width > IMAGE_MAX_DIMENSION) {
    height = Math.round(height * (IMAGE_MAX_DIMENSION / width));
    width = IMAGE_MAX_DIMENSION;
  } else if (height >= width && height > IMAGE_MAX_DIMENSION) {
    width = Math.round(width * (IMAGE_MAX_DIMENSION / height));
    height = IMAGE_MAX_DIMENSION;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.8;
  let blob: Blob | null = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
  while (blob && blob.size > IMAGE_TARGET_BYTES && quality > 0.4) {
    quality -= 0.1;
    blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', quality));
  }
  if (!blob) return file;
  if (blob.size >= file.size) return file; // keep original if smaller
  const baseName = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Pick the best supported low-bitrate audio mime type for MediaRecorder. */
export function pickAudioMime(): string {
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(c)) return c;
  }
  return 'audio/webm';
}
