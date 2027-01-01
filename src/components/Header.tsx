import { Layers, Search, Truck, X } from 'lucide-react';
import { IRAQ_FRESH_MENU } from '../data/menu';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  totalVisibleItems: number;
  onOpenStudio: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  totalVisibleItems,
  onOpenStudio,
}: HeaderProps) {
  return (
    <header className="border-b border-white/[0.08] bg-[#121215]">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Brand identity */}
          <div className="flex items-baseline gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#F4F3EF] sm:text-3xl">
              {IRAQ_FRESH_MENU.brand.name_ar}
            </h1>
            <span
              dir="ltr"
              className="font-latin text-xs font-semibold tracking-[0.18em] text-[#A3E635] sm:text-sm"
            >
              {IRAQ_FRESH_MENU.brand.name_en}
            </span>
          </div>

          {/* Delivery info & Layered Studio button */}
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 text-xs text-zinc-400 sm:flex">
              <Truck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
              <span>{IRAQ_FRESH_MENU.delivery.text}</span>
              <span aria-hidden="true" className="text-zinc-600">
                ·
              </span>
              <span dir="ltr" className="font-latin tabular-nums text-zinc-300">
                {IRAQ_FRESH_MENU.delivery.whatsapp}
              </span>
            </div>

            <button
              type="button"
              onClick={onOpenStudio}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/[0.1] bg-[#1B1B20] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#A3E635]/40 hover:text-[#A3E635] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Layers className="h-4 w-4 text-[#A3E635]" aria-hidden="true" />
              <span>استوديو التصميم</span>
            </button>
          </div>
        </div>

        {/* Mobile delivery line + compact quick search */}
        <div className="mt-3 flex flex-col gap-2.5 sm:mt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-zinc-400 sm:hidden">
            <Truck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            <span>{IRAQ_FRESH_MENU.delivery.text}</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span dir="ltr" className="font-latin tabular-nums text-zinc-300">
              {IRAQ_FRESH_MENU.delivery.whatsapp}
            </span>
          </div>

          <div className="relative flex-1 sm:max-w-md">
            <label htmlFor="menu-search" className="sr-only">
              ابحث في المنيو عن مشروبك المفضل
            </label>
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث عن عصير، فرابية، موهيتو، ميلك شيك..."
              className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#1B1B20] pr-10 pl-10 text-sm text-[#F4F3EF] placeholder:text-zinc-500 transition-colors focus:border-[#A3E635]/60 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="مسح البحث"
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <p className="hidden text-xs text-zinc-400 tabular-nums sm:block">
            {totalVisibleItems} مشروب متاح من أصل {IRAQ_FRESH_MENU.counts.items}
          </p>
        </div>
      </div>
    </header>
  );
}
