import { MAX_IMAGE_URL_LENGTH } from './catalog';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
const TARGET_WIDTH = 640;
const TARGET_HEIGHT = 480; // 4:3 product card aspect ratio

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('تعذر قراءة ملف الصورة.'));
    };
    reader.onerror = () => reject(new Error('حدث خطأ أثناء قراءة الصورة.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('الملف المحدد ليس صورة صالحة.'));
    img.src = src;
  });
}

/**
 * Validates and center-crops/compresses an uploaded product photo to a crisp 4:3 card image
 * guaranteed to fit cleanly within Firestore payload limits.
 */
export async function compressProductImageFile(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('صيغة الصورة غير مدعومة. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('حجم الصورة كبير جداً (الحد الأقصى 8 ميجابايت).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH;
  canvas.height = TARGET_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('المتصفح لا يدعم معالجة الصور حالياً.');
  }

  // Cover-fit center crop to 4:3
  const srcRatio = img.width / img.height;
  const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
  let sx = 0;
  let sy = 0;
  let sWidth = img.width;
  let sHeight = img.height;

  if (srcRatio > targetRatio) {
    sWidth = img.height * targetRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    sHeight = img.width / targetRatio;
    sy = (img.height - sHeight) / 2;
  }

  ctx.fillStyle = '#1B1B20';
  ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, TARGET_WIDTH, TARGET_HEIGHT);

  // Try WebP first, then JPEG fallback, stepping down quality if needed
  const qualities = [0.82, 0.72, 0.6, 0.48];
  for (const mime of ['image/webp', 'image/jpeg'] as const) {
    for (const q of qualities) {
      const encoded = canvas.toDataURL(mime, q);
      if (encoded.startsWith(`data:${mime};base64,`) && encoded.length <= MAX_IMAGE_URL_LENGTH - 10000) {
        return encoded;
      }
    }
  }

  throw new Error('تعذر ضغط الصورة بالحجم المناسب. يرجى اختيار صورة أصغر.');
}
