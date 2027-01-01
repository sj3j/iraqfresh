import type { MenuCategory } from '../data/menu';

interface CategoryBarProps {
  categories: MenuCategory[];
  selectedCategoryId: number | 'all';
  onSelectCategory: (id: number | 'all') => void;
}

export function CategoryBar({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryBarProps) {
  return (
    <nav
      aria-label="أقسام المنيو"
      className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#121215]/92 backdrop-blur-md"
    >
      <div className="relative mx-auto max-w-6xl px-4 py-2.5 sm:px-6">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 pl-8">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            aria-pressed={selectedCategoryId === 'all'}
            className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] sm:text-sm ${
              selectedCategoryId === 'all'
                ? 'bg-[#A3E635] text-[#121215]'
                : 'border border-white/[0.08] bg-[#1B1B20] text-zinc-300 hover:border-white/[0.16] hover:text-white'
            }`}
          >
            الكل
          </button>

          {categories.map((category) => {
            const isActive = selectedCategoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                aria-pressed={isActive}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3E635] sm:text-sm ${
                  isActive
                    ? 'bg-[#A3E635] font-bold text-[#121215]'
                    : 'border border-white/[0.08] bg-[#1B1B20] text-zinc-300 hover:border-white/[0.16] hover:text-white'
                }`}
              >
                {category.name_ar}
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-14 bg-gradient-to-r from-[#121215] via-[#121215]/75 to-transparent sm:left-6"
        />
      </div>
    </nav>
  );
}
