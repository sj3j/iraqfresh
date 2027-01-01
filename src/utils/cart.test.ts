import test from 'node:test';
import assert from 'node:assert/strict';
import { IRAQ_FRESH_MENU, SHOP_WHATSAPP_NUMBER } from '../data/menu';
import {
  addToCartState,
  buildCartKey,
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  filterMenuCategories,
  getCartTotals,
  isValidEgyptianPhone,
  normalizeEgyptianPhone,
  updateCartQuantity,
  validateCheckoutForm,
} from './cart';

test('menu dataset contains exact 10 categories and 68 items', () => {
  assert.equal(IRAQ_FRESH_MENU.categories.length, 10);
  const allItems = IRAQ_FRESH_MENU.categories.flatMap((c) => c.items);
  assert.equal(allItems.length, 68);
  assert.equal(SHOP_WHATSAPP_NUMBER, '201037492834');
});

test('composite cart keys separate multi-size and flavor variants independently', () => {
  const frappeCategory = IRAQ_FRESH_MENU.categories.find((c) => c.id === 3)!;
  const oreoFrappe = frappeCategory.items.find((i) => i.id === 21)!;
  const hotCategory = IRAQ_FRESH_MENU.categories.find((c) => c.id === 8)!;
  const herbs = hotCategory.items.find((i) => i.id === 44)!;

  let cart = addToCartState([], oreoFrappe, frappeCategory.name_ar, 'medium');
  cart = addToCartState(cart, oreoFrappe, frappeCategory.name_ar, 'large');
  cart = addToCartState(cart, herbs, hotCategory.name_ar, undefined, 'نعناع');
  cart = addToCartState(cart, herbs, hotCategory.name_ar, undefined, 'زنجبيل');
  cart = addToCartState(cart, oreoFrappe, frappeCategory.name_ar, 'medium');

  assert.equal(cart.length, 4);
  assert.equal(cart[0].key, buildCartKey(21, 'medium', undefined));
  assert.equal(cart[0].quantity, 2);
  assert.equal(cart[0].unitPrice, 65);
  assert.equal(cart[1].key, buildCartKey(21, 'large', undefined));
  assert.equal(cart[1].quantity, 1);
  assert.equal(cart[1].unitPrice, 70);
  assert.equal(cart[2].key, buildCartKey(44, undefined, 'نعناع'));
  assert.equal(cart[3].key, buildCartKey(44, undefined, 'زنجبيل'));

  const totals = getCartTotals(cart);
  assert.equal(totals.totalItems, 5);
  assert.equal(totals.totalPrice, 65 * 2 + 70 + 20 + 20);
});

test('decrementing quantity from 1 removes item cleanly', () => {
  const cat = IRAQ_FRESH_MENU.categories[0];
  let cart = addToCartState([], cat.items[0], cat.name_ar);
  assert.equal(cart.length, 1);
  cart = updateCartQuantity(cart, cart[0].key, -1);
  assert.equal(cart.length, 0);
});

test('normalizes Arabic-Indic digits and validates Egyptian phone numbers', () => {
  assert.equal(normalizeEgyptianPhone('٠١٠٣٧٤٩٢٨٣٤'), '01037492834');
  assert.equal(normalizeEgyptianPhone('٠١٥-١٢٣٤-٥٦٧٨'), '01512345678');
  assert.equal(isValidEgyptianPhone('٠١٠٣٧٤٩٢٨٣٤'), true);
  assert.equal(isValidEgyptianPhone('01112345678'), true);
  assert.equal(isValidEgyptianPhone('01298765432'), true);
  assert.equal(isValidEgyptianPhone('01555555555'), true);
  assert.equal(isValidEgyptianPhone('01912345678'), false);
  assert.equal(isValidEgyptianPhone('01012345'), false);
});

test('checkout validation enforces conditional delivery address', () => {
  const pickupValid = validateCheckoutForm({
    customerName: 'أحمد علي',
    phone: '٠١٠٣٧٤٩٢٨٣٤',
    fulfillment: 'pickup',
    address: '',
  });
  assert.equal(pickupValid.valid, true);
  assert.equal(pickupValid.normalizedPhone, '01037492834');

  const deliveryMissingAddr = validateCheckoutForm({
    customerName: 'أحمد علي',
    phone: '01037492834',
    fulfillment: 'delivery',
    address: 'قصير',
  });
  assert.equal(deliveryMissingAddr.valid, false);
  assert.ok(deliveryMissingAddr.errors.address);

  const deliveryValid = validateCheckoutForm({
    customerName: 'أحمد علي',
    phone: '01037492834',
    fulfillment: 'delivery',
    address: 'شارع التحرير، الدقي، الجيزة',
  });
  assert.equal(deliveryValid.valid, true);
});

test('WhatsApp order message and URL include variants, quantities, and total', () => {
  const frappeCat = IRAQ_FRESH_MENU.categories[2];
  const oreoFrappe = frappeCat.items.find((i) => i.id === 21)!;
  const cart = addToCartState([], oreoFrappe, frappeCat.name_ar, 'large');
  const form = {
    customerName: 'سارة محمود',
    phone: '٠١١٢٢٣٣٤٤٥٥',
    fulfillment: 'delivery' as const,
    address: 'شارع جامعة الدول العربية، المهندسين',
  };
  const msg = buildWhatsAppOrderMessage(cart, form, '01122334455');
  assert.ok(msg.includes('سارة محمود'));
  assert.ok(msg.includes('01122334455'));
  assert.ok(msg.includes('فرابية اوريو (الحجم الكبير) × 1 = 70 ج.م'));
  assert.ok(msg.includes('الإجمالي: 70 ج.م'));

  const url = buildWhatsAppUrl(cart, form, '01122334455');
  assert.ok(url.startsWith(`https://wa.me/${SHOP_WHATSAPP_NUMBER}?text=`));
});

test('Arabic search normalizes alef/teh marbuta and matches flavor options', () => {
  const mangoRes = filterMenuCategories(IRAQ_FRESH_MENU.categories, 'all', 'مانجو');
  assert.ok(mangoRes.length >= 4);

  const mintRes = filterMenuCategories(IRAQ_FRESH_MENU.categories, 'all', 'نعناع');
  assert.equal(mintRes.length, 1);
  assert.equal(mintRes[0].items[0].id, 44);
});

test('search unifies Arabic spellings and English aliases without duplicating drinks', () => {
  const ids = (query: string, category: number | 'all' = 'all') =>
    filterMenuCategories(IRAQ_FRESH_MENU.categories, category, query)
      .flatMap((cat) => cat.items.map((item) => item.id));

  for (const query of ['منجا', 'مانجو', 'مَانْجُو', 'Mango', 'مانجا']) {
    assert.deepEqual(ids(query), [2, 8, 16, 28, 31, 32, 34, 61, 68]);
  }
  for (const query of ['فراولة', 'فروله', 'strawberry']) {
    assert.deepEqual(ids(query), [3, 7, 13, 17, 25, 33, 41, 59]);
  }
  assert.deepEqual(ids('مانجو', 4), [28]);
  assert.deepEqual(ids('عصير مانجو'), [8]);
  assert.deepEqual(ids('  mango   oreo  '), [32, 68]);
  assert.deepEqual(ids('mintXYZ'), []);
  assert.equal(ids('   ').length, 68);
});
