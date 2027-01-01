import { useState, type MouseEvent } from 'react';
import { Check, Minus, Plus } from 'lucide-react';
import { IRAQ_FRESH_MENU, isMultiSizePrice, type MenuCategory, type MenuItem, type SizeKey } from '../data/menu';
import { buildCartKey, getItemPrice, normalizeArabicSearch } from '../utils/cart';
import type { ManagedMenuItem } from '../utils/catalog';
import { DrinkThumbnail } from './DrinkThumbnail';

interface ProductCardProps {
  item: ManagedMenuItem;
  category: Omit<MenuCategory, 'items'>;
  searchQuery: string;
  quantityByKey: Record<string, number>;
  onUpdateQuantity: (key: string, delta: number) => void;
  onAdd: (
    item: MenuItem,
    categoryName: string,
    selectedSize: SizeKey | undefined,
    selectedOption: string | undefined,
    originRect: DOMRect
  ) => void;
}

function Price({ value }: { value: number }) {
  return (
    <span className="inline-flex items-baseline gap-1 whitespace-nowrap font-extrabold text-fresh tabular-nums">
      {value}
      <span className="text-sm font-semibold text-muted">{IRAQ_FRESH_MENU.currency.ar_label}</span>
    </span>
  );
}

const choiceStyle = 'flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-edge px-2 text-sm font-bold text-muted hover:border-fresh aria-pressed:border-fresh aria-pressed:bg-ice aria-pressed:text-fresh aria-pressed:inset-ring-1 aria-pressed:inset-ring-fresh';

export function ProductCard({ item, category, searchQuery, quantityByKey, onAdd, onUpdateQuantity }: ProductCardProps) {
  const [size, setSize] = useState<SizeKey>('medium');
  const [option, setOption] = useState<string>();
  const options = item.options_ar ?? [];
  const prices = item.prices;
  const activeSize = isMultiSizePrice(prices) ? size : undefined;
  const matchingOption = searchQuery && options.find((value) =>
    normalizeArabicSearch(value).includes(normalizeArabicSearch(searchQuery))
  );
  const activeOption = option && options.includes(option) ? option : matchingOption || options[0];
  const key = buildCartKey(item.id, activeSize, activeOption);
  const quantity = quantityByKey[key] ?? 0;
  const name = searchQuery && category.id === 2 && !item.name_ar.startsWith('عصير')
    ? `عصير ${item.name_ar}` : item.name_ar;
  const label = [name, activeSize && IRAQ_FRESH_MENU.size_labels[activeSize], activeOption].filter(Boolean).join(' ');

  function add(e: MouseEvent<HTMLButtonElement>) {
    onAdd(item, category.name_ar, activeSize, activeOption, e.currentTarget.getBoundingClientRect());
  }

  return (
    <article
      data-testid={`product-card-${item.id}`}
      className="grid min-h-[72px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 bg-white px-3 py-2.5 max-[359px]:px-2 md:rounded-2xl md:border md:border-line md:p-4 md:transition-colors md:hover:border-edge"
    >
      <div className="flex min-w-0 items-center gap-3 max-[359px]:gap-2">
        <DrinkThumbnail item={item} />
        <div className="min-w-0 wrap-anywhere">
          <h3 className="text-[17px] leading-snug font-bold">{name}</h3>
          <div data-testid={`product-price-${item.id}`} className={activeSize ? 'sr-only' : 'mt-0.5 leading-5'}>
            <Price value={getItemPrice(item, activeSize)} />
          </div>
        </div>
      </div>

      <div className="inline-flex min-h-11 items-center rounded-[13px] bg-ice text-fresh">
        <button
          type="button"
          onClick={add}
          aria-label={`إضافة ${label}`}
          className={`flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-[13px] text-sm font-extrabold transition-colors hover:bg-fresh hover:text-white active:scale-95 ${quantity ? '' : 'px-3.5'}`}
        >
          <Plus size={17} strokeWidth={2.6} aria-hidden="true" />
          {!quantity && 'إضافة'}
        </button>
        {quantity > 0 && (
          <>
            <span aria-live="polite" className="min-w-5 text-center font-bold tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label={`${quantity === 1 ? 'حذف' : 'إنقاص كمية'} ${label}`}
              onClick={() => onUpdateQuantity(key, -1)}
              className="grid size-11 place-items-center rounded-[13px] hover:bg-fresh hover:text-white"
            >
              <Minus size={17} strokeWidth={2.6} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {isMultiSizePrice(prices) && (
        <div role="group" aria-label={`اختر حجم ${name}`} className="col-span-full grid grid-cols-2 gap-2">
          {(['medium', 'large'] as const).map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setSize(value)}
              aria-pressed={activeSize === value}
              className={choiceStyle}
            >
              {activeSize === value && <Check size={16} strokeWidth={3} aria-hidden="true" />}
              {value === 'medium' ? 'وسط' : 'كبير'}
              <Price value={prices[value]} />
            </button>
          ))}
        </div>
      )}

      {options.length > 0 && (
        <div role="group" aria-label={`اختر نكهة ${name}`} className="col-span-full flex flex-wrap gap-2">
          {options.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setOption(value)}
              aria-pressed={activeOption === value}
              className={`${choiceStyle} grow`}
            >
              {activeOption === value && <Check size={16} strokeWidth={3} aria-hidden="true" />}
              {value}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
