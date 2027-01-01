export type SizeKey = 'medium' | 'large';

export interface StandardPrice {
  default: number;
}

export interface MultiSizePrice {
  medium: number;
  large: number;
}

export type ItemPrices = StandardPrice | MultiSizePrice;

export interface MenuItem {
  id: number;
  name_ar: string;
  prices: ItemPrices;
  options_ar?: string[];
  printed_name_ar?: string;
}

export interface MenuCategory {
  id: number;
  name_ar: string;
  name_en: string | null;
  source_image: string;
  items: MenuItem[];
}

export interface MenuData {
  brand: {
    name_ar: string;
    name_en: string;
  };
  currency: {
    code: 'EGP';
    label: string;
    ar_label: string;
  };
  delivery: {
    available: boolean;
    whatsapp: string;
    text: string;
  };
  size_labels: {
    medium: string;
    large: string;
  };
  categories: MenuCategory[];
  counts: {
    source_images: number;
    categories: number;
    items: number;
    listed_prices: number;
  };
}

export const SHOP_WHATSAPP_NUMBER = '201037492834';

export function isMultiSizePrice(prices: ItemPrices): prices is MultiSizePrice {
  return 'medium' in prices && 'large' in prices;
}

export const IRAQ_FRESH_MENU: MenuData = {
  brand: {
    name_ar: 'عراق فريش',
    name_en: 'IRAQ FRESH',
  },
  currency: {
    code: 'EGP',
    label: 'LE.',
    ar_label: 'ج.م',
  },
  delivery: {
    available: true,
    whatsapp: '01037492834',
    text: 'متوفر لدينا خدمة توصيل',
  },
  size_labels: {
    medium: 'الحجم الوسط',
    large: 'الحجم الكبير',
  },
  categories: [
    {
      id: 1,
      name_ar: 'قسم زبادي حليب',
      name_en: null,
      source_image: '70306.jpg',
      items: [
        { id: 1, name_ar: 'زبادي خوخ', prices: { default: 45 } },
        { id: 2, name_ar: 'زبادي مانجو', prices: { default: 45 } },
        { id: 3, name_ar: 'زبادي فراولة', prices: { default: 45 } },
        { id: 4, name_ar: 'زبادي اوريو', prices: { default: 50 } },
        { id: 5, name_ar: 'زبادي لوتس', prices: { default: 50 } },
        { id: 6, name_ar: 'زبادي موز', prices: { default: 55 } },
      ],
    },
    {
      id: 2,
      name_ar: 'قسم عصائر فريش',
      name_en: null,
      source_image: '70306.jpg',
      items: [
        { id: 7, name_ar: 'فراولة', prices: { default: 40 } },
        { id: 8, name_ar: 'مانجو', prices: { default: 55 } },
        { id: 9, name_ar: 'برتقال', prices: { default: 40 } },
        { id: 10, name_ar: 'جوافة', prices: { default: 40 } },
        { id: 11, name_ar: 'كيوي', prices: { default: 50 } },
        { id: 12, name_ar: 'تفاح', prices: { default: 60 } },
        { id: 13, name_ar: 'فرولة حليب', prices: { default: 55 } },
        { id: 14, name_ar: 'موز حليب', prices: { default: 60 } },
      ],
    },
    {
      id: 3,
      name_ar: 'قسم الفرابية',
      name_en: null,
      source_image: '70305.jpg',
      items: [
        { id: 15, name_ar: 'فرابية كلاسيك', prices: { medium: 50, large: 55 } },
        { id: 16, name_ar: 'فرابية مانجو', prices: { medium: 60, large: 65 } },
        { id: 17, name_ar: 'فرابية فرولة', prices: { medium: 60, large: 65 } },
        { id: 18, name_ar: 'فرابية بلوبيري', prices: { medium: 60, large: 65 } },
        { id: 19, name_ar: 'فرابية خوخ', prices: { medium: 60, large: 65 } },
        { id: 20, name_ar: 'فرابية شوكليت', prices: { medium: 65, large: 70 } },
        { id: 21, name_ar: 'فرابية اوريو', prices: { medium: 65, large: 70 } },
        { id: 22, name_ar: 'فرابية لوتس', prices: { medium: 65, large: 70 } },
        { id: 23, name_ar: 'فرابية كراميل', prices: { medium: 65, large: 70 } },
      ],
    },
    {
      id: 4,
      name_ar: 'قسم الموهيتو',
      name_en: null,
      source_image: '70305.jpg',
      items: [
        { id: 24, name_ar: 'موهيتو كلاسيك', prices: { default: 45 } },
        { id: 25, name_ar: 'موهيتو فراولة', prices: { default: 45 } },
        { id: 26, name_ar: 'موهيتو باشون فروت', prices: { default: 45 } },
        { id: 27, name_ar: 'موهيتو خوخ', prices: { default: 45 } },
        { id: 28, name_ar: 'موهيتو منجا', prices: { default: 45 } },
        { id: 29, name_ar: 'موهيتو كيوي', prices: { default: 55 } },
      ],
    },
    {
      id: 5,
      name_ar: 'الميكسات',
      name_en: 'MIX',
      source_image: '70304.jpg',
      items: [
        { id: 30, name_ar: 'مشروب ورد', prices: { default: 65 } },
        { id: 31, name_ar: 'مانجو كيوي', prices: { default: 65 } },
        { id: 32, name_ar: 'مانجو اوريو', prices: { default: 60 } },
        { id: 33, name_ar: 'فراولة موز حليب', prices: { default: 70 } },
        { id: 34, name_ar: 'مانجو خوخ', prices: { default: 70 } },
      ],
    },
    {
      id: 6,
      name_ar: 'فرابتشينو',
      name_en: 'FRAPPUCCINO',
      source_image: '70304.jpg',
      items: [
        { id: 35, name_ar: 'فرابتشينو كلاسيك', prices: { medium: 55, large: 60 } },
        { id: 36, name_ar: 'فرابتشينو شوكليت', prices: { medium: 70, large: 75 } },
        { id: 37, name_ar: 'فرابتشينو كرامل', prices: { medium: 70, large: 75 } },
      ],
    },
    {
      id: 7,
      name_ar: 'هوت شوكليت',
      name_en: 'HOT CHOCOLATE',
      source_image: '70304.jpg',
      items: [
        { id: 38, name_ar: 'هوت شوكليت كلاسيك', prices: { default: 40 } },
        { id: 39, name_ar: 'هوت شوكليت اوريو', prices: { default: 50 } },
        { id: 40, name_ar: 'هوت شوكليت مارشميلو', prices: { default: 60 } },
      ],
    },
    {
      id: 8,
      name_ar: 'مشروبات ساخنة',
      name_en: null,
      source_image: '70303.jpg',
      items: [
        {
          id: 41,
          name_ar: 'شاي بالفواكه',
          prices: { default: 30 },
          options_ar: ['خوخ', 'فرولة', 'اناناس'],
          printed_name_ar: 'شاي بالفواكه (خوخ - فرولة - اناناس)',
        },
        { id: 42, name_ar: 'شاي', prices: { default: 15 } },
        { id: 43, name_ar: 'هوت سيدر', prices: { default: 35 } },
        {
          id: 44,
          name_ar: 'اعشاب',
          prices: { default: 20 },
          options_ar: ['ينسون', 'نعناع', 'قرفة', 'زنجبيل'],
          printed_name_ar: 'اعشاب (ينسون، نعناع، قرفة، زنجبيل)',
        },
        { id: 45, name_ar: 'هواي سيدر', prices: { default: 40 } },
        { id: 46, name_ar: 'فيتامين (C)', prices: { default: 35 } },
        { id: 47, name_ar: 'نسكافية', prices: { default: 40 } },
        { id: 48, name_ar: 'قهوة تركي', prices: { default: 25 } },
        { id: 49, name_ar: 'قهوة تركي مع تمر', prices: { default: 30 } },
        { id: 50, name_ar: 'قهوة فرنسية', prices: { default: 40 } },
        { id: 51, name_ar: 'فرنسية كراميل', prices: { default: 45 } },
        { id: 52, name_ar: 'فرنسية بندق', prices: { default: 50 } },
      ],
    },
    {
      id: 9,
      name_ar: 'مشروبات بناتية',
      name_en: 'GIRLS ITEMS',
      source_image: '70307.jpg',
      items: [
        { id: 53, name_ar: 'روز ميلك', prices: { default: 50 } },
        { id: 54, name_ar: 'روز ليمونادا', prices: { default: 40 } },
        { id: 55, name_ar: 'روز هايبيس', prices: { default: 35 } },
        { id: 56, name_ar: 'فلاور درينك', prices: { default: 40 } },
      ],
    },
    {
      id: 10,
      name_ar: 'ميلك شيك',
      name_en: 'MILKSHAKE',
      source_image: '70307.jpg',
      items: [
        { id: 57, name_ar: 'ميلك شيك فانيليا', prices: { default: 50 } },
        { id: 58, name_ar: 'ميلك شيك شوكلاته', prices: { default: 55 } },
        { id: 59, name_ar: 'ميلك شيك فراولة', prices: { default: 60 } },
        { id: 60, name_ar: 'ميلك شيك كراميل', prices: { default: 55 } },
        { id: 61, name_ar: 'ميلك شيك مانجو', prices: { default: 65 } },
        { id: 62, name_ar: 'ميلك شيك لوتس', prices: { default: 60 } },
        { id: 63, name_ar: 'ميلك شيك اوريو', prices: { default: 60 } },
        { id: 64, name_ar: 'ميلك شيك توينكز', prices: { default: 60 } },
        { id: 65, name_ar: 'ميلك شيك خوخ', prices: { default: 60 } },
        { id: 66, name_ar: 'ميلك شيك اناناس', prices: { default: 60 } },
        { id: 67, name_ar: 'ميلك شيك بستاشيو', prices: { default: 60 } },
        { id: 68, name_ar: 'ميلك شيك منجا اوريو', prices: { default: 70 } },
      ],
    },
  ],
  counts: {
    source_images: 5,
    categories: 10,
    items: 68,
    listed_prices: 80,
  },
};
