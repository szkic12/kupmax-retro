import { useState, useEffect } from 'react';
import Layout from 'components/Layout';
import Link from 'next/link';
import styles from 'styles/pages/RetroGallery.module.scss';
import { useProducts, useCategories } from 'hooks/useWooCommerce';

export default function RetroGallery() {
  const [currentTime, setCurrentTime] = useState('');
  const [visitorCount] = useState(Math.floor(Math.random() * 9999) + 1000);
  
  // Test API connection
  const { products, loading: productsLoading, error: productsError } = useProducts(1);
  const { categories, loading: categoriesLoading, error: categoriesError } = useCategories();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString());
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Layout>
      <div className={styles.retroContainer}>
        {/* Header w stylu Y2K */}
        <div className={styles.header}>
          <div className={styles.flame}>🔥</div>
          <h1 className={styles.title}>
            ★ ╠ RETRO GALLERY 2000 ╣ ★
          </h1>
          <div className={styles.flame}>🔥</div>
        </div>

        {/* Licznik odwiedzin - bez problematycznego GIF */}
        <div className={styles.counter}>
          <span className={styles.counterText}>
            🎮 Visitor #{visitorCount} • {currentTime} 🎮
          </span>
        </div>

        {/* API TEST SECTION */}
        <div className={styles.apiTest}>
          <h3 className={styles.apiTitle}>🛒 SKLEP TEST CONNECTION 🛒</h3>
          
          {/* Categories Test */}
          <div className={styles.testSection}>
            <h4>📂 CATEGORIES:</h4>
            {categoriesLoading && <p className={styles.loading}>⏳ Loading categories...</p>}
            {categoriesError && <p className={styles.error}>❌ Error: {categoriesError}</p>}
            {categories.length > 0 && (
              <div className={styles.categoriesList}>
                {categories.slice(0, 5).map(cat => (
                  <span key={cat.id} className={styles.categoryTag}>
                    {cat.name} ({cat.count})
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Products Test */}
          <div className={styles.testSection}>
            <h4>📦 PRODUCTS:</h4>
            {productsLoading && <p className={styles.loading}>⏳ Loading products...</p>}
            {productsError && <p className={styles.error}>❌ Error: {productsError}</p>}
            {products.length > 0 && (
              <div className={styles.productsList}>
                {products.slice(0, 3).map(product => (
                  <div key={product.id} className={styles.productPreview}>
                    <img 
                      src={product.image} 
                      alt={product.name} 
                      style={{width: '50px', height: '50px'}}
                      onError={(e) => {
                        e.target.src = '/images/no-product.png';
                      }}
                    />
                    <span>{product.name} - {product.price}zł</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Główna tabela - uproszczona */}
        <div className={styles.mainContent}>
          <div className={styles.sidebar}>
            <h3 className={styles.sidebarTitle}>📁 NAVIGATION</h3>
            <ul className={styles.navList}>
              <li><Link href="/">🏠 HOME</Link></li>
              <li><Link href="/modern-video">🎥 VIDEO ZONE</Link></li>
              <li><Link href="/future-3d">🎮 3D WORLD</Link></li>
              <li><Link href="/character-world">👤 CHARACTERS</Link></li>
            </ul>

            <div className={styles.guestbook}>
              <h4>📝 GUESTBOOK</h4>
              <div className={styles.guestEntry}>
                <strong>xXx_CoolGuy_xXx:</strong><br />
                "OMG this site is sooo cool! 😎"
              </div>
              <div className={styles.guestEntry}>
                <strong>AngelGirl2000:</strong><br />
                "Love the retro vibes! ✨💖"
              </div>
            </div>

            <div className={styles.awards}>
              <h4>🏆 AWARDS</h4>
              <div className={styles.awardText}>🥇 Best Retro Site 2024</div>
              <div className={styles.awardText}>🎨 Cool Design Award</div>
            </div>
          </div>

          <div className={styles.content}>
            <div className={styles.welcomeMessage}>
              <h2 className={styles.rainbow}>
                WELCOME TO KUPMAX RETRO GALLERY!!!
              </h2>
              <p className={styles.description}>
                🚧 This awesome site is under construction! 🚧<br />
                Check out our products and don't forget to sign the guestbook!
              </p>
            </div>
          </div>
        </div>

        {/* Footer - bez problematycznych GIFów */}
        <div className={styles.footer}>
          <div className={styles.construction}>
            <span>🚧</span>
            <span>This site is under construction!</span>
            <span>🚧</span>
          </div>
          <div className={styles.copyright}>
            © 2000-2024 - Made with ❤️ and lots of ✨ retro magic ✨
          </div>
        </div>
      </div>
    </Layout>
  );
}
