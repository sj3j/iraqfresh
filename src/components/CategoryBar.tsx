import { useEffect, useRef } from 'react';
import { Check, LayoutGrid, X } from 'lucide-react';
import type { MenuCategory } from '../data/menu';

interface CategoryBarProps {
  categories: MenuCategory[];
  selectedCategoryId: number | 'all';
  onSelectCategory: (id: number | 'all') => void;
}

const shortNames: Record<number, string> = {
  1: 'زبادي', 2: 'عصائر', 3: 'فرابية', 4: 'موهيتو', 5: 'ميكسات',
  8: 'ساخنة', 9: 'بناتية',
};

export function CategoryBar({ categories, selectedCategoryId, onSelectCategory }: CategoryBarProps) {
  const sheet = useRef<HTMLDialogElement>(null);
  const activeTab = useRef<HTMLButtonElement>(null);
  const tabs = [
    { id: 'all' as const, label: 'الكل', title: 'كل المشروبات' },
    ...categories.map(({ id, name_ar }) => {
      const title = name_ar.replace(/^قسم /, '');
      return { id, title, label: shortNames[id] ?? title };
    }),
  ];

  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [selectedCategoryId]);

  return (
    <nav aria-label="أقسام المنيو" className="sticky top-0 z-30 bg-cream">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3.5 py-2 sm:px-6">
        <div className="no-scrollbar -mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto overscroll-x-contain scroll-px-1 p-1">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              ref={selectedCategoryId === id ? activeTab : null}
              type="button"
              onClick={() => onSelectCategory(id)}
              aria-pressed={selectedCategoryId === id}
              className="min-h-11 shrink-0 rounded-[13px] border border-line bg-white px-3.5 text-sm font-bold text-fresh transition-colors hover:border-fresh aria-pressed:border-fresh aria-pressed:bg-fresh aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="عرض كل الأقسام"
          aria-haspopup="dialog"
          onClick={() => sheet.current?.showModal()}
          className="grid size-11 shrink-0 place-items-center rounded-[13px] border border-line bg-white text-fresh hover:border-fresh"
        >
          <LayoutGrid size={21} aria-hidden="true" />
        </button>
      </div>

      <dialog
        ref={sheet}
        aria-labelledby="category-picker"
        onClick={(e) => { if (e.target === e.currentTarget) sheet.current?.close(); }}
        className="fixed inset-x-0 top-auto bottom-0 mx-auto w-full max-w-lg rounded-t-3xl bg-cream sm:inset-y-0 sm:my-auto sm:rounded-3xl"
      >
        <div className="px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="category-picker" className="text-xl font-extrabold">أقسام المنيو</h2>
            <button type="button" aria-label="إغلاق الأقسام" onClick={() => sheet.current?.close()} className="grid size-11 place-items-center rounded-xl hover:bg-ice">
              <X size={21} aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {tabs.map(({ id, title }) => (
              <button
                key={id}
                type="button"
                aria-pressed={selectedCategoryId === id}
                onClick={() => {
                  sheet.current?.close();
                  onSelectCategory(id);
                }}
                className="flex min-h-12 items-center justify-between gap-1 rounded-xl border border-line bg-white px-3 py-2 text-start text-sm font-bold text-fresh first:col-span-full hover:border-fresh aria-pressed:border-fresh aria-pressed:bg-fresh aria-pressed:text-white"
              >
                {title}
                {selectedCategoryId === id && <Check size={18} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </nav>
  );
}
