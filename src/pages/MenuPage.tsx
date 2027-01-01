import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { LayeredStudioModal } from '../components/LayeredStudioModal';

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
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [flyingOrbs, setFlyingOrbs] = useState<FlyingOrb[]>([]);
  const [bounceSignal, setBounceSignal] = useState(0);

  const anchorRef = useRef<HTMLDivElement | null>(null);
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

  const totalVisibleItems = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [filteredCategories]
  );

  const { totalItems } = useMemo(() => getCartTotals(cart), [cart]);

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
    []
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div dir="rtl" className="min-h-screen bg-[#121215] text-[#F4F3EF]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        totalVisibleItems={totalVisibleItems}
        onOpenStudio={() => setIsStudioOpen(true)}
      />

      <CategoryBar
        categories={publicCategories}
        selectedCategoryId={selectedCategoryId}
        onSelectCategory={handleSelectCategory}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6">
        {filteredCategories.length === 0 ? (
          <section className="mx-auto max-w-md rounded-3xl border border-white/[0.08] bg-[#1B1B20] px-6 py-12 text-center">
            <SearchX className="mx-auto h-10 w-10 text-zinc-500" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-bold text-[#F4F3EF]">
              لا توجد نتائج مطابقة لبحثك
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400">
              جرب كلمة أخرى مثل مانجو، فرابية، موهيتو، أو شاي.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategoryId('all');
              }}
              className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#A3E635] px-5 py-2 text-xs font-extrabold text-[#121215] transition-colors hover:bg-[#BEF264] cursor-pointer"
            >
              عرض كل المشروبات ({totalCatalogItems})
            </button>
          </section>
        ) : (
          <div className="space-y-10">
            {filteredCategories.map((category) => (
              <section
                key={category.id}
                aria-labelledby={`category-heading-${category.id}`}
              >
                <div className="mb-4 flex items-baseline justify-between gap-3 border-b border-white/[0.08] pb-2.5">
                  <div className="flex items-baseline gap-2.5">
                    <h2
                      id={`category-heading-${category.id}`}
                      className="text-xl font-extrabold text-[#F4F3EF] sm:text-2xl"
                    >
                      {category.name_ar}
                    </h2>
                    {category.name_en && (
                      <span
                        dir="ltr"
                        className="font-latin text-xs font-semibold tracking-wider text-zinc-500"
                      >
                        {category.name_en}
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums text-xs font-semibold text-zinc-500">
                    {category.items.length} صنف
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {category.items.map((item) => (
                    <ProductCard
                      key={item.docId}
                      item={item}
                      category={category}
                      quantityByKey={quantityByKey}
                      onAdd={handleAddToCart}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-white/[0.07] bg-[#121215] py-6 text-center text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4">
          <span className="font-bold text-zinc-300">
            {IRAQ_FRESH_MENU.brand.name_ar} ·{' '}
            <span dir="ltr" className="font-latin">
              {IRAQ_FRESH_MENU.brand.name_en}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>{IRAQ_FRESH_MENU.delivery.text}</span>
          <span aria-hidden="true">·</span>
          <span dir="ltr" className="font-latin tabular-nums text-zinc-400">
            {IRAQ_FRESH_MENU.delivery.whatsapp}
          </span>
        </div>
      </footer>

      <FloatingCart
        anchorRef={anchorRef}
        totalItems={totalItems}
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

      <LayeredStudioModal
        isOpen={isStudioOpen}
        onClose={() => setIsStudioOpen(false)}
      />
    </div>
  );
}
