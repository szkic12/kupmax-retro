import { getRecentPosts } from 'lib/posts';

export default async function handler(req, res) {
  try {
    const { count = 6 } = req.query;
    
    // Próba pobrania postów z WordPress przez GraphQL
    try {
      const { posts } = await getRecentPosts({ 
        count: parseInt(count),
        queryIncludes: 'all'
      });

      if (posts && posts.length > 0) {
        const formattedPosts = posts.map(post => ({
          id: post.databaseId || post.id,
          title: post.title,
          content: processPostContent(post.content) || '<p>Brak treści posta</p>',
          excerpt: post.excerpt || sanitizeExcerpt(post.content, 150) || 'Brak skróconej treści',
          date: formatDate(post.date),
          author: {
            name: post.author?.name || 'Kupmax Team'
          },
          featuredImage: post.featuredImage ? {
            sourceUrl: processPostContent(post.featuredImage.sourceUrl),
            altText: post.featuredImage.altText || post.title
          } : null,
          slug: post.slug
        }));

        return res.status(200).json({
          success: true,
          posts: formattedPosts,
          total: formattedPosts.length,
          source: 'wordpress_graphql'
        });
      }
    } catch (graphqlError) {
      console.log('⚠️ GraphQL error, falling back to sample data:', graphqlError.message);
    }

    // Fallback na przykładowe dane retro
    const samplePosts = [
      {
        id: 1,
        title: '🎮 NOWA STRONA KUPMAX ONLINE! 🎮',
        content: '<p>Witamy na nowej stronie Kupmax! Przenieśliśmy się do ery internetu i teraz możesz zamawiać nasze produkty online! 🚀</p><p>Co nowego:</p><ul><li>📦 Szybka dostawa</li><li>💳 Bezpieczne płatności</li><li>🎨 Retro design</li><li>📱 Responsywność</li></ul>',
        excerpt: 'Witamy na nowej stronie Kupmax! Przenieśliśmy się do ery internetu i teraz możesz zamawiać nasze produkty online!',
        date: '26.09.2025 12:00',
        author: { name: 'Kupmax Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-1.jpg',
          altText: 'Nowa strona Kupmax'
        },
        slug: 'nowa-strona-kupmax-online'
      },
      {
        id: 2,
        title: '🔥 PROMOCJA: ŚNIEŻKA DO KALORYFERÓW -30% 🔥',
        content: '<p>Specjalna promocja tylko przez ten tydzień! Nasza najlepsza farba do kaloryferów teraz z 30% zniżką!</p><p>📅 Promocja ważna do: 30.09.2025</p><p>🎯 Specyfikacja produktu:</p><ul><li>Pojemność: 0.75L</li><li>Kolor: biały</li><li>Trwałość: 5 lat</li><li>Nakład: 10m²/L</li></ul>',
        excerpt: 'Specjalna promocja tylko przez ten tydzień! Nasza najlepsza farba do kaloryferów teraz z 30% zniżką!',
        date: '25.09.2025 14:30',
        author: { name: 'Marketing Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-2.jpg',
          altText: 'Promocja Śnieżka'
        },
        slug: 'promocja-sniezka-kaloryfery-30'
      },
      {
        id: 3,
        title: '📱 MOBILNA APLIKACJA W BUDOWIE 📱',
        content: '<p>Pracujemy nad mobilną aplikacją Kupmax! Będzie dostępna wkrótce na iOS i Android.</p><p>Funkcje aplikacji:</p><ul><li>🛒 Szybkie zamówienia</li><li>📊 Śledzenie przesyłek</li><li>💬 Czat z obsługą</li><li>🎯 Personalizowane oferty</li></ul><p>Stay tuned! 👀</p>',
        excerpt: 'Pracujemy nad mobilną aplikacją Kupmax! Będzie dostępna wkrótce na iOS i Android.',
        date: '24.09.2025 10:15',
        author: { name: 'Dev Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-3.jpg',
          altText: 'Mobilna aplikacja'
        },
        slug: 'mobilna-aplikacja-w-budowie'
      },
      {
        id: 4,
        title: '🌟 NOWE PRODUKTY W OFERCIE 🌟',
        content: '<p>Dodaliśmy nowe produkty do naszego asortymentu! Sprawdź najnowsze narzędzia i farby.</p><p>Nowości:</p><ul><li>🔧 Profesjonalne pędzle</li><li>🎨 Farby specjalistyczne</li><li>🧰 Zestawy narzędziowe</li><li>📦 Akcesoria malarskie</li></ul>',
        excerpt: 'Dodaliśmy nowe produkty do naszego asortymentu! Sprawdź najnowsze narzędzia i farby.',
        date: '23.09.2025 16:45',
        author: { name: 'Product Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-4.jpg',
          altText: 'Nowe produkty'
        },
        slug: 'nowe-produkty-w-ofercie'
      },
      {
        id: 5,
        title: '🏆 KUPMAX WYRÓŻNIONY W RANKINGU 🏆',
        content: '<p>Z dumą informujemy, że Kupmax został wyróżniony w rankingu najlepszych sklepów z farbami i narzędziami!</p><p>📊 Wyniki rankingu:</p><ul><li>🥇 Jakość produktów: 9.8/10</li><li>🥈 Obsługa klienta: 9.6/10</li><li>🥉 Ceny: 9.4/10</li></ul>',
        excerpt: 'Z dumą informujemy, że Kupmax został wyróżniony w rankingu najlepszych sklepów z farbami i narzędziami!',
        date: '22.09.2025 09:00',
        author: { name: 'Quality Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-5.jpg',
          altText: 'Wyróżnienie Kupmax'
        },
        slug: 'kupmax-wyrozniony-w-rankingu'
      },
      {
        id: 6,
        title: '🚚 DARMOWA DOSTAWA OD 200ZŁ 🚚',
        content: '<p>Od teraz oferujemy darmową dostawę dla zamówień powyżej 200 zł! 🎉</p><p>Szczegóły promocji:</p><ul><li>📦 Darmowa dostawa kurierem</li><li>💰 Minimalna wartość: 200 zł</li><li>⏰ Czas realizacji: 1-2 dni</li><li>🌍 Dostawa w całej Polsce</li></ul>',
        excerpt: 'Od teraz oferujemy darmową dostawę dla zamówień powyżej 200 zł!',
        date: '21.09.2025 11:20',
        author: { name: 'Logistics Team' },
        featuredImage: {
          sourceUrl: '/images/retro-news-6.jpg',
          altText: 'Darmowa dostawa'
        },
        slug: 'darmowa-dostawa-od-200zl'
      }
    ];

    return res.status(200).json({
      success: true,
      posts: samplePosts.slice(0, parseInt(count)),
      total: samplePosts.length,
      source: 'sample_data'
    });

  } catch (error) {
    console.error('🚨 Retro Posts API Error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch posts',
      message: error.message
    });
  }
}

// Helper functions
function sanitizeExcerpt(content, maxLength = 150) {
  if (!content) return '';
  
  // Usuń tagi HTML
  const cleanText = content.replace(/<[^>]*>/g, '');
  
  // Skróć do maksymalnej długości
  if (cleanText.length > maxLength) {
    return cleanText.substring(0, maxLength) + '...';
  }
  
  return cleanText;
}

function formatDate(dateString) {
  if (!dateString) return 'Brak daty';
  
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateString;
  }
}

// Process post content to replace backend URLs with frontend paths
function processPostContent(content) {
  if (!content) return content;

  let processedContent = content;

  // --- Link Processing ---
  // First, find all internal shop links (absolute or relative) and rewrite them for the retro portal
  // Example: https://api.kupmax.pl/shop/my-product-slug/ -> /retro-portal?view=gallery&product=my-product-slug
  processedContent = processedContent.replace(
    /href="https?:\/\/api\.kupmax\.pl\/shop\/([a-zA-Z0-9-]+)\/?"/g,
    'href="/retro-portal?view=gallery&product=$1"'
  );

  // --- Image Processing ---
  // Find all relative /wp-content/uploads links and make them absolute
  processedContent = processedContent.replace(
    /src="\/wp-content\/uploads\//g,
    'src="https://api.kupmax.pl/wp-content/uploads/'
  );

  // --- General Link Processing ---
  // For any other absolute links, open them in a new tab
  // This regex avoids rewriting the product links we just fixed.
  processedContent = processedContent.replace(
    /href="(https?:\/\/[^\s"]+)"(?!.*\?view=gallery)/g,
    'href="$1" target="_blank" rel="noopener noreferrer"'
  );

  return processedContent;
}
