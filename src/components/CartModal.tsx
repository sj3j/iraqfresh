import { useEffect, useRef, useState, type FormEvent } from 'react';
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

  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (isOpen) node?.showModal();
    return () => node?.close();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    content.current?.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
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
    }
    setStep('cart');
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

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cart-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        handleCloseModal();
      }}
      onClick={(e) => { if (e.target === e.currentTarget) handleCloseModal(); }}
      className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-3xl bg-white shadow-2xl"
    >
      {isOpen && (
        <motion.div
          data-testid="cart-modal"
          initial={{ opacity: 0, scale: 0.94, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className="flex max-h-[min(85dvh,calc(100dvh-32px-env(safe-area-inset-top)))] w-full flex-col overflow-hidden bg-white"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-1 border-b border-line px-3 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              {step === 'checkout' && (
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  aria-label="رجوع للسلة"
                  className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-fresh hover:text-fresh cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>رجوع للسلة</span>
                </button>
              )}

              {step === 'cart' && (
                <ShoppingBag className="h-5 w-5 text-fresh" aria-hidden="true" />
              )}
              {step === 'confirmed' && (
                <CheckCircle2 className="h-5 w-5 text-fresh" aria-hidden="true" />
              )}

              <h2
                ref={heading}
                tabIndex={-1}
                id="cart-modal-title"
                className="text-lg font-extrabold text-ink"
              >
                {step === 'cart' && 'سلتك'}
                {step === 'checkout' && 'تثبيت الطلب'}
                {step === 'confirmed' && 'تم تجهيز طلبك'}
              </h2>

              {step === 'cart' && (
                <span className="tabular-nums text-xs font-semibold text-muted">
                  ({totalItems} {totalItems === 1 ? 'عنصر' : 'عناصر'})
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="إغلاق النافذة"
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-ice hover:text-fresh cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div ref={content} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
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
                        className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-cream p-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="wrap-anywhere text-base font-bold text-ink">
                            {line.name_ar}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                            {variantLabel && (
                              <span className="font-medium text-fresh">
                                {variantLabel}
                              </span>
                            )}
                            {variantLabel && (
                              <span aria-hidden="true" className="text-muted">
                                ·
                              </span>
                            )}
                            <span className="tabular-nums font-semibold text-ink">
                              {lineSubtotal} {IRAQ_FRESH_MENU.currency.ar_label}
                            </span>
                          </div>
                        </div>

                        {/* Stepper controls */}
                        <div className="flex items-center rounded-xl bg-ice">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(line.key, -1)}
                            aria-label={
                              line.quantity === 1
                                ? `حذف ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`
                                : `إنقاص كمية ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`
                            }
                            className="flex size-11 items-center justify-center rounded-lg text-ink transition-colors hover:bg-ice hover:text-fresh cursor-pointer"
                          >
                            {line.quantity === 1 ? (
                              <Trash2 className="h-4 w-4 text-berry" aria-hidden="true" />
                            ) : (
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>

                          <span
                            data-testid={`cart-qty-${line.key}`}
                            className="tabular-nums min-w-[24px] text-center text-sm font-extrabold text-ink"
                          >
                            {line.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(line.key, 1)}
                            aria-label={`زيادة كمية ${line.name_ar}${variantLabel ? ` ${variantLabel}` : ''}`}
                            className="flex size-11 items-center justify-center rounded-lg text-fresh transition-colors hover:bg-ice cursor-pointer"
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
                    className="mb-1.5 block text-sm font-bold text-ink"
                  >
                    الاسم <span className="text-berry">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    autoComplete="name"
                    aria-invalid={!!errors.customerName}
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
                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-base text-ink placeholder:text-muted focus:outline-none ${
                      errors.customerName
                        ? 'border-berry focus:border-berry'
                        : 'border-edge focus:border-fresh'
                    }`}
                  />
                  {errors.customerName && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-berry">
                      {errors.customerName}
                    </p>
                  )}
                </div>

                {/* Egyptian Phone */}
                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="mb-1.5 block text-sm font-bold text-ink"
                  >
                    رقم الهاتف المصري <span className="text-berry">*</span>
                  </label>
                  <input
                    id="checkout-phone"
                    autoComplete="tel-national"
                    aria-invalid={!!errors.phone}
                    type="tel"
                    inputMode="numeric"
                    dir="ltr"
                    required
                    value={form.phone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={`font-latin tabular-nums h-11 w-full rounded-xl border bg-white px-3.5 text-left text-base text-ink placeholder:text-muted focus:outline-none ${
                      errors.phone
                        ? 'border-berry focus:border-berry'
                        : 'border-edge focus:border-fresh'
                    }`}
                  />
                  {errors.phone ? (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-berry">
                      {errors.phone}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted">
                      يدعم الأرقام العربية والإنجليزية تلقائياً (مثال: 01037492834)
                    </p>
                  )}
                </div>

                {/* Fulfillment segmented control */}
                <div>
                  <span className="mb-1.5 block text-sm font-bold text-ink">
                    طريقة الاستلام
                  </span>
                  <div
                    role="group"
                    aria-label="طريقة الاستلام"
                    className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-cream p-1"
                  >
                    <button
                      type="button"
                      onClick={() => handleFulfillmentChange('pickup')}
                      aria-pressed={form.fulfillment === 'pickup'}
                      className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-1 py-2 text-sm font-bold transition-colors cursor-pointer ${
                        form.fulfillment === 'pickup'
                          ? 'bg-fresh text-white'
                          : 'text-muted hover:text-fresh'
                      }`}
                    >
                      <Store className="h-4 w-4" aria-hidden="true" />
                      <span>استلام من المتجر</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleFulfillmentChange('delivery')}
                      aria-pressed={form.fulfillment === 'delivery'}
                      className={`flex min-h-11 items-center justify-center gap-1 rounded-lg px-1 py-2 text-sm font-bold transition-colors cursor-pointer ${
                        form.fulfillment === 'delivery'
                          ? 'bg-fresh text-white'
                          : 'text-muted hover:text-fresh'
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
                      className="overflow-hidden px-1 pb-1"
                    >
                      <div className="pt-0.5">
                        <label
                          htmlFor="checkout-address"
                          className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-ink"
                        >
                          <MapPin className="h-3.5 w-3.5 text-fresh" aria-hidden="true" />
                          <span>
                            عنوان التوصيل بالتفصيل <span className="text-berry">*</span>
                          </span>
                        </label>
                        <textarea
                          id="checkout-address"
                          autoComplete="street-address"
                          aria-invalid={!!errors.address}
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
                          className={`w-full resize-none rounded-xl border bg-white p-3 text-base text-ink placeholder:text-muted focus:outline-none ${
                            errors.address
                              ? 'border-berry focus:border-berry'
                              : 'border-edge focus:border-fresh'
                          }`}
                        />
                        {errors.address && (
                          <p role="alert" className="mt-1.5 text-xs font-medium text-berry">
                            {errors.address}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Mini Order Recap */}
                <div className="rounded-2xl border border-line bg-cream p-3.5">
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>عدد المشروبات</span>
                    <span className="tabular-nums font-bold text-ink">
                      {totalItems}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm font-extrabold text-ink">
                    <span>الإجمالي المستحق</span>
                    <span className="tabular-nums text-fresh">
                      {totalPrice} {IRAQ_FRESH_MENU.currency.ar_label}
                    </span>
                  </div>
                </div>
              </form>
            )}

            {step === 'confirmed' && confirmedSnapshot && (
              <div data-testid="order-confirmation" className="space-y-4 wrap-anywhere">
                <div className="rounded-2xl border border-line bg-ice p-4 text-center">
                  <p className="text-sm font-bold text-fresh">
                    طلبك جاهز للإرسال عبر واتساب عراق فريش
                  </p>
                  <p className="mt-1 text-xs text-ink">
                    افتح واتساب واضغط على إرسال لتأكيد الطلب.
                  </p>
                </div>

                {/* Customer Info Summary */}
                <div className="space-y-2 rounded-2xl border border-line bg-cream p-4 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted">الاسم</span>
                    <span className="font-bold text-ink">
                      {confirmedSnapshot.form.customerName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted">رقم الهاتف</span>
                    <span dir="ltr" className="font-latin tabular-nums font-bold text-ink">
                      {confirmedSnapshot.normalizedPhone}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted">الاستلام</span>
                    <span className="font-bold text-fresh">
                      {confirmedSnapshot.form.fulfillment === 'delivery'
                        ? 'توصيل للمنزل'
                        : 'استلام من المتجر'}
                    </span>
                  </div>
                  {confirmedSnapshot.form.fulfillment === 'delivery' && (
                    <div className="flex justify-between gap-2 border-t border-line pt-2">
                      <span className="shrink-0 text-muted">العنوان</span>
                      <span className="text-left font-medium text-ink">
                        {confirmedSnapshot.form.address}
                      </span>
                    </div>
                  )}
                </div>

                {/* Itemized Summary */}
                <div className="space-y-2 rounded-2xl border border-line bg-cream p-4">
                  <p className="text-xs font-bold text-muted">ملخص الأصناف</p>
                  <ul className="space-y-1.5 text-xs">
                    {confirmedSnapshot.items.map((item) => {
                      const variant = getVariantLabel(item);
                      return (
                        <li
                          key={item.key}
                          className="flex items-center justify-between gap-2 text-ink"
                        >
                          <span>
                            {item.name_ar}
                            {variant ? ` (${variant})` : ''} × {item.quantity}
                          </span>
                          <span className="tabular-nums font-bold text-ink">
                            {item.unitPrice * item.quantity}{' '}
                            {IRAQ_FRESH_MENU.currency.ar_label}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="flex items-center justify-between border-t border-line pt-2.5 text-sm font-extrabold">
                    <span className="text-ink">الإجمالي</span>
                    <span className="tabular-nums text-fresh">
                      {confirmedSnapshot.totalPrice} {IRAQ_FRESH_MENU.currency.ar_label}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Modal Footer */}
          <div className="border-t border-line bg-white px-5 py-4">
            {step === 'cart' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-muted">الإجمالي</span>
                  <span
                    data-testid="cart-total-price"
                    className="tabular-nums text-xl font-extrabold text-ink"
                  >
                    {totalPrice}{' '}
                    <span className="text-xs font-semibold text-fresh">
                      {IRAQ_FRESH_MENU.currency.ar_label}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="flex h-12 w-full items-center justify-center rounded-xl bg-berry px-4 text-base font-extrabold text-white transition-colors hover:bg-[#ab251f] cursor-pointer"
                >
                  تثبيت الطلب
                </button>
              </div>
            )}

            {step === 'checkout' && (
              <button
                type="submit"
                form="iraq-fresh-checkout-form"
                className="flex h-12 w-full items-center justify-center rounded-xl bg-berry px-4 text-base font-extrabold text-white transition-colors hover:bg-[#ab251f] cursor-pointer"
              >
                مراجعة الطلب قبل الإرسال
              </button>
            )}

            {step === 'confirmed' && confirmedSnapshot && (
              <div className="space-y-2.5">
                <a
                  href={confirmedSnapshot.whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="whatsapp-order-link"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-berry px-4 text-base font-extrabold text-white transition-colors hover:bg-[#ab251f]"
                >
                  <span>إرسال الطلب الآن عبر واتساب</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink transition-colors hover:border-fresh cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-fresh" aria-hidden="true" />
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
                    onClick={handleCloseModal}
                    className="flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-3 text-sm font-bold text-ink transition-colors hover:border-fresh hover:text-fresh cursor-pointer"
                  >
                    بدء طلب جديد
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
