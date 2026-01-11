import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import styles from '../../styles/RetroNew.module.scss';
import { useWooCommerceCart } from '../../hooks/useWooCommerceCart';

export default function ProductPage() {
  const router = useRouter();
  const { slug } = router.query;
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { addToCart } = useWooCommerceCart();

  useEffect(() => {
    if (!slug) return;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        // Próba pobrania produktu z backendu
        const response = await fetch(`/api/products/slug/${slug}`);
        
        if (response.ok) {
          const data = await response.json();
          if (data.product) {
            setProduct({
              ...data.product,
              image: data.product.images?.[0]?.src || '/images/no-product.png',
              category: data.product.categories?.[0] || 'Brak kategorii'
            });
          } else {
            setError('Produkt nie znaleziony');
          }
        } else {
          setError('Błąd podczas pobierania produktu');
        }
      } catch (err) {
        setError('Błąd połączenia z serwerem');
        console.error('Error fetching product:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className={styles.retroContainer}>
        <Head>
          <title>Ładowanie...</title>
        </Head>
        <div className={styles.modalLoading}>
          <div className={styles.terminalBox}>
            [SYSTEM] Loading product data...
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className={styles.retroContainer}>
        <Head>
          <title>Produkt nie znaleziony</title>
        </Head>
        <div className={styles.modalLoading}>
          <div className={styles.terminalBox}>
            [ERROR] {error || 'Produkt nie znaleziony'}<br/>
            [INFO] Sprawdź czy produkt istnieje w sklepie<br/>
            [ACTION] <button onClick={() => router.push('/')}>Powrót do strony głównej</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.retroContainer}>
      <Head>
        <title>{product.name} - Kupmax</title>
      </Head>
      
      <div className={styles.header}>
        <div className={styles.title}>🔥 KUPMAX SHOP 🔥</div>
        <div className={styles.subtitle}>🎮 Product Details 🎮</div>
      </div>

      <div className={styles.portalLayout}>
        <div className={styles.portalMain}>
          <div className={styles.productDetailSection}>
            <div className={styles.navigation}>
              <div className={styles.navTitle}>📦 PRODUCT DETAILS</div>
              <button 
                className={styles.toggleBtn}
                onClick={() => router.push('/retro-portal')}
              >
                ← POWRÓT DO PORTALU
              </button>
            </div>

            <div className={styles.productDetailContent}>
              <div className={styles.productDetailImage}>
                {product.image && product.image !== '/images/no-product.png' ? (
                  <Image
                    src={product.image}
                    alt={product.name}
                    width={400}
                    height={400}
                    className={styles.productDetailImg}
                  />
                ) : (
                  <div className={styles.productDetailPlaceholder}>
                    <span>📦</span>
                  </div>
                )}
              </div>

              <div className={styles.productDetailInfo}>
                <h1 className={styles.productDetailTitle}>{product.name}</h1>
                
                <div className={styles.productDetailPrice}>
                  CENA: <span className={styles.priceHighlight}>{product.price} zł</span>
                </div>

                <div className={styles.productDetailDescription}>
                  {product.description ? (
                    <div dangerouslySetInnerHTML={{ __html: product.description }} />
                  ) : (
                    <p>Brak opisu produktu</p>
                  )}
                </div>

                <div className={styles.productDetailMeta}>
                  <div className={styles.infoBox}>
                    [SYSTEM] Product ID: {product.id}<br/>
                    [INFO] Category: {product.category}<br/>
                    [STATUS] Stock: {product.stock_status === 'instock' ? 'Available' : 'Out of stock'}<br/>
                    [OK] Ready for purchase
                  </div>
                </div>

                <div className={styles.productDetailActions}>
                  <button 
                    className={styles.addToCartBtn}
                    onClick={() => {
                      // Używamy localStorage-based cart zamiast API
                      const savedCart = JSON.parse(localStorage.getItem('kupmax_cart') || '[]');
                      
                      // Sprawdź czy produkt już jest w koszyku
                      const existingItemIndex = savedCart.findIndex(item => item.id === product.id);
                      
                      if (existingItemIndex >= 0) {
                        // Aktualizuj istniejący produkt
                        savedCart[existingItemIndex].quantity += 1;
                        savedCart[existingItemIndex].subtotal = (parseFloat(product.price) * savedCart[existingItemIndex].quantity).toFixed(2);
                        savedCart[existingItemIndex].total = (parseFloat(product.price) * savedCart[existingItemIndex].quantity).toFixed(2);
                      } else {
                        // Dodaj nowy produkt
                        const newItem = {
                          id: product.id,
                          key: `cart_item_${Date.now()}`,
                          name: product.name,
                          price: product.price,
                          image: product.images?.[0]?.src || '/images/no-product.png',
                          quantity: 1,
                          subtotal: product.price,
                          total: product.price,
                          stock_quantity: product.stock_quantity
                        };
                        savedCart.push(newItem);
                      }
                      
                      // Zapisz do localStorage
                      localStorage.setItem('kupmax_cart', JSON.stringify(savedCart));
                      
                      // Retro efekty jak w product gallery
                      try {
                        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                        const oscillator = audioContext.createOscillator();
                        const gainNode = audioContext.createGain();
                        
                        oscillator.connect(gainNode);
                        gainNode.connect(audioContext.destination);
                        
                        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                        oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
                        
                        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                        
                        oscillator.start(audioContext.currentTime);
                        oscillator.stop(audioContext.currentTime + 0.2);
                      } catch {
                        // ignore
                      }
                      
                      // Retro notyfikacja jak w product gallery
                      const notification = document.createElement('div');
                      notification.style.cssText = `
                        position: fixed;
                        top: 20px;
                        right: 20px;
                        background: linear-gradient(45deg, #00FF00, #32CD32);
                        color: #000;
                        padding: 15px 25px;
                        border-radius: 10px;
                        border: 2px solid #FFFF00;
                        font-family: 'Courier New', monospace;
                        font-weight: bold;
                        z-index: 10000;
                        animation: slideIn 0.3s ease-out;
                        box-shadow: 0 0 20px #00FF00;
                      `;
                      
                      notification.innerHTML = `
                        🛒 DODANO DO KOSZYKA!<br/>
                        <small>${product.name}</small>
                      `;
                      
                      const style = document.createElement('style');
                      style.textContent = `
                        @keyframes slideIn {
                          from { transform: translateX(100%); opacity: 0; }
                          to { transform: translateX(0); opacity: 1; }
                        }
                        @keyframes slideOut {
                          from { transform: translateX(0); opacity: 1; }
                          to { transform: translateX(100%); opacity: 0; }
                        }
                      `;
                      document.head.appendChild(style);
                      
                      document.body.appendChild(notification);
                      
                      window.setTimeout(() => {
                        notification.style.animation = 'slideOut 0.3s ease-in';
                        window.setTimeout(() => {
                          document.body.removeChild(notification);
                          document.head.removeChild(style);
                        }, 300);
                      }, 3000);
                    }}
                  >
                    ▶ DODAJ DO KOSZYKA
                  </button>
                  
                  <button 
                    className={styles.backBtn}
                    onClick={() => router.push('/retro-portal')}
                  >
                    ▼ POWRÓT
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <aside className={styles.portalAside}>
          <div className={styles.cartSection}>
            <div className={styles.sectionTitle}>Quick Actions</div>
            <div style={{ display: 'grid', gap: 8 }}>
              <button className={styles.categoryBtn} onClick={() => router.push('/retro-portal')}>
                ← Retro Portal
              </button>
              <button className={styles.categoryBtn} onClick={() => window.scrollTo(0, 0)}>
                🔼 Top
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
