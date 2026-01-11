import { getApolloClient } from 'lib/apollo-client';
import { OFFLINE_SITE_DATA } from './site-offline';

import { decodeHtmlEntities, removeExtraSpaces } from 'lib/util';

import { QUERY_SITE_DATA, QUERY_SEO_DATA } from 'data/site';

/**
 * getSiteMetadata - z obsługą błędów
 */

export async function getSiteMetadata() {
  const apolloClient = getApolloClient();

  try {
    const siteData = await apolloClient.query({
      query: QUERY_SITE_DATA,
    });

    const { generalSettings } = siteData?.data || {};
    let { title, description, language } = generalSettings;

    const settings = {
      title,
      siteTitle: title,
      description,
    };

    // Obsługa języka
    if (!language || language === '') {
      settings.language = 'pl';
    } else {
      settings.language = language.split('_')[0];
    }

    // Jeśli SEO plugin jest włączony
    if (process.env.WORDPRESS_PLUGIN_SEO === 'true') {
      try {
        const seoData = await apolloClient.query({
          query: QUERY_SEO_DATA,
        });

        const { webmaster, social } = seoData?.data?.seo || {};

        if (social) {
          settings.social = {};
          Object.keys(social).forEach((key) => {
            const { url } = social[key];
            if (!url || key === '__typename') return;
            settings.social[key] = url;
          });
        }

        if (webmaster) {
          settings.webmaster = {};
          Object.keys(webmaster).forEach((key) => {
            if (!webmaster[key] || key === '__typename') return;
            settings.webmaster[key] = webmaster[key];
          });
        }

        if (social?.twitter) {
          settings.twitter = {
            username: social.twitter.username,
            cardType: social.twitter.cardType,
          };
          settings.social.twitter = {
            url: `https://twitter.com/${settings.twitter.username}`,
          };
        }
      } catch (e) {
        console.log(`[site][getSiteMetadata] SEO plugin error: ${e.message}`);
        // Kontynuuj bez SEO danych
      }
    }

    settings.title = decodeHtmlEntities(settings.title);
    return settings;

  } catch (error) {
    console.error('[site][getSiteMetadata] GraphQL Error:', error.message);
    console.log('[site][getSiteMetadata] Using offline data');
    return OFFLINE_SITE_DATA.metadata;
  }
}

/**
 * getRecentPosts - z obsługą błędów
 */

export async function getRecentPosts({ count = 5, queryIncludes = 'index' } = {}) {
  const apolloClient = getApolloClient();

  try {
    const query = `
      query RecentPosts($count: Int!) {
        posts(first: $count) {
          edges {
            node {
              id
              title
              slug
              date
              excerpt
            }
          }
        }
      }
    `;

    const data = await apolloClient.query({
      query,
      variables: { count: parseInt(count) },
    });

    const posts = data?.data?.posts?.edges?.map(edge => edge.node) || [];
    return { posts };

  } catch (error) {
    console.error('[site][getRecentPosts] GraphQL Error:', error.message);
    return { posts: OFFLINE_SITE_DATA.recentPosts };
  }
}

/**
 * getCategories - z obsługą błędów
 */

export async function getCategories({ count = 5 } = {}) {
  const apolloClient = getApolloClient();

  try {
    const query = `
      query Categories($count: Int!) {
        categories(first: $count) {
          edges {
            node {
              id
              name
              slug
            }
          }
        }
      }
    `;

    const data = await apolloClient.query({
      query,
      variables: { count: parseInt(count) },
    });

    const categories = data?.data?.categories?.edges?.map(edge => edge.node) || [];
    return { categories };

  } catch (error) {
    console.error('[site][getCategories] GraphQL Error:', error.message);
    return { categories: OFFLINE_SITE_DATA.categories };
  }
}

/**
 * getAllMenus - z obsługą błędów
 */

export async function getAllMenus() {
  try {
    // Proste menu offline
    return { menus: OFFLINE_SITE_DATA.menus };
  } catch (error) {
    console.error('[site][getAllMenus] Error:', error.message);
    return { menus: OFFLINE_SITE_DATA.menus };
  }
}

// Eksportujemy oryginalne funkcje dla kompatybilności
export { constructPageMetadata, helmetSettingsFromMetadata } from './site';
