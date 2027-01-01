import { useState, type MouseEvent } from 'react';
import { Plus } from 'lucide-react';
import {
  IRAQ_FRESH_MENU,
  isMultiSizePrice,
  type MenuCategory,
  type MenuItem,
  type SizeKey,
} from '../data/menu';
import { buildCartKey, getItemPrice } from '../utils/cart';
import type { ManagedMenuItem } from '../utils/catalog';

interface ProductCardProps {
  item: ManagedMenuItem;
  category: Omit<MenuCategory, 'items'>;
  quantityByKey: Record<string, number>;
  onAdd: (
    item: MenuItem,
    categoryName: string,
    selectedSize: SizeKey | undefined,
    selectedOption: string | undefined,
    originRect: DOMRect
  ) => void;
}

export function ProductCard({
  item,
  category,
  quantityByKey,
  onAdd,
}: ProductCardProps) {
  const hasSizes = isMultiSizePrice(item.prices);
  const hasOptions = Boolean(item.options_ar && item.options_ar.length > 0);

  const [selectedSize, setSelectedSize] = useState<SizeKey>('medium');
  const [selectedOption, setSelectedOption] = useState<string | undefined>(
    item.options_ar?.[0]
  );
  const [imgFailed, setImgFailed] = useState(false);

  const activeSize: SizeKey | undefined = hasSizes ? selectedSize : undefined;
  const activeOption: string | undefined = hasOptions ? selectedOption : undefined;

  const livePrice = getItemPrice(item, activeSize);
  const currentKey = buildCartKey(item.id, activeSize, activeOption);
  const inCartCount = quantityByKey[currentKey] ?? 0;

  const handleAddClick = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onAdd(item, category.name_ar, activeSize, activeOption, rect);
  };

  return (
    <article
      data-testid={`product-card-${item.id}`}
      className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1B1B20] transition-colors duration-150 hover:border-white/[0.15]"
    >
      {item.imageUrl && !imgFailed && (
        <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.06] bg-[#151519]">
          <img
            src={item.imageUrl}
            alt={item.name_ar}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#1B1B20]/70 to-transparent"
          />
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold leading-snug text-[#F4F3EF]">
              {item.name_ar}
            </h3>
            {category.name_en && (
              <span
                dir="ltr"
                className="font-latin shrink-0 pt-0.5 text-[11px] font-medium tracking-wide text-zinc-500"
              >
                {category.name_en}
              </span>
            )}
          </div>

        {/* Inline multi-size toggle for Frappe & Frappuccino */}
        {hasSizes && isMultiSizePrice(item.prices) && (
          <div className="mt-3">
            <div
              role="group"
              aria-label={`اختر حجم ${item.name_ar}`}
              className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.06] bg-[#121215] p-1"
            >
              <button
                type="button"
                onClick={() => setSelectedSize('medium')}
                aria-pressed={selectedSize === 'medium'}
                className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedSize === 'medium'
                    ? 'bg-[#2A2A32] text-[#A3E635]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                وسط · <span className="tabular-nums">{item.prices.medium}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedSize('large')}
                aria-pressed={selectedSize === 'large'}
                className={`min-h-[36px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedSize === 'large'
                    ? 'bg-[#2A2A32] text-[#A3E635]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                كبير · <span className="tabular-nums">{item.prices.large}</span>
              </button>
            </div>
          </div>
        )}

        {/* Inline selectable flavor chips for Fruit Tea & Herbs */}
        {hasOptions && item.options_ar && (
          <div className="mt-3">
            <div
              role="group"
              aria-label={`اختر نكهة ${item.name_ar}`}
              className="flex flex-wrap gap-1.5"
            >
              {item.options_ar.map((option) => {
                const isSelected = selectedOption === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setSelectedOption(option)}
                    aria-pressed={isSelected}
                    className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isSelected
                        ? 'border-[#A3E635]/60 bg-[#A3E635]/15 text-[#D9F99D]'
                        : 'border-white/[0.08] bg-[#121215] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-200'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Price & Add action */}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
        <div className="flex items-baseline gap-1.5">
          <span
            data-testid={`product-price-${item.id}`}
            className="tabular-nums text-lg font-extrabold text-[#F4F3EF]"
          >
            {livePrice}
          </span>
          <span className="text-xs font-medium text-zinc-400">
            {IRAQ_FRESH_MENU.currency.ar_label}
          </span>
          {inCartCount > 0 && (
            <span className="mr-1.5 text-xs font-semibold text-[#10B981] tabular-nums">
              · في السلة ({inCartCount})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddClick}
          aria-label={`إضافة ${item.name_ar}${
            activeSize ? ` ${IRAQ_FRESH_MENU.size_labels[activeSize]}` : ''
          }${activeOption ? ` ${activeOption}` : ''}`}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#A3E635]/35 bg-[#A3E635]/14 px-4 py-2 text-xs font-extrabold text-[#D9F99D] transition-all duration-150 hover:border-[#A3E635] hover:bg-[#A3E635] hover:text-[#121215] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] whitespace-nowrap shrink-0 cursor-pointer sm:text-sm"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          <span>إضافة</span>
        </button>
      </div>
      </div>
    </article>
  );
}
