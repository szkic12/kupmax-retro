// Konfiguracja kategorii dla Product Gallery
// Kategorie są mapowane na podstawie slug z WordPress
// ID kategorii będą pobierane dynamicznie z WordPress API

export const CATEGORIES_CONFIG = [
  {
    id: 'akcesoria-budowlane',
    name: 'AKCESORIA BUDOWLANE',
    icon: '🏗️',
    slug: 'akcesoria-budowlane',
    categoryId: null // Będzie pobrane z API
  },
  {
    id: 'podkladki-krzyzyki',
    name: 'PODKŁADKI I KRZYŻYKI',
    icon: '📏',
    slug: 'podkladki-i-krzyzyki',
    categoryId: null
  },
  {
    id: 'tasmy-budowlane',
    name: 'TAŚMY BUDOWLANE',
    icon: '📜',
    slug: 'tasmy-budowlane',
    categoryId: null
  },
  {
    id: 'wieszaki-3d',
    name: 'WIESZAKI 3D',
    icon: '🪝',
    slug: 'wieszaki-3d',
    categoryId: null
  },
  {
    id: 'elementy-laczeniowe',
    name: 'ELEMENTY ŁĄCZENIOWE',
    icon: '🔗',
    slug: 'elementy-laczeniowe',
    categoryId: null
  },
  {
    id: 'katowniki-budowlane',
    name: 'KĄTOWNIKI BUDOWLANE',
    icon: '📐',
    slug: 'katowniki-budowlane',
    categoryId: null
  },
  {
    id: 'laczniki-ciesielskie',
    name: 'ŁĄCZNIKI CIESIELSKIE',
    icon: '⚙️',
    slug: 'laczniki-ciesielskie',
    categoryId: null
  },
  {
    id: 'laczniki-plaskie',
    name: 'ŁĄCZNIKI PŁASKIE',
    icon: '🔩',
    slug: 'laczniki-plaskie',
    categoryId: null
  },
  {
    id: 'elementy-mocujace',
    name: 'ELEMENTY MOCUJĄCE',
    icon: '🔧',
    slug: 'elementy-mocujace',
    categoryId: null
  },
  {
    id: 'kolki-budowlane',
    name: 'KOŁKI BUDOWLANE',
    icon: '📍',
    slug: 'kolki-budowlane',
    categoryId: null
  },
  {
    id: 'sruby',
    name: 'ŚRUBY',
    icon: '🔩',
    slug: 'sruby',
    categoryId: null
  },
  {
    id: 'wkrety',
    name: 'WKRĘTY',
    icon: '🪛',
    slug: 'wkrety',
    categoryId: null
  },
  {
    id: 'materialy-wykonczeniowe',
    name: 'MATERIAŁY WYKOŃCZENIOWE',
    icon: '🎨',
    slug: 'materialy-wykonczeniowe',
    categoryId: null
  },
  {
    id: 'fugi',
    name: 'FUGI',
    icon: '🧱',
    slug: 'fugi',
    categoryId: null
  },
  {
    id: 'narzedzia-reczne',
    name: 'NARZĘDZIA RĘCZNE',
    icon: '🛠️',
    slug: 'narzedzia-reczne',
    categoryId: null
  },
  {
    id: 'kielnie',
    name: 'KIELNIE',
    icon: '🥄',
    slug: 'kielnie',
    categoryId: null
  },
  {
    id: 'pozostale-produkty',
    name: 'POZOSTAŁE PRODUKTY',
    icon: '📦',
    slug: 'pozostale-produkty',
    categoryId: null
  }
];

// Helper function to get category by slug
export const getCategoryBySlug = (slug) => {
  return CATEGORIES_CONFIG.find(cat => cat.slug === slug);
};

// Helper function to get category by id
export const getCategoryById = (id) => {
  return CATEGORIES_CONFIG.find(cat => cat.id === id);
};

// Helper function to update category ID
export const updateCategoryId = (slug, categoryId) => {
  const category = getCategoryBySlug(slug);
  if (category) {
    category.categoryId = categoryId;
  }
  return category;
};
