import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { IRAQ_FRESH_MENU } from '../data/menu';
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppUrl,
  getCartTotals,
  getVariantLabel,
  normalizeEgyptianPhone,
  validateCheckoutForm,
  type CartItem,
  type CheckoutErrors,
  type CheckoutFormValues,
  type FulfillmentType,
} from '../utils/cart';

type ModalStep = 'cart' | 'checkout' | 'confirmed';

interface CartModalProps {
  isOpen: boolean;
  cart: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onClearCart: () => void;
}

const INITIAL_FORM: CheckoutFormValues = {
  customerName: '',
  phone: '',
  fulfillment: 'pickup',
  address: '',
};

export function CartModal({
  isOpen,
  cart,
  onClose,
  onUpdateQuantity,
  onClearCart,
}: CartModalProps) {
  const [step, setStep] = useState<ModalStep>('cart');
  const [form, setForm] = useState<CheckoutFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [confirmedSnapshot, setConfirmedSnapshot] = useState<{
    items: CartItem[];
    form: CheckoutFormValues;
    normalizedPhone: string;
    totalPrice: number;
    whatsAppUrl: string;
    whatsAppMessage: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const { totalItems, totalPrice } = getCartTotals(cart);

  // Reset step to cart when modal re-opens
  useEffect(() => {
    if (isOpen && step === 'confirmed' && !confirmedSnapshot) {
      setStep('cart');
    }
  }, [isOpen, step, confirmedSnapshot]);

  // Close modal on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, step]);

  // If cart empties while viewing cart or checkout, close automatically
  useEffect(() => {
    if (isOpen && cart.length === 0 && step !== 'confirmed') {
      setStep('cart');
      onClose();
    }
  }, [cart.length, isOpen, onClose, step]);

  const handleCloseModal = () => {
    if (step === 'confirmed') {
      onClearCart();
      setConfirmedSnapshot(null);
      setForm(INITIAL_FORM);
      setErrors({});
      setStep('cart');
    }
    onClose();
  };

  const handlePhoneChange = (raw: string) => {
    // Convert Arabic-Indic digits immediately while allowing typing
    const normalized = normalizeEgyptianPhone(raw).slice(0, 11);
    setForm((prev) => ({ ...prev, phone: normalized }));
    if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: undefined }));
    }
  };

  const handleFulfillmentChange = (mode: FulfillmentType) => {
    setForm((prev) => ({ ...prev, fulfillment: mode }));
    if (mode === 'pickup' && errors.address) {
      setErrors((prev) => ({ ...prev, address: undefined }));
    }
  };

  const handleSubmitCheckout = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const whatsAppUrl = buildWhatsAppUrl(cart, form, validation.normalizedPhone);
    const whatsAppMessage = buildWhatsAppOrderMessage(
      cart,
      form,
      validation.normalizedPhone
    );

    setErrors({});
    setConfirmedSnapshot({
      items: [...cart],
      form: { ...form },
      normalizedPhone: validation.normalizedPhone,
      totalPrice,
      whatsAppUrl,
      whatsAppMessage,
    });
    setStep('confirmed');
  };

  const handleCopyMessage = async () => {
    if (!confirmedSnapshot) return;
    try {
      await navigator.clipboard.writeText(confirmedSnapshot.whatsAppMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleStartNewOrder = () => {
    onClearCart();
    setConfirmedSnapshot(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setStep('cart');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-modal-title"
        >
          {/* Dimmed blurred backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleCloseModal}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Centered Floating Modal Card */}
          <motion.div
            data-testid="cart-modal"
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/[0.12] bg-[#1B1B20] shadow-[0_24px_64px_rgba(0,0,0,0.65)]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                {step === 'checkout' && (
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    aria-label="رجوع للسلة"
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-white/[0.08] bg-[#121215] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition-colors hover:border-white/[0.18] hover:text-white cursor-pointer"
                  >
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>رجوع للسلة</span>
                  </button>
                )}

                {step === 'cart' && (
                  <ShoppingBag className="h-5 w-5 text-[#A3E635]" aria-hidden="true" />
                )}
                {step === 'confirmed' && (
                  <CheckCircle2 className="h-5 w-5 text-[#10B981]" aria-hidden="true" />
                )}

                <h2
                  id="cart-modal-title"
                  className="text-lg font-extrabold text-[#F4F3EF]"
                >
                  {step === 'cart' && 'سلتك'}
                  {step === 'checkout' && 'تثبيت الطلب'}
                  {step === 'confirmed' && 'تم تجهيز طلبك'}
                </h2>

                {step === 'cart' && (
                  <span className="tabular-nums text-xs font-semibold text-zinc-400">
                    ({totalItems} {totalItems === 1 ? 'عنصر' : 'عناصر'})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="إغلاق النافذة"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="dark-scroll flex-1 overflow-y-auto px-5 py-4">
              {step === 'cart' && (
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                    {cart.map((line) => {
                      const variantLabel = getVariantLabel(line);
                      const lineSubtotal = line.unitPrice * line.quantity;

                      return (
                        <motion.div
                          key={line.key}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -24, height: 0, marginBottom: 0 }}
                          transition={{ duration: 0.2 }}
                          data-testid={`cart-line-${line.key}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-[#121215] p-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[#F4F3EF]">
                              {line.name_ar}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                              {variantLabel && (
                                <span className="font-medium text-[#A3E635]">
                                  {variantLabel}
                                </span>
                              )}
                              {variantLabel && (
                                <span aria-hidden="true" className="text-zinc-600">
                                  ·
                                </span>
                              )}
                              <span className="tabular-nums font-semibold text-zinc-200">
                                {lineSubtotal} {IRAQ_FRESH_MENU.currency.ar_label}
                              </span>
                            </div>
                          </div>

                          {/* Stepper controls */}
                          <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#1B1B20] p-1">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(line.key, -1)}
                              aria-label={
                                line.quantity === 1
                                  ? `حذف ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`
                                  : `إنقاص كمية ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`
                              }
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-300 transition-colors hover:bg-white/[0.08] hover:text-white cursor-pointer"
                            >
                              {line.quantity === 1 ? (
                                <Trash2 className="h-4 w-4 text-rose-400" aria-hidden="true" />
                              ) : (
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              )}
                            </button>

                            <span
                              data-testid={`cart-qty-${line.key}`}
                              className="tabular-nums min-w-[24px] text-center text-sm font-extrabold text-[#F4F3EF]"
                            >
                              {line.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(line.key, 1)}
                              aria-label={`زيادة كمية ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#A3E635] transition-colors hover:bg-[#A3E635]/15 cursor-pointer"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}

              {step === 'checkout' && (
                <form
                  id="iraq-fresh-checkout-form"
                  onSubmit={handleSubmitCheckout}
                  noValidate
                  className="space-y-4"
                >
                  {/* Name */}
                  <div>
                    <label
                      htmlFor="checkout-name"
                      className="mb-1.5 block text-xs font-bold text-zinc-300"
                    >
                      الاسم <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="checkout-name"
                      type="text"
                      required
                      minLength={2}
                      value={form.customerName}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, customerName: e.target.value }));
                        if (errors.customerName) {
                          setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }
                      }}
                      placeholder="اكتب اسمك بالكامل"
                      className={`h-11 w-full rounded-xl border bg-[#121215] px-3.5 text-sm text-[#F4F3EF] placeholder:text-zinc-500 focus:outline-none ${
                        errors.customerName
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-white/[0.1] focus:border-[#A3E635]/70'
                      }`}
                    />
                    {errors.customerName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                        {errors.customerName}
                      </p>
                    )}
                  </div>

                  {/* Egyptian Phone */}
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="mb-1.5 block text-xs font-bold text-zinc-300"
                    >
                      رقم الهاتف المصري <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      inputMode="numeric"
                      dir="ltr"
                      required
                      value={form.phone}
                      onChange={(e) => handlePhoneChange(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className={`font-latin tabular-nums h-11 w-full rounded-xl border bg-[#121215] px-3.5 text-left text-sm text-[#F4F3EF] placeholder:text-zinc-500 focus:outline-none ${
                        errors.phone
                          ? 'border-rose-500/80 focus:border-rose-400'
                          : 'border-white/[0.1] focus:border-[#A3E635]/70'
                      }`}
                    />
                    {errors.phone ? (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                        {errors.phone}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-zinc-500">
                        يدعم الأرقام العربية والإنجليزية تلقائياً (مثال: 01037492834)
                      </p>
                    )}
                  </div>

                  {/* Fulfillment segmented control */}
                  <div>
                    <span className="mb-1.5 block text-xs font-bold text-zinc-300">
                      طريقة الاستلام
                    </span>
                    <div
                      role="group"
                      aria-label="طريقة الاستلام"
                      className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#121215] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => handleFulfillmentChange('pickup')}
                        aria-pressed={form.fulfillment === 'pickup'}
                        className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          form.fulfillment === 'pickup'
                            ? 'bg-[#A3E635] text-[#121215]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        <Store className="h-4 w-4" aria-hidden="true" />
                        <span>استلام من المتجر</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleFulfillmentChange('delivery')}
                        aria-pressed={form.fulfillment === 'delivery'}
                        className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          form.fulfillment === 'delivery'
                            ? 'bg-[#A3E635] text-[#121215]'
                            : 'text-zinc-400 hover:text-zinc-100'
                        }`}
                      >
                        <Truck className="h-4 w-4" aria-hidden="true" />
                        <span>توصيل</span>
                      </button>
                    </div>
                  </div>

                  {/* Conditional Delivery Address */}
                  <AnimatePresence initial={false}>
                    {form.fulfillment === 'delivery' && (
                      <motion.div
                        key="delivery-address-field"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-0.5">
                          <label
                            htmlFor="checkout-address"
                            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-zinc-300"
                          >
                            <MapPin className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                            <span>
                              عنوان التوصيل بالتفصيل <span className="text-rose-400">*</span>
                            </span>
                          </label>
                          <textarea
                            id="checkout-address"
                            rows={3}
                            required
                            minLength={8}
                            value={form.address}
                            onChange={(e) => {
                              setForm((prev) => ({ ...prev, address: e.target.value }));
                              if (errors.address) {
                                setErrors((prev) => ({ ...prev, address: undefined }));
                              }
                            }}
                            placeholder="المنطقة، اسم الشارع، رقم العمارة والدور وأقرب علامة مميزة..."
                            className={`w-full resize-none rounded-xl border bg-[#121215] p-3 text-sm text-[#F4F3EF] placeholder:text-zinc-500 focus:outline-none ${
                              errors.address
                                ? 'border-rose-500/80 focus:border-rose-400'
                                : 'border-white/[0.1] focus:border-[#A3E635]/70'
                            }`}
                          />
                          {errors.address && (
                            <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                              {errors.address}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Mini Order Recap */}
                  <div className="rounded-2xl border border-white/[0.06] bg-[#121215] p-3.5">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>عدد المشروبات</span>
                      <span className="tabular-nums font-bold text-zinc-200">
                        {totalItems}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-sm font-extrabold text-[#F4F3EF]">
                      <span>الإجمالي المستحق</span>
                      <span className="tabular-nums text-[#A3E635]">
                        {totalPrice} {IRAQ_FRESH_MENU.currency.ar_label}
                      </span>
                    </div>
                  </div>
                </form>
              )}

              {step === 'confirmed' && confirmedSnapshot && (
                <div data-testid="order-confirmation" className="space-y-4">
                  <div className="rounded-2xl border border-[#10B981]/30 bg-[#10B981]/10 p-4 text-center">
                    <p className="text-sm font-bold text-[#D1FAE5]">
                      طلبك جاهز للإرسال عبر واتساب عراق فريش
                    </p>
                    <p className="mt-1 text-xs text-zinc-300">
                      اضغط على زر واتساب أدناه لإرسال تفاصيل طلبك مباشرة لتأكيده فوراً.
                    </p>
                  </div>

                  {/* Customer Info Summary */}
                  <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-[#121215] p-4 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-400">الاسم</span>
                      <span className="font-bold text-[#F4F3EF]">
                        {confirmedSnapshot.form.customerName}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-400">رقم الهاتف</span>
                      <span dir="ltr" className="font-latin tabular-nums font-bold text-[#F4F3EF]">
                        {confirmedSnapshot.normalizedPhone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-zinc-400">الاستلام</span>
                      <span className="font-bold text-[#A3E635]">
                        {confirmedSnapshot.form.fulfillment === 'delivery'
                          ? 'توصيل للمنزل'
                          : 'استلام من المتجر'}
                      </span>
                    </div>
                    {confirmedSnapshot.form.fulfillment === 'delivery' && (
                      <div className="flex justify-between gap-2 border-t border-white/[0.06] pt-2">
                        <span className="shrink-0 text-zinc-400">العنوان</span>
                        <span className="text-left font-medium text-zinc-200">
                          {confirmedSnapshot.form.address}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Itemized Summary */}
                  <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-[#121215] p-4">
                    <p className="text-xs font-bold text-zinc-400">ملخص الأصناف</p>
                    <ul className="space-y-1.5 text-xs">
                      {confirmedSnapshot.items.map((item) => {
                        const variant = getVariantLabel(item);
                        return (
                          <li
                            key={item.key}
                            className="flex items-center justify-between gap-2 text-zinc-200"
                          >
                            <span>
                              {item.name_ar}
                              {variant ? ` (${variant})` : ''} × {item.quantity}
                            </span>
                            <span className="tabular-nums font-bold text-[#F4F3EF]">
                              {item.unitPrice * item.quantity}{' '}
                              {IRAQ_FRESH_MENU.currency.ar_label}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5 text-sm font-extrabold">
                      <span className="text-zinc-300">الإجمالي</span>
                      <span className="tabular-nums text-[#A3E635]">
                        {confirmedSnapshot.totalPrice} {IRAQ_FRESH_MENU.currency.ar_label}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="border-t border-white/[0.08] bg-[#17171B] px-5 py-4">
              {step === 'cart' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-400">الإجمالي</span>
                    <span
                      data-testid="cart-total-price"
                      className="tabular-nums text-xl font-extrabold text-[#F4F3EF]"
                    >
                      {totalPrice}{' '}
                      <span className="text-xs font-semibold text-[#A3E635]">
                        {IRAQ_FRESH_MENU.currency.ar_label}
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="flex h-12 w-full items-center justify-center rounded-xl bg-[#A3E635] px-4 text-sm font-extrabold text-[#121215] transition-colors hover:bg-[#BEF264] cursor-pointer"
                  >
                    تثبيت الطلب
                  </button>
                </div>
              )}

              {step === 'checkout' && (
                <button
                  type="submit"
                  form="iraq-fresh-checkout-form"
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-[#A3E635] px-4 text-sm font-extrabold text-[#121215] transition-colors hover:bg-[#BEF264] cursor-pointer"
                >
                  تأكيد الطلب وإرساله عبر واتساب
                </button>
              )}

              {step === 'confirmed' && confirmedSnapshot && (
                <div className="space-y-2.5">
                  <a
                    href={confirmedSnapshot.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="whatsapp-order-link"
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10B981] px-4 text-sm font-extrabold text-[#062017] transition-colors hover:bg-[#34D399]"
                  >
                    <span>إرسال الطلب الآن عبر واتساب</span>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleCopyMessage}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3 text-xs font-bold text-zinc-200 transition-colors hover:border-white/[0.2] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                          <span>تم نسخ الطلب</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>نسخ نص الطلب</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleStartNewOrder}
                      className="flex h-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3 text-xs font-bold text-zinc-300 transition-colors hover:border-white/[0.2] hover:text-white cursor-pointer"
                    >
                      بدء طلب جديد
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
