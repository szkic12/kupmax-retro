import { SessionProvider } from 'next-auth/react';
import NextApp from 'next/app';
import { DefaultSeo } from 'next-seo';

import { SiteContext, useSiteContext } from 'hooks/use-site';
import { SearchProvider } from 'hooks/use-search';

import { getSiteMetadata } from 'lib/site';
import { getRecentPosts } from 'lib/posts';
import { getCategories } from 'lib/categories';
import NextNProgress from 'nextjs-progressbar';
import { getAllMenus } from 'lib/menus';

import 'styles/globals.scss';
import 'styles/wordpress.scss';
import variables from 'styles/_variables.module.scss';

function App({ Component, pageProps: { session, ...pageProps } }) {
  const site = useSiteContext({
    metadata: pageProps.metadata,
    recentPosts: pageProps.recentPosts,
    categories: pageProps.categories,
    menus: pageProps.menus,
  });

  return (
    <SessionProvider session={session}>
      <SiteContext.Provider value={site}>
        <SearchProvider>
          <DefaultSeo
            title={pageProps.metadata?.title || 'KupMax'}
            description={pageProps.metadata?.description || 'Profesjonalne rozwiązania dla Twojego biznesu'}
            canonical={pageProps.metadata?.url || 'https://kupmax.pl'}
            openGraph={{
              type: 'website',
              locale: 'pl_PL',
              url: pageProps.metadata?.url || 'https://kupmax.pl',
              siteName: pageProps.metadata?.title || 'KupMax',
              title: pageProps.metadata?.title || 'KupMax',
              description: pageProps.metadata?.description || 'Profesjonalne rozwiązania dla Twojego biznesu',
              images: [
                {
                  url: pageProps.metadata?.ogImage || '/images/og-image.jpg',
                  width: 1200,
                  height: 630,
                  alt: pageProps.metadata?.title || 'KupMax',
                },
              ],
            }}
            twitter={{
              handle: '@kupmax',
              site: '@kupmax',
              cardType: 'summary_large_image',
            }}
          />
          <NextNProgress height={4} color={variables.progressbarColor} />
          <Component {...pageProps} />
        </SearchProvider>
      </SiteContext.Provider>
    </SessionProvider>
  );
}

App.getInitialProps = async function (appContext) {
  const appProps = await NextApp.getInitialProps(appContext);

  const { posts: recentPosts } = await getRecentPosts({
    count: 5,
    queryIncludes: 'index',
  });

  const { categories } = await getCategories({
    count: 5,
  });

  const { menus = [] } = await getAllMenus();

  return {
    ...appProps,
    metadata: await getSiteMetadata(),
    recentPosts,
    categories,
    menus,
  };
};

export default App;
