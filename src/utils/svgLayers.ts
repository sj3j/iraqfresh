export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  primaryColor: string;
}

export interface SvgTextNodeInfo {
  id: string;
  layerId: string;
  text: string;
  fill: string;
}

export interface StarterTemplate {
  id: string;
  title: string;
  promptHint: string;
  svg: string;
}

export const STARTER_LAYERED_TEMPLATES: StarterTemplate[] = [
  {
    id: 'mango-frappe-promo',
    title: 'بوستر عرض الفرابية والعصائر',
    promptHint: 'ملصق ترويجي لعصائر المانجو والفرابية الطازجة بأسلوب داكن وعصري مع طبقات منفصلة',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <g id="layer-background" data-layer-name="الخلفية">
    <rect x="0" y="0" width="800" height="500" rx="28" fill="#15151A" />
    <circle cx="670" cy="110" r="190" fill="#A3E635" opacity="0.14" />
    <circle cx="120" cy="430" r="160" fill="#10B981" opacity="0.12" />
  </g>
  <g id="layer-frame" data-layer-name="الإطار الهندسي">
    <rect x="24" y="24" width="752" height="452" rx="20" fill="none" stroke="#A3E635" stroke-width="2" opacity="0.45" />
    <line x1="60" y1="360" x2="740" y2="360" stroke="#FFFFFF" stroke-width="1" opacity="0.14" />
  </g>
  <g id="layer-illustration" data-layer-name="كأس المشروب">
    <rect x="82" y="135" width="146" height="190" rx="26" fill="#23232C" stroke="#A3E635" stroke-width="3" />
    <rect x="96" y="195" width="118" height="116" rx="18" fill="#F59E0B" />
    <path d="M128 80 L152 195" stroke="#A3E635" stroke-width="10" stroke-linecap="round" />
    <circle cx="182" cy="160" r="24" fill="#10B981" opacity="0.9" />
  </g>
  <g id="layer-typography" data-layer-name="العناوين والنصوص">
    <text id="text-brand" x="735" y="112" text-anchor="end" fill="#A3E635" font-size="22" font-weight="700" font-family="Cairo, sans-serif">IRAQ FRESH · عراق فريش</text>
    <text id="text-headline" x="735" y="192" text-anchor="end" fill="#F4F3EF" font-size="44" font-weight="800" font-family="Cairo, sans-serif">فرابية مانجو وأوريو</text>
    <text id="text-subtitle" x="735" y="250" text-anchor="end" fill="#D4D4D8" font-size="20" font-weight="500" font-family="Cairo, sans-serif">انتعاش طازج محضّر لحظياً · وسط 60 ج.م | كبير 65 ج.م</text>
  </g>
  <g id="layer-footer" data-layer-name="معلومات التوصيل">
    <rect x="465" y="388" width="270" height="54" rx="14" fill="#A3E635" />
    <text id="text-cta" x="600" y="421" text-anchor="middle" fill="#121215" font-size="19" font-weight="800" font-family="Cairo, sans-serif">اطلب الآن · 01037492834</text>
    <text id="text-delivery" x="78" y="421" text-anchor="start" fill="#10B981" font-size="19" font-weight="700" font-family="Cairo, sans-serif">متوفر لدينا خدمة توصيل</text>
  </g>
</svg>`,
  },
  {
    id: 'table-qr-card',
    title: 'بطاقة منيو للطاولة',
    promptHint: 'بطاقة طاولة أنيقة لكافيه عصائر فريش بدعوة لمسح رمز المنيو الرقمي وطلب المشروبات',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">
  <g id="layer-bg" data-layer-name="خلفية البطاقة">
    <rect x="0" y="0" width="800" height="500" rx="28" fill="#14171A" />
    <rect x="0" y="0" width="800" height="12" fill="#10B981" />
  </g>
  <g id="layer-qr-placeholder" data-layer-name="إطار المسح السريع">
    <rect x="76" y="110" width="210" height="210" rx="24" fill="#F4F3EF" />
    <rect x="104" y="138" width="56" height="56" rx="8" fill="#121215" />
    <rect x="202" y="138" width="56" height="56" rx="8" fill="#121215" />
    <rect x="104" y="236" width="56" height="56" rx="8" fill="#121215" />
    <rect x="182" y="216" width="76" height="76" rx="12" fill="#10B981" />
  </g>
  <g id="layer-copy" data-layer-name="نصوص البطاقة">
    <text id="text-card-title" x="720" y="158" text-anchor="end" fill="#F4F3EF" font-size="48" font-weight="800" font-family="Cairo, sans-serif">عراق فريش</text>
    <text id="text-card-en" x="720" y="205" text-anchor="end" fill="#A3E635" font-size="22" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">IRAQ FRESH DIGITAL MENU</text>
    <text id="text-card-desc" x="720" y="270" text-anchor="end" fill="#CBD5E1" font-size="22" font-weight="500" font-family="Cairo, sans-serif">امسح الكود لتصفح 68 مشروب طازج وساخن</text>
    <text id="text-card-wa" x="720" y="340" text-anchor="end" fill="#10B981" font-size="22" font-weight="700" font-family="Cairo, sans-serif">واتساب التوصيل: 01037492834</text>
  </g>
</svg>`,
  },
];

/**
 * Pure helper to swap adjacent layer indices safely for reordering `<g>` elements.
 */
export function moveItemInList<T>(items: T[], index: number, direction: 'up' | 'down'): T[] {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

/**
 * Ensures an SVG string contains a valid root `<svg>` element before editing.
 */
export function extractSvgMarkup(raw: string): string | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  return match ? match[0] : null;
}
