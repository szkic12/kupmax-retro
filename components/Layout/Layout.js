import { useRouter } from 'next/router';
import styles from './Layout.module.scss';

import useSite from 'hooks/use-site';

import Main from 'components/Main';
import Footer from 'components/Footer';

const Layout = ({ children, hideChrome = false }) => {
  const router = useRouter();
  const { asPath } = router;

  const { homepage, metadata = {} } = useSite();
  const { title } = metadata;

  if (!metadata.og) {
    metadata.og = {};
  }

  metadata.og.url = `${homepage}${asPath}`;

  // SEO disabled temporarily to avoid ESM interop issues with next-seo during prerender

  return (
    <div className={styles.layoutContainer}>
      {/* SEO disabled temporarily */}

      {!hideChrome && (
        <header className={styles.header}>
          <h1 className={styles.siteTitle}>{title}</h1>
        </header>
      )}

      <Main>{children}</Main>

      {!hideChrome && <Footer />}
    </div>
  );
};

export default Layout;
