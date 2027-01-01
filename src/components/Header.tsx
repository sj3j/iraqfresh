import { useRef } from 'react';
import { Search, Truck, X } from 'lucide-react';
import { IRAQ_FRESH_MENU } from '../data/menu';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function Header({ searchQuery, onSearchChange }: HeaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const { brand, delivery } = IRAQ_FRESH_MENU;

  return (
    <header className="relative bg-fresh text-cream">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[calc(9px+env(safe-area-inset-top))] bg-cream">
        <div className="absolute top-[calc(100%-1px)] h-[22px] w-full bg-[url('/milk-edge.svg')] bg-center" />
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 px-4 pt-[calc(34px+env(safe-area-inset-top))] pb-4 sm:px-6 md:grid-cols-[1fr_minmax(300px,1.8fr)_1fr] md:pb-6 md:pt-10">
        <div>
          <h1>
            <img src="/iraq-fresh.svg" width="166" height="34" alt={brand.name_ar} className="w-[clamp(138px,42vw,180px)]" />
          </h1>
          <span dir="ltr" className="font-latin mt-1 block w-fit text-[10px] leading-3 font-bold tracking-[.22em]">
            {brand.name_en}
          </span>
        </div>
        {delivery.available && (
          <a href={`tel:${delivery.whatsapp}`} className="flex min-h-11 items-center gap-2 justify-self-end rounded-lg text-sm font-bold md:col-start-3 md:row-start-1">
            <Truck size={21} aria-hidden="true" />
            <span>
              التوصيل متاح
              <span dir="ltr" className="font-latin mt-0.5 hidden text-xs font-medium sm:block">{delivery.whatsapp}</span>
            </span>
          </a>
        )}
        <div className="relative col-span-full text-ink md:col-span-1 md:col-start-2 md:row-start-1">
          <label htmlFor="menu-search" className="sr-only">ابحث في المنيو عن مشروبك المفضل</label>
          <Search className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-fresh" size={20} aria-hidden="true" />
          <input
            ref={input}
            id="menu-search"
            type="search"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ابحث عن مشروبك المفضل"
            className="h-[46px] w-full rounded-[14px] bg-white px-12 text-base placeholder:text-muted"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                input.current?.focus();
              }}
              aria-label="مسح البحث"
              className="absolute top-1/2 left-1 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-muted hover:text-fresh"
            >
              <X size={19} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
