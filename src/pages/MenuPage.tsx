import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'framer-motion';
import { SearchX } from 'lucide-react';
import { IRAQ_FRESH_MENU, type MenuItem, type SizeKey } from '../data/menu';
import { useCatalog } from '../context/CatalogContext';
import {
  addToCartState,
  filterMenuCategories,
  getCartTotals,
  updateCartQuantity,
  type CartItem,
} from '../utils/cart';
import { Header } from '../components/Header';
import { CategoryBar } from '../components/CategoryBar';
import { ProductCard } from '../components/ProductCard';
import { FloatingCart, type FlyingOrb } from '../components/FloatingCart';
import { CartModal } from '../components/CartModal';

const CART_STORAGE_KEY = 'iraq_fresh_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function MenuPage() {
  const { publicCategories } = useCatalog();
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [flyingOrbs, setFlyingOrbs] = useState<FlyingOrb[]>([]);
  const [bounceSignal, setBounceSignal] = useState(0);

  const anchorRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const nextOrbIdRef = useRef(1);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const filteredCategories = useMemo(
    () =>
      filterMenuCategories(publicCategories, selectedCategoryId, searchQuery),
    [publicCategories, selectedCategoryId, searchQuery]
  );

  const totalCatalogItems = useMemo(
    () => publicCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [publicCategories]
  );

  const query = searchQuery.trim();
  const groups = filteredCategories.map((category) => ({
    id: category.id,
    title: category.name_ar.replace(/^قسم /, ''),
    items: category.items.map((item) => ({ item, category })),
  }));
  const sections = query
    ? [{ id: 'search', title: 'نتائج البحث', items: groups.flatMap((group) => group.items) }]
    : groups;

  const { totalItems, totalPrice } = useMemo(() => getCartTotals(cart), [cart]);

  const quantityByKey = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of cart) {
      map[line.key] = line.quantity;
    }
    return map;
  }, [cart]);

  const handleAddToCart = useCallback(
    (
      item: MenuItem,
      categoryName: string,
      selectedSize: SizeKey | undefined,
      selectedOption: string | undefined,
      originRect: DOMRect
    ) => {
      setCart((prev) =>
        addToCartState(prev, item, categoryName, selectedSize, selectedOption)
      );

      if (reducedMotion) return;
      const anchorRect = anchorRef.current?.getBoundingClientRect();
      if (anchorRect) {
        const orbId = nextOrbIdRef.current++;
        const startX = originRect.left + originRect.width / 2;
        const startY = originRect.top + originRect.height / 2;
        const endX = anchorRect.left + anchorRect.width / 2;
        const endY = anchorRect.top + anchorRect.height / 2;

        setFlyingOrbs((prev) => [...prev, { id: orbId, startX, startY, endX, endY }]);
      } else {
        setBounceSignal((n) => n + 1);
      }
    },
    [reducedMotion]
  );

  const handleOrbComplete = useCallback((orbId: number) => {
    setFlyingOrbs((prev) => prev.filter((orb) => orb.id !== orbId));
    setBounceSignal((n) => n + 1);
  }, []);

  const handleUpdateQuantity = useCallback((key: string, delta: number) => {
    setCart((prev) => updateCartQuantity(prev, key, delta));
  }, []);

  const handleClearCart = useCallback(() => {
    setCart([]);
  }, []);

  const handleSelectCategory = useCallback((id: number | 'all') => {
    setSelectedCategoryId(id);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div dir="rtl" className="storefront min-h-screen bg-cream text-ink">
        <Header searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        <CategoryBar
          categories={publicCategories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={handleSelectCategory}
        />

        <main className="mx-auto max-w-6xl px-3.5 pt-1 pb-9 sm:px-6 sm:pt-4">
          {filteredCategories.length === 0 ? (
            <section className="mx-auto max-w-md rounded-3xl border border-line bg-white px-6 py-10 text-center">
              <SearchX className="mx-auto size-10 text-muted" aria-hidden="true" />
              <h2 role="status" className="mt-4 text-lg font-bold">لا توجد نتائج مطابقة لبحثك</h2>
              <p className="mt-2 text-sm text-muted">جرّب كلمة أخرى أو ابحث في كل الأقسام.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  handleSelectCategory('all');
                }}
                className="mt-5 min-h-11 rounded-xl bg-fresh px-5 text-sm font-bold text-white hover:bg-ink"
              >
                عرض كل المشروبات ({totalCatalogItems})
              </button>
            </section>
          ) : (
            <div className="space-y-8">
              {sections.map(({ id, title, items }) => (
                <section key={id} aria-labelledby={`category-heading-${id}`}>
                  <div className="mb-2.5 flex items-baseline justify-between gap-3 px-0.5">
                    <h2 id={`category-heading-${id}`} className="text-[22px] font-extrabold sm:text-2xl">
                      {title}
                    </h2>
                    <span aria-live={query ? 'polite' : 'off'} className="text-sm font-bold text-muted tabular-nums">
                      {items.length} {items.length >= 3 && items.length <= 10
                        ? (query ? 'نتائج' : 'أصناف')
                        : (query ? 'نتيجة' : 'صنف')}
                    </span>
                  </div>
                  <div className="divide-y divide-line rounded-[20px] border border-line bg-white [&>article:first-child]:rounded-t-[20px] [&>article:last-child]:rounded-b-[20px] md:grid md:grid-cols-2 md:gap-3.5 md:divide-y-0 md:border-0 md:bg-transparent lg:grid-cols-3">
                    {items.map(({ item, category }) => (
                      <ProductCard
                        key={item.docId}
                        item={item}
                        category={category}
                        searchQuery={query}
                        quantityByKey={quantityByKey}
                        onAdd={handleAddToCart}
                        onUpdateQuantity={handleUpdateQuantity}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>

        <footer className={`border-t border-line px-4 pt-5 text-center text-sm text-muted ${totalItems ? 'pb-28' : 'pb-6'}`}>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="font-bold text-fresh">{IRAQ_FRESH_MENU.brand.name_ar}</span>
            <span>{IRAQ_FRESH_MENU.delivery.text}</span>
            <a href={`tel:${IRAQ_FRESH_MENU.delivery.whatsapp}`} dir="ltr" className="font-latin py-2 font-semibold text-fresh tabular-nums">
              {IRAQ_FRESH_MENU.delivery.whatsapp}
            </a>
          </div>
        </footer>

        <FloatingCart
          anchorRef={anchorRef}
          totalItems={totalItems}
          totalPrice={totalPrice}
          bounceSignal={bounceSignal}
          flyingOrbs={flyingOrbs}
          onOrbComplete={handleOrbComplete}
          onOpenCart={() => setIsCartOpen(true)}
        />

        <CartModal
          isOpen={isCartOpen}
          cart={cart}
          onClose={() => setIsCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onClearCart={handleClearCart}
        />
      </div>
    </MotionConfig>
  );
}
