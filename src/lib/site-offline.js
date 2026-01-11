/**
 * Dane offline dla trybu awaryjnego
 * Używane gdy GraphQL nie jest dostępny
 */

export const OFFLINE_SITE_DATA = {
  metadata: {
    title: 'Kupmax - Twój sklep online',
    description: 'Nie trać czasu na ładowanie – Kupmax ładuje Twój koszyk',
    language: 'pl',
    siteTitle: 'Kupmax - Twój sklep online',
  },
  recentPosts: [
    {
      title: 'Witamy w Kupmax!',
      slug: 'witamy-w-kupmax',
      date: '2025-09-02',
      excerpt: 'Zapraszamy do naszego sklepu online!',
    },
  ],
  categories: [
    {
      name: 'Aktualności',
      slug: 'aktualnosci',
    },
    {
      name: 'Promocje',
      slug: 'promocje',
    },
  ],
  menus: {
    navigation: [
      {
        label: 'Strona główna',
        path: '/',
      },
      {
        label: 'O nas',
        path: '/about',
      },
      {
        label: 'Produkty',
        path: '/products',
      },
      {
        label: 'Kontakt',
        path: '/contact',
      },
    ],
  },
};
