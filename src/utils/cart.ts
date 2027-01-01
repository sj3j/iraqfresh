import {
  IRAQ_FRESH_MENU,
  isMultiSizePrice,
  SHOP_WHATSAPP_NUMBER,
  type MenuCategory,
  type MenuItem,
  type SizeKey,
} from '../data/menu';

export interface CartItem {
  key: string;
  itemId: number;
  name_ar: string;
  category_ar: string;
  selectedSize?: SizeKey;
  selectedOption?: string;
  unitPrice: number;
  quantity: number;
}

export type FulfillmentType = 'pickup' | 'delivery';

export interface CheckoutFormValues {
  customerName: string;
  phone: string;
  fulfillment: FulfillmentType;
  address: string;
}

export interface CheckoutErrors {
  customerName?: string;
  phone?: string;
  address?: string;
}

/**
 * Generates a unique composite cart key so different sizes or flavors
 * of the same menu item are tracked as distinct cart lines.
 */
export function buildCartKey(
  itemId: number,
  selectedSize?: SizeKey,
  selectedOption?: string
): string {
  return `${itemId}_${selectedSize || 'default'}_${selectedOption || 'none'}`;
}

export function getItemPrice(item: MenuItem, selectedSize?: SizeKey): number {
  if (isMultiSizePrice(item.prices)) {
    return selectedSize === 'large' ? item.prices.large : item.prices.medium;
  }
  return item.prices.default;
}

export function getVariantLabel(item: Pick<CartItem, 'selectedSize' | 'selectedOption'>): string | null {
  const parts: string[] = [];
  if (item.selectedSize) {
    parts.push(IRAQ_FRESH_MENU.size_labels[item.selectedSize]);
  }
  if (item.selectedOption) {
    parts.push(item.selectedOption);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

export function addToCartState(
  cart: CartItem[],
  item: MenuItem,
  categoryName: string,
  selectedSize?: SizeKey,
  selectedOption?: string
): CartItem[] {
  const resolvedSize: SizeKey | undefined = isMultiSizePrice(item.prices)
    ? selectedSize ?? 'medium'
    : undefined;
  const resolvedOption: string | undefined =
    item.options_ar && item.options_ar.length > 0
      ? selectedOption ?? item.options_ar[0]
      : undefined;

  const key = buildCartKey(item.id, resolvedSize, resolvedOption);
  const unitPrice = getItemPrice(item, resolvedSize);

  const existing = cart.find((line) => line.key === key);
  if (existing) {
    return cart.map((line) =>
      line.key === key ? { ...line, quantity: line.quantity + 1 } : line
    );
  }

  return [
    ...cart,
    {
      key,
      itemId: item.id,
      name_ar: item.name_ar,
      category_ar: categoryName,
      selectedSize: resolvedSize,
      selectedOption: resolvedOption,
      unitPrice,
      quantity: 1,
    },
  ];
}

export function updateCartQuantity(cart: CartItem[], key: string, delta: number): CartItem[] {
  return cart
    .map((line) =>
      line.key === key ? { ...line, quantity: line.quantity + delta } : line
    )
    .filter((line) => line.quantity > 0);
}

export function getCartTotals(cart: CartItem[]): { totalItems: number; totalPrice: number } {
  return cart.reduce(
    (acc, item) => ({
      totalItems: acc.totalItems + item.quantity,
      totalPrice: acc.totalPrice + item.unitPrice * item.quantity,
    }),
    { totalItems: 0, totalPrice: 0 }
  );
}

/**
 * Converts Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) digits to Western ASCII digits,
 * and strips spaces, hyphens, or formatting characters.
 */
export function normalizeEgyptianPhone(input: string): string {
  const converted = input
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0));
  return converted.replace(/[^\d]/g, '');
}

const EGYPTIAN_PHONE_REGEX = /^01[0125][0-9]{8}$/;

export function isValidEgyptianPhone(input: string): boolean {
  const normalized = normalizeEgyptianPhone(input);
  return EGYPTIAN_PHONE_REGEX.test(normalized);
}

export function validateCheckoutForm(values: CheckoutFormValues): {
  valid: boolean;
  errors: CheckoutErrors;
  normalizedPhone: string;
} {
  const errors: CheckoutErrors = {};
  const trimmedName = values.customerName.trim();
  const normalizedPhone = normalizeEgyptianPhone(values.phone);
  const trimmedAddress = values.address.trim();

  if (trimmedName.length < 2) {
    errors.customerName = 'يرجى إدخال الاسم الكامل (حرفان على الأقل).';
  }

  if (!normalizedPhone) {
    errors.phone = 'يرجى إدخال رقم الهاتف المصري.';
  } else if (!EGYPTIAN_PHONE_REGEX.test(normalizedPhone)) {
    errors.phone = 'رقم الهاتف غير صحيح؛ يجب أن يبدأ بـ 010 أو 011 أو 012 أو 015 ومكوّن من 11 رقماً.';
  }

  if (values.fulfillment === 'delivery' && trimmedAddress.length < 8) {
    errors.address = 'يرجى كتابة عنوان التوصيل بالتفصيل (8 أحرف على الأقل).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedPhone,
  };
}

// Normalize for matching only. Keep the catalog's spelling in the cart and order.
const searchAliases = new Map([
  ['منجا', 'مانجو'], ['مانجا', 'مانجو'], ['منجو', 'مانجو'], ['mango', 'مانجو'],
  ['فروله', 'فراوله'], ['strawberry', 'فراوله'],
  ['عصير', 'عصائر'], ['juice', 'عصائر'], ['yogurt', 'زبادي'],
  ['frappe', 'فرابيه'], ['mojito', 'موهيتو'], ['oreo', 'اوريو'],
  ['banana', 'موز'], ['peach', 'خوخ'], ['kiwi', 'كيوي'],
]);

export function normalizeArabicSearch(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u0640\u064B-\u065F]/g, '')
    .split(/\s+/)
    .map((word) => searchAliases.get(word) ?? word)
    .join(' ');
}

export function filterMenuCategories<T extends MenuCategory>(
  categories: T[],
  selectedCategoryId: number | 'all',
  query: string
): T[] {
  const terms = normalizeArabicSearch(query).split(' ').filter(Boolean);
  return categories
    .filter((cat) => selectedCategoryId === 'all' || cat.id === selectedCategoryId)
    .map((cat) => {
      if (!terms.length) return cat;
      const category = normalizeArabicSearch([cat.name_ar, cat.name_en].join(' '));
      const items = cat.items.filter((item) => {
        const drink = normalizeArabicSearch([item.name_ar, ...(item.options_ar ?? [])].join(' '));
        return terms.every((term) => category.includes(term) || drink.includes(term));
      });
      return { ...cat, items };
    })
    .filter((cat) => cat.items.length > 0);
}

export function buildWhatsAppOrderMessage(
  cart: CartItem[],
  form: CheckoutFormValues,
  normalizedPhone: string
): string {
  const { totalPrice } = getCartTotals(cart);
  const fulfillmentLabel =
    form.fulfillment === 'delivery' ? 'توصيل للمنزل' : 'استلام من المتجر';

  const lines: string[] = [
    `مرحباً *${IRAQ_FRESH_MENU.brand.name_ar}* (${IRAQ_FRESH_MENU.brand.name_en}) 🥤`,
    'طلب جديد من المنيو الرقمي:',
    '━━━━━━━━━━━━━━━',
    `👤 الاسم: ${form.customerName.trim()}`,
    `📞 الهاتف: ${normalizedPhone}`,
    `🛵 طريقة الاستلام: ${fulfillmentLabel}`,
  ];

  if (form.fulfillment === 'delivery' && form.address.trim()) {
    lines.push(`📍 العنوان: ${form.address.trim()}`);
  }

  lines.push('━━━━━━━━━━━━━━━');
  lines.push('🧾 *تفاصيل الطلب:*');

  cart.forEach((item, idx) => {
    const variant = getVariantLabel(item);
    const variantSuffix = variant ? ` (${variant})` : '';
    const lineTotal = item.unitPrice * item.quantity;
    lines.push(`${idx + 1}. ${item.name_ar}${variantSuffix} × ${item.quantity} = ${lineTotal} ج.م`);
  });

  lines.push('━━━━━━━━━━━━━━━');
  lines.push(`💰 *الإجمالي: ${totalPrice} ج.م*`);

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  cart: CartItem[],
  form: CheckoutFormValues,
  normalizedPhone: string
): string {
  const message = buildWhatsAppOrderMessage(cart, form, normalizedPhone);
  return `https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
