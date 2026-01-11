import { useState, useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import styles from '../styles/RetroNew.module.scss';

export default function RetroNew() {
  const [currentTime, setCurrentTime] = useState('');
  const [visitorCount, setVisitorCount] = useState(7513);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [guestbookEntries, setGuestbookEntries] = useState([]);
  const [guestbookLoading, setGuestbookLoading] = useState(false);
  const [newEntry, setNewEntry] = useState({ name: '', message: '' });
  const [showGuestbook, setShowGuestbook] = useState(false);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch('/api/products?per_page=12');
        const data = await response.json();
        if (data.products) {
          setProducts(data.products.slice(0, 12));
        }
      } catch {
        setProducts([
          { id: 1, name: 'ŚNIEŻKA DO KALORYFERÓW 0,75L', price: '32', category: 'farby', image: '/images/no-product.png', description: 'Wysokiej jakości farba do kaloryferów', stock_status: 'instock' },
          { id: 2, name: 'PĘDZEL ANGIELSKI 31.3', price: '16', category: 'narzedzia', image: '/images/no-product.png', description: 'Profesjonalny pędzel do malowania', stock_status: 'instock' }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    const fetchGuestbookEntries = async () => {
      try {
        const response = await fetch('/api/guestbook/entries');
        const data = await response.json();
        if (data.success && data.entries) {
          setGuestbookEntries(data.entries);
        }
      } catch {
        setGuestbookEntries([
          { id: 1, name: 'Retro_Fan_2000', message: 'Wow! Ta strona to prawdziwy powrót do przeszłości! 🔥', date: '14.09.2025' },
          { id: 2, name: 'WebMaster_PL', message: 'Najlepszy retro design jaki widziałem! Respect!', date: '14.09.2025' },
          { id: 3, name: 'Nostalgik', message: 'Przypomina mi czasy dial-up i pierwszych stron WWW ❤️', date: '14.09.2025' }
        ]);
      }
    };

    fetchGuestbookEntries();
  }, []);

  const getProductCategory = (product) => {
    const categoryName = product.category?.toLowerCase() || '';
    if (categoryName.includes('narzędzi') || categoryName.includes('akcesoria') || categoryName.includes('ręczne')) {
      return 'narzedzia';
    }
    if (categoryName.includes('farb') || categoryName.includes('lakier') || categoryName.includes('malars')) {
      return 'farby';
    }
    return 'inne';
  };

  const categorizedProducts = products.map(product => ({
    ...product,
    retroCategory: getProductCategory(product)
  }));

  const categories = [
    { id: 'all', name: 'ALL ITEMS', icon: '🌟' },
    { id: 'farby', name: 'FARBY', icon: '🎨' },
    { id: 'narzedzia', name: 'NARZĘDZIA', icon: '🔧' },
    { id: 'inne', name: 'INNE', icon: '📦' }
  ];

  const filteredProducts = selectedCategory === 'all' 
    ? categorizedProducts 
    : categorizedProducts.filter(p => p.retroCategory === selectedCategory);

  const playRetroSound = () => {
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
  };

  const showAddToCartNotification = (productName) => {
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
      <small>${productName}</small>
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
  };

  const addToCart = (product) => {
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prevCart, { ...product, quantity: 1 }];
      }
    });
    
    playRetroSound();
    showAddToCartNotification(product.name);
  };

  const removeFromCart = (productId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId);
    } else {
      setCart(prevCart =>
        prevCart.map(item =>
          item.id === productId
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    }
  };

  const getTotalItems = () => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalPrice = () => {
    return cart.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0).toFixed(2);
  };

  const truncateDescription = (description, maxLength = 100) => {
    if (!description) return 'Brak opisu produktu';
    const cleanDesc = description.replace(/<[^>]*>/g, '');
    return cleanDesc.length > maxLength 
      ? cleanDesc.substring(0, maxLength) + '...' 
      : cleanDesc;
  };

  const getProductIcon = (product) => {
    const name = product.name?.toLowerCase() || '';
    if (name.includes('pędzel') || name.includes('pedzel')) return '🖌️';
    if (name.includes('szczotka')) return '🧹';
    if (name.includes('wałek') || name.includes('walek')) return '🔧';
    if (name.includes('śnieżka') || name.includes('farba')) return '🎨';
    if (name.includes('zszywki')) return '📎';
    return '📦';
  };

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString('pl-PL'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // simple visitor counter (per-browser) using localStorage
  useEffect(() => {
    try {
      const key = 'retroVisitorCount';
      const current = parseInt(localStorage.getItem(key) || '7500', 10) + 1;
      localStorage.setItem(key, String(current));
      setVisitorCount(current);
    } catch {}
  }, []);

  const addGuestbookEntry = async () => {
    if (newEntry.name && newEntry.message) {
      setGuestbookLoading(true);
      try {
        const response = await fetch('/api/guestbook/entries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: newEntry.name,
            message: newEntry.message
          })
        });

        const data = await response.json();

        if (data.success) {
          setGuestbookEntries(prev => [data.entry, ...prev]);
          setNewEntry({ name: '', message: '' });
        } else {
          window.alert('Błąd: ' + (data.error || 'Nie udało się dodać wpisu'));
        }
      } catch {
        window.alert('Błąd połączenia. Spróbuj ponownie.');
      } finally {
        setGuestbookLoading(false);
      }
    }
  };

  return (
    <>
      <Head>
        <title>🔥 RETRO KUPMAX 2000 🔥 - Najlepszy sklep w sieci!</title>
        <meta name="description" content="Witaj w retro sklepie KupMax! Najlepsze produkty w stylu Y2K!" />
      </Head>

      <div className={styles.retroContainer}>
        <div className={styles.header}>
          <div className={styles.title}>
            🔥 RETRO KUPMAX 2000 🔥
          </div>
          <div className={styles.subtitle}>
            🎮 Visitor #{visitorCount} • {currentTime} 🎮
          </div>
          <div className={styles.cartInfo}>
            <button 
              className={styles.cartButton}
              onClick={() => setShowCart(!showCart)}
            >
              🛒 CART ({getTotalItems()}) - {getTotalPrice()} zł
            </button>
          </div>
        </div>

        <div className={styles.navigation}>
          <div className={styles.navTitle}>📦 PRODUCT GALLERY v2.0</div>
          <div className={styles.categories}>
            {categories.map(cat => {
              const count = cat.id === 'all' 
                ? categorizedProducts.length 
                : categorizedProducts.filter(p => p.retroCategory === cat.id).length;
              
              return (
                <button
                  key={cat.id}
                  className={`${styles.categoryBtn} ${selectedCategory === cat.id ? styles.active : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.icon} {cat.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.statusBar}>
          <span>STATUS: ONLINE</span>
          <span>ITEMS: {filteredProducts.length}</span>
          <span>MODE: GRID</span>
          <span>{currentTime}</span>
          <span>VISITOR: #{visitorCount}</span>
        </div>

        {loading ? (
          <div className={styles.productsGrid}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.productCard}>
                <div className={`${styles.productWindow} ${styles.glowWindow}`}>
                  <div className={styles.windowHeader}><span>PRODUCT.EXE</span><div className={styles.windowControls}><span></span><span></span><span></span></div></div>
                  <div className={styles.productContent}>
                    <div className={styles.productImageContainer}>
                      <div style={{width: 200, height: 200, background: '#2b2b2b', opacity: .6}} />
                    </div>
                    <div className={styles.productName} style={{opacity: .6}}>&gt; Loading…</div>
                    <div className={styles.productDescription} style={{opacity: .6}}>Fetching product details…</div>
                    <div className={styles.infoBox} style={{opacity: .6}}>[SYSTEM] Loading…</div>
                    <div className={styles.productPrice} style={{opacity: .6}}>CREDITS: —</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.productsGrid}>
            {filteredProducts.map(product => (
              <div key={product.id} className={styles.productCard}>
                <div className={styles.productWindow}>
                  <div className={styles.windowHeader}>
                    <span>PRODUCT.EXE</span>
                    <div className={styles.windowControls}>
                      <span>_</span>
                      <span>□</span>
                      <span>×</span>
                    </div>
                  </div>
                  <div className={styles.productContent}>
                    <div className={styles.productImageContainer}>
                      {product.image && product.image !== '/images/no-product.png' ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          width={200}
                          height={200}
                          className={styles.productImage}
                          sizes="(max-width: 600px) 140px, (max-width: 900px) 170px, 200px"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'block';
                          }}
                        />
                      ) : null}
                      <div className={styles.productIcon} style={{display: product.image && product.image !== '/images/no-product.png' ? 'none' : 'block'}}>
                        {getProductIcon(product)}
                      </div>
                    </div>
                    <div className={styles.productName}>&gt; {product.name}</div>
                    <div className={styles.productDescription}>
                      {truncateDescription(product.description)}
                    </div>
                    <div className={styles.productInfo}>
                      <div className={styles.infoBox}>
                        [SYSTEM] Product authenticated<br/>
                        [INFO] Compatibility: 100%<br/>
                        [STATUS] Quality: PREMIUM<br/>
                        [STOCK] {product.stock_status === 'instock' ? 'Available' : 'Out of stock'}<br/>
                        [OK] Ready for purchase
                      </div>
                    </div>
                    <div className={styles.productPrice}>
                      CREDITS: <span className={styles.price}>{product.price} zł</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button 
                        className={styles.addToCartBtn}
                        onClick={() => addToCart(product)}
                      >
                        ▶ ADD TO CART
                      </button>
                      <a
                        className={styles.moreBtn}
                        href={`https://api.kupmax.pl/produkt/${product.slug || product.id}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        📖 WIĘCEJ
                      </a>
                    </div>
                    <div className={styles.productMeta}>
                      ID: {product.id} | STATUS: {product.stock_status?.toUpperCase() || 'AVAILABLE'} | CAT: {product.category}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {showCart && (
          <div className={styles.cartSection}>
            <div className={styles.sectionTitle}>
              🛒 RETRO CART v1.0
            </div>
            <button 
              className={styles.toggleBtn}
              onClick={() => setShowCart(false)}
            >
              ▼ HIDE CART
            </button>

            {cart.length === 0 ? (
              <div className={styles.emptyCart}>
                <div className={styles.terminalBox}>
                  [SYSTEM] Cart is empty<br/>
                  [INFO] Add some products to continue<br/>
                  [STATUS] Ready for shopping
                </div>
              </div>
            ) : (
              <div className={styles.cartContent}>
                <div className={styles.cartItems}>
                  {cart.map(item => (
                    <div key={item.id} className={styles.cartItem}>
                      <div className={styles.cartItemImage}>
                        {item.image && item.image !== '/images/no-product.png' ? (
                          <Image src={item.image} alt={item.name} width={60} height={48} />
                        ) : (
                          <span>{getProductIcon(item)}</span>
                        )}
                      </div>
                      <div className={styles.cartItemInfo}>
                        <div className={styles.cartItemName}>{item.name}</div>
                        <div className={styles.cartItemPrice}>{item.price} zł</div>
                      </div>
                      <div className={styles.cartItemControls}>
                        <button onClick={() => updateQuantity(item.id, item.quantity - 1)}>-</button>
                        <input type="number" min="1" value={item.quantity} onChange={(e) => updateQuantity(item.id, parseInt(e.target.value || '1', 10))} />
                        <button onClick={() => updateQuantity(item.id, item.quantity + 1)}>+</button>
                        <button onClick={() => removeFromCart(item.id)}>×</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className={styles.cartSummary}>
                  <div className={styles.summaryLine}>ITEMS: {getTotalItems()}</div>
                  <div className={styles.summaryLine}>TOTAL: {getTotalPrice()} zł</div>
                  <button className={styles.checkoutBtn}>▶ PROCEED TO CHECKOUT</button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className={styles.guestbookSection}>
          <div className={styles.sectionTitle}>📝 GUESTBOOK</div>
          <button className={styles.toggleBtn} onClick={() => setShowGuestbook(!showGuestbook)}>
            {showGuestbook ? '▼ HIDE GUESTBOOK' : '▶ SHOW GUESTBOOK'}
          </button>
          {showGuestbook && (
            <div className={styles.guestbookContent}>
              <div className={styles.guestbookForm}>
                <input value={newEntry.name} placeholder="Your nickname" onChange={(e) => setNewEntry(v => ({ ...v, name: e.target.value }))} />
                <textarea value={newEntry.message} placeholder="Your message" onChange={(e) => setNewEntry(v => ({ ...v, message: e.target.value }))} />
                <button disabled={guestbookLoading} onClick={addGuestbookEntry}>{guestbookLoading ? 'Sending…' : 'Add entry'}</button>
              </div>
              <div className={styles.guestbookList}>
                {guestbookEntries.length === 0 ? (
                  <div className={styles.terminalBox}>No entries yet. Be first!</div>
                ) : (
                  guestbookEntries.map((e) => (
                    <div key={e.id} className={styles.guestbookItem}>
                      <div className={styles.guestbookHeader}><strong>{e.name || e.nickname}</strong> <span>{e.date || ''}</span></div>
                      <div className={styles.guestbookMessage}>{e.message}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}