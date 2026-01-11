import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import Image from 'next/image';
import styles from '../styles/RetroNew.module.scss';
import { useWooCommerceCart } from '../hooks/useWooCommerceCart';
import PaymentModal from '../components/PaymentModal';
import RetroNewsCard from '../components/RetroNewsCard';
import RetroPostModal from '../components/RetroPostModal';
import Guestbook from '../components/Guestbook';
import Chatroom from '../components/Chatroom/Chatroom';
import PrivateChatroom from '../components/PrivateChatroom/PrivateChatroom';
import { CATEGORIES_CONFIG } from '../data/categories-config';
import PhotoGallery from '../components/PhotoGallery/PhotoGallery';
import Downloads from '../components/Downloads/Downloads';
import Webring from '../components/Webring/Webring';
import WebringCompact from '../components/Webring/WebringCompact';
import TetrisGame from '../components/TetrisGame/TetrisGame';
import ReactRadio from '../components/ReactRadio/ReactRadio';

const VIEWS = {
  NEWS: 'news',
  GALLERY: 'gallery',
  GUESTBOOK: 'guestbook',
  CHATROOM: 'chatroom',
  PRIVATE_CHAT: 'private_chat',
  FORUMS: 'forums',
  PHOTOS: 'photos',
  DOWNLOADS: 'downloads',
  GAMES: 'games',
  WEBRING: 'webring',
};

export default function RetroPortal() {
  const router = useRouter();
  const [view, setView] = useState(VIEWS.GALLERY);
  const [selectedProductSlug, setSelectedProductSlug] = useState(null);

  // Funkcja do zmiany widoku z aktualizacją URL
  const changeView = (newView) => {
    setView(newView);
    setSelectedProductSlug(null); // Reset produktu
    // Aktualizuj URL bez przeładowania strony
    const url = new URL(window.location.href);
    url.searchParams.set('view', newView);
    url.searchParams.delete('product'); // Usuń parametr product
    window.history.pushState({}, '', url);
  };
  
  // Product Gallery state
  const [currentTime, setCurrentTime] = useState('');
  const [visitorCount, setVisitorCount] = useState(7513);
  const [selectedCategory, setSelectedCategory] = useState('akcesoria-budowlane');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDetails, setProductDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showFullDescription, setShowFullDescription] = useState(false);
  
  // New pagination state for categories
  const [categoryProducts, setCategoryProducts] = useState({});
  const [categoryPagination, setCategoryPagination] = useState({});
  const [categoryLoading, setCategoryLoading] = useState({});
  
  // Use WooCommerce Cart hook
  const {
    cart: wooCart,
    loading: cartLoading,
    error: cartError,
    addToCart: wooAddToCart,
    removeFromCart: wooRemoveFromCart,
    updateQuantity: wooUpdateQuantity,
    clearCart,
    getTotalItems: wooGetTotalItems,
    getTotalPrice: wooGetTotalPrice,
    getSubtotalPrice,
    applyDiscount,
    discount,
    getStockInfo,
    proceedToCheckout
  } = useWooCommerceCart();

  const [showCart, setShowCart] = useState(false);
  const [manualCode, setManualCode] = useState('');
  
  // Games state
  const [discountCode, setDiscountCode] = useState(null);
  const [showDiscountModal, setShowDiscountModal] = useState(false);

  // News state
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showPostModal, setShowPostModal] = useState(false);

  // Automatically apply discount from game
  useEffect(() => {
    if (discountCode) {
      applyDiscount(discountCode);
    }
  }, [discountCode, applyDiscount]);

  // Guestbook state (usunięte - teraz używamy komponentu Guestbook)

  // Effect to lock body scroll when post modal is open
  useEffect(() => {
    if (showPostModal) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    // Cleanup function to ensure the class is removed on component unmount
    return () => {
      document.body.classList.remove('modal-open');
    };
  }, [showPostModal]);

  // Fetch products for a specific category with pagination
  const fetchCategoryProducts = async (categorySlug, page = 1) => {
    setCategoryLoading(prev => ({ ...prev, [categorySlug]: true }));
    
    try {
      const response = await fetch(`/api/products/categories?category=${categorySlug}&page=${page}&per_page=12`);
      const data = await response.json();
      
      if (data.success) {
        // Update products for this category
        setCategoryProducts(prev => ({
          ...prev,
          [categorySlug]: page === 1 
            ? data.products 
            : [...(prev[categorySlug] || []), ...data.products]
        }));
        
        // Update pagination info
        setCategoryPagination(prev => ({
          ...prev,
          [categorySlug]: data.pagination
        }));
      }
    } catch (error) {
      console.error(`Error fetching products for category ${categorySlug}:`, error);
      // Fallback - empty products
      setCategoryProducts(prev => ({
        ...prev,
        [categorySlug]: []
      }));
    } finally {
      setCategoryLoading(prev => ({ ...prev, [categorySlug]: false }));
    }
  };

  // Handle URL parameters on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const viewParam = urlParams.get('view');
    const productParam = urlParams.get('product');
    
    if (viewParam && VIEWS[viewParam.toUpperCase()]) {
      setView(VIEWS[viewParam.toUpperCase()]);
    }
    
    if (productParam) {
      setSelectedProductSlug(productParam);
    }
  }, []);

  // Auto-open product modal when product slug is set - OPTYMALIZACJA
  useEffect(() => {
    if (selectedProductSlug && view === VIEWS.GALLERY) {
      // Szybkie wyszukiwanie produktu - sprawdź wszystkie załadowane kategorie
      let targetProduct = null;
      let targetCategory = null;
      
      // Przeszukaj wszystkie załadowane kategorie
      for (const category of CATEGORIES_CONFIG) {
        const products = categoryProducts[category.slug] || [];
        const product = products.find(p => p.slug === selectedProductSlug);
        if (product) {
          targetProduct = product;
          targetCategory = category.id;
          break;
        }
      }
      
      if (targetProduct && targetCategory) {
        setSelectedCategory(targetCategory);
        // Natychmiast otwórz modal - nie czekaj
        fetchProductDetails(targetProduct.id);
      } else {
        // Jeśli produkt nie został znaleziony, załaduj pierwszą kategorię i spróbuj znaleźć
        const firstCategory = CATEGORIES_CONFIG[0];
        if (firstCategory && categoryProducts[firstCategory.slug]?.length === 0) {
          fetchCategoryProducts(firstCategory.slug, 1);
        }
      }
    }
  }, [selectedProductSlug, view, categoryProducts]);

  // Load initial products for all categories
  useEffect(() => {
    CATEGORIES_CONFIG.forEach(category => {
      fetchCategoryProducts(category.slug, 1);
    });
  }, []);

  // Load more products for a category
  const loadMoreProducts = (categorySlug) => {
    const pagination = categoryPagination[categorySlug];
    if (pagination && pagination.has_next) {
      fetchCategoryProducts(categorySlug, pagination.current_page + 1);
    }
  };

  // Get products for current category
  const getCurrentCategoryProducts = () => {
    const category = CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory);
    if (!category) return [];
    
    return categoryProducts[category.slug] || [];
  };

  // Get pagination for current category
  const getCurrentCategoryPagination = () => {
    const category = CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory);
    if (!category) return null;
    
    return categoryPagination[category.slug];
  };

  // Check if category is loading
  const isCategoryLoading = (categorySlug) => {
    return categoryLoading[categorySlug] || false;
  };


  // Time update
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString('pl-PL'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Visitor counter
  useEffect(() => {
    try {
      const key = 'retroVisitorCount';
      const current = parseInt(localStorage.getItem(key) || '7500', 10) + 1;
      localStorage.setItem(key, String(current));
      setVisitorCount(current);
    } catch {}
  }, []);

  // Helper functions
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

  const getProductIcon = (product) => {
    const name = product.name?.toLowerCase() || '';
    if (name.includes('pędzel') || name.includes('pedzel')) return '🖌️';
    if (name.includes('szczotka')) return '🧹';
    if (name.includes('wałek') || name.includes('walek')) return '🔧';
    if (name.includes('śnieżka') || name.includes('farba')) return '🎨';
    if (name.includes('zszywki')) return '📎';
    return '📦';
  };

  const truncateDescription = (description, maxLength = 100) => {
    if (!description) return 'Brak opisu produktu';
    const cleanDesc = description.replace(/<[^>]*>/g, '');
    return cleanDesc.length > maxLength 
      ? cleanDesc.substring(0, maxLength) + '...' 
      : cleanDesc;
  };

  // Retro dźwięk dodania do koszyka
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

  // Retro notyfikacja dodania do koszyka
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

  const addToCart = async (product) => {
    try {
      await wooAddToCart(product, 1);
      
      // Retro efekty!
      playRetroSound();
      showAddToCartNotification(product.name);
      
      // Automatycznie pokaż koszyk po dodaniu produktu
      setShowCart(true);
      
      // Przewiń do pełnego koszyka po krótkiej chwili (żeby koszyk się zdążył pokazać)
      setTimeout(() => {
        const cartElement = document.getElementById('retro-cart');
        if (cartElement) {
          cartElement.scrollIntoView({ 
            behavior: 'smooth', 
            block: 'center' 
          });
        }
      }, 500);
    } catch (error) {
      // Show error notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(45deg, #FF0000, #CD5C5C);
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        border: 2px solid #FFFF00;
        font-family: 'Courier New', monospace;
        font-weight: bold;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
        box-shadow: 0 0 20px #FF0000;
      `;
      
      notification.innerHTML = `
        ❌ BŁĄD!<br/>
        <small>${error.message}</small>
      `;
      
      document.body.appendChild(notification);
      
      setTimeout(() => {
        document.body.removeChild(notification);
      }, 3000);
    }
  };

  const removeFromCart = (productId) => {
    wooRemoveFromCart(productId);
  };

  const updateQuantity = (productId, newQuantity) => {
    wooUpdateQuantity(productId, newQuantity);
  };

  const getTotalItems = () => {
    return wooGetTotalItems();
  };

  const getTotalPrice = () => {
    return wooGetTotalPrice();
  };

  // Pobierz szczegóły produktu z backendu
  const fetchProductDetails = async (productId) => {
    setLoadingDetails(true);
    setSelectedProduct(productId);
    
    try {
      const response = await fetch(`/api/products/${productId}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.product) {
        setProductDetails(data.product);
      } else {
        // Fallback - użyj danych z listy produktów
        const product = products.find(p => p.id === productId);
        setProductDetails(product);
      }
    } catch (error) {
      console.error('Error fetching product details:', error);
      // Fallback - użyj danych z listy produktów
      const product = products.find(p => p.id === productId);
      setProductDetails(product);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeProductModal = () => {
    setSelectedProduct(null);
    setProductDetails(null);
    setShowFullDescription(false);
  };


  // Fetch posts when view changes to NEWS
  useEffect(() => {
    if (view === VIEWS.NEWS && posts.length === 0) {
      const fetchPosts = async () => {
        setLoadingPosts(true);
        try {
          const response = await fetch('/api/retro-posts?count=6');
          const data = await response.json();
          if (data.success && data.posts) {
            setPosts(data.posts);
          }
        } catch (error) {
          console.error('Error fetching posts:', error);
        } finally {
          setLoadingPosts(false);
        }
      };
      fetchPosts();
    }
  }, [view, posts.length]);

  // Handle show more for posts
  const handleShowMore = (post) => {
    setSelectedPost(post);
    setShowPostModal(true);
  };

  const closePostModal = () => {
    setShowPostModal(false);
    setSelectedPost(null);
  };

  // Handle game completion
  const handleGameComplete = (code) => {
    setDiscountCode(code);
    setShowDiscountModal(true);
    
    // Retro notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: linear-gradient(45deg, #ffd700, #ffed4e);
      color: #000;
      padding: 15px 25px;
      border-radius: 10px;
      border: 2px solid #ffff00;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      z-index: 10000;
      animation: slideIn 0.3s ease-out;
      box-shadow: 0 0 20px #ffd700;
    `;
    
    notification.innerHTML = `
      🎉 GRATULACJE!<br/>
      <small>Kod rabatowy: ${code}</small>
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 5000);
  };

  const closeDiscountModal = () => {
    setShowDiscountModal(false);
  };

  return (
    <>
      <Head>
        <title>Retro Portal</title>
      </Head>
      <div className={styles.retroContainer}>
        <div className={styles.header}>
          <div className={styles.title}>🔥 RETRO KUPMAX 2000 🔥</div>
          <div className={styles.subtitle}>🎮 Visitor #{visitorCount} • {currentTime} 🎮</div>
        </div>

        <div className={styles.portalLayout}>
          {/* Center content */}
          <div className={styles.portalMain}>
            {view === VIEWS.NEWS && (
              <div>
                <div className={styles.navigation}>
                  <div className={styles.navTitle}>📰 LATEST NEWS v1.0</div>
                  <div className={styles.statusBar}>
                    <span>STATUS: ONLINE</span>
                    <span>POSTS: {posts.length}</span>
                    <span>MODE: GRID</span>
                    <span>{currentTime}</span>
                    <span>VISITOR: #{visitorCount}</span>
                  </div>
                </div>

                {loadingPosts ? (
                  <div className={styles.newsGrid}>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className={styles.newsCard}>
                        <div className={`${styles.newsWindow} ${styles.glowWindow}`}>
                          <div className={styles.windowHeader}><span>NEWS.EXE</span><div className={styles.windowControls}><span></span><span></span><span></span></div></div>
                          <div className={styles.newsContent}>
                            <div className={styles.newsImageContainer}>
                              <div style={{width: 200, height: 150, background: '#2b2b2b', opacity: .6}} />
                            </div>
                            <div className={styles.newsTitle} style={{opacity: .6}}> Loading…</div>
                            <div className={styles.newsExcerpt} style={{opacity: .6}}>Fetching news content…</div>
                            <div className={styles.infoBox} style={{opacity: .6}}>[SYSTEM] Loading…</div>
                            <div className={styles.newsActions} style={{opacity: .6}}>
                              <button className={styles.moreBtn}>▶ WIĘCEJ</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={styles.newsGrid}>
                    {posts.length === 0 ? (
                      <div className={styles.cartSection}>
                        <div className={styles.sectionTitle}>No News Available</div>
                        <div className={styles.infoBox}>
                          [SYSTEM] No posts found<br/>
                          [INFO] Check back later for updates<br/>
                          [STATUS] System operational
                        </div>
                      </div>
                    ) : (
                      posts.map(post => (
                        <RetroNewsCard 
                          key={post.id} 
                          post={post} 
                          onShowMore={handleShowMore}
                        />
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {view === VIEWS.GALLERY && (
              <div>
                <div className={styles.navigation}>
                  <div className={styles.navTitle}>📦 PRODUCT GALLERY v3.0</div>
                  <div className={styles.categories}>
                    {CATEGORIES_CONFIG.map(cat => {
                      const categoryProducts = getCurrentCategoryProducts();
                      const pagination = getCurrentCategoryPagination();
                      const count = pagination?.total_products || 0;
                      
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
                  <span>ITEMS: {getCurrentCategoryProducts().length}</span>
                  <span>MODE: GRID</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>

                {isCategoryLoading(CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory)?.slug) ? (
                  <div className={styles.productsGrid}>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className={styles.productCard}>
                        <div className={`${styles.productWindow} ${styles.glowWindow}`}>
                          <div className={styles.windowHeader}><span>PRODUCT.EXE</span><div className={styles.windowControls}><span></span><span></span><span></span></div></div>
                          <div className={styles.productContent}>
                            <div className={styles.productImageContainer}>
                              <div style={{width: 200, height: 200, background: '#2b2b2b', opacity: .6}} />
                            </div>
                            <div className={styles.productName} style={{opacity: .6}}> Loading…</div>
                            <div className={styles.productDescription} style={{opacity: .6}}>Fetching product details…</div>
                            <div className={styles.infoBox} style={{opacity: .6}}>[SYSTEM] Loading…</div>
                            <div className={styles.productPrice} style={{opacity: .6}}>CREDITS: —</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className={styles.productsGrid}>
                      {getCurrentCategoryProducts().map(product => (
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
                                  />
                                ) : null}
                                <div className={styles.productIcon} style={{display: product.image && product.image !== '/images/no-product.png' ? 'none' : 'block'}}>
                                  {getProductIcon(product)}
                                </div>
                              </div>
                              <div className={styles.productName}> {product.name}</div>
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
                                <button
                                  className={styles.moreBtn}
                                  onClick={() => fetchProductDetails(product.id)}
                                >
                                  📖 WIĘCEJ
                                </button>
                              </div>
                              <div className={styles.productMeta}>
                                ID: {product.id} | STATUS: {product.stock_status?.toUpperCase() || 'AVAILABLE'} | CAT: {product.category}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Load More Button */}
                    {getCurrentCategoryPagination()?.has_next && (
                      <div className={styles.loadMoreSection}>
                        <button 
                          className={styles.loadMoreBtn}
                          onClick={() => loadMoreProducts(CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory)?.slug)}
                          disabled={isCategoryLoading(CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory)?.slug)}
                        >
                          {isCategoryLoading(CATEGORIES_CONFIG.find(cat => cat.id === selectedCategory)?.slug) 
                            ? 'LOADING...' 
                            : `▶ LOAD MORE (${getCurrentCategoryPagination().total_products - getCurrentCategoryProducts().length} remaining)`
                          }
                        </button>
                      </div>
                    )}
                  </>
                )}

                {showCart && (
                  <div id="retro-cart" className={styles.cartSection}>
                    <div className={styles.sectionTitle}>🛒 RETRO CART v1.0</div>
                    <button className={styles.toggleBtn} onClick={() => setShowCart(false)}>▼ HIDE CART</button>
                    {wooCart.length === 0 ? (
                      <div className={styles.terminalBox}>[SYSTEM] Cart is empty</div>
                    ) : (
                      <div className={styles.cartContent}>
                        <div className={styles.cartItems}>
                          {wooCart.map(item => (
                            <div key={item.key} className={styles.cartItem}>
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
                                {item.stock_quantity && (
                                  <div className={styles.stockInfo}>
                                    Dostępne: {item.stock_quantity} szt.
                                  </div>
                                )}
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
                          <div className={styles.discountForm}>
                            <input
                              type="text"
                              placeholder="Kod rabatowy..."
                              value={manualCode}
                              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                              className={styles.discountInput}
                            />
                            <button
                              onClick={() => applyDiscount(manualCode)}
                              className={styles.applyDiscountBtn}
                            >
                              Aktywuj
                            </button>
                          </div>

                          <div className={styles.summaryLine}>
                            <span>Suma częściowa:</span>
                            <span>{getSubtotalPrice().toFixed(2)} zł</span>
                          </div>
                          {discount && (
                            <div className={`${styles.summaryLine} ${styles.discountLine}`}>
                              <span>Rabat ({discount.percentage * 100}%):</span>
                              <span>-{(getSubtotalPrice() - getTotalPrice()).toFixed(2)} zł</span>
                            </div>
                          )}
                          <div className={`${styles.summaryLine} ${styles.totalLine}`}>
                            <strong>SUMA:</strong>
                            <strong>{getTotalPrice()} zł</strong>
                          </div>
                          <button 
                            className={styles.checkoutBtn}
                            onClick={() => setShowPaymentModal(true)}
                            disabled={cartLoading}
                          >
                            {cartLoading ? 'PRZETWARZANIE...' : '▶ DO KASY'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {view === VIEWS.GUESTBOOK && (
              <div className={styles.guestbookSection}>
                <div className={styles.sectionTitle}>📝 GUESTBOOK</div>
                <Guestbook 
                  title="💬 Retro Guestbook KupMax"
                  maxEntries={15}
                  showForm={true}
                  showList={true}
                />
              </div>
            )}

            {view === VIEWS.CHATROOM && (
              <div className={styles.chatroomSection}>
                <div className={styles.sectionTitle}>💬 RETRO CHATROOM v1.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: REAL-TIME</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <Chatroom />
              </div>
            )}

            {view === VIEWS.PRIVATE_CHAT && (
              <div className={styles.chatroomSection}>
                <div className={styles.sectionTitle}>🔒 PRIVATE CHATROOM v2.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: SECURE</span>
                  <span>MODE: PRIVATE</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <PrivateChatroom />
              </div>
            )}

            {view === VIEWS.FORUMS && (
              <div className={styles.forumsSection}>
                <div className={styles.sectionTitle}>💬 FORUMS v1.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: COMMUNITY</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <div className={styles.forumsContent}>
                  <div className={styles.infoBox}>
                    [SYSTEM] Forum KupMax v1.0<br/>
                    [INFO] Community discussions<br/>
                    [STATUS] Ready for posting<br/>
                    [OK] Click below to enter
                  </div>
                  <div className={styles.forumsActions}>
                    <button 
                      className={styles.addToCartBtn}
                      onClick={() => window.open('/forum', '_blank')}
                    >
                      ▶ ENTER FORUM
                    </button>
                    <button 
                      className={styles.moreBtn}
                      onClick={() => window.open('/forum/new-thread', '_blank')}
                    >
                      📝 NEW THREAD
                    </button>
                  </div>
                  <div className={styles.forumsStats}>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Categories:</span>
                      <span className={styles.statValue}>4</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Threads:</span>
                      <span className={styles.statValue}>0</span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>Posts:</span>
                      <span className={styles.statValue}>0</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {view === VIEWS.PHOTOS && (
              <div className={styles.photosSection}>
                <div className={styles.sectionTitle}>📸 PHOTO GALLERY v2.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: INFINITE SCROLL</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <PhotoGallery />
              </div>
            )}

            {view === VIEWS.DOWNLOADS && (
              <div className={styles.downloadsSection}>
                <div className={styles.sectionTitle}>📁 RETRO DOWNLOADS v1.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: FILE SHARING</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <Downloads />
              </div>
            )}

            {view === VIEWS.GAMES && (
              <div className={styles.gamesSection}>
                <div className={styles.sectionTitle}>🎮 RETRO GAMES v1.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: ARCADE</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <div className={styles.gamesContent}>
                  <div className={styles.infoBox}>
                    [SYSTEM] Retro Games Collection v1.0<br/>
                    [INFO] Play to earn discount codes<br/>
                    [STATUS] Ready for gaming<br/>
                    [OK] Select a game below
                  </div>
                  
                  <div className={styles.gameSelector}>
                    <div className={styles.gameCard}>
                      <div className={styles.gameWindow}>
                        <div className={styles.windowHeader}>
                          <span>TETRIS.EXE</span>
                          <div className={styles.windowControls}>
                            <span>_</span>
                            <span>□</span>
                            <span>×</span>
                          </div>
                        </div>
                        <div className={styles.gameContent}>
                          <div className={styles.gamePreview}>
                            <div className={styles.tetrisPreview}>
                              {Array.from({ length: 4 }).map((_, y) => (
                                <div key={y} className={styles.previewRow}>
                                  {Array.from({ length: 4 }).map((_, x) => (
                                    <div 
                                      key={x} 
                                      className={styles.previewCell}
                                      style={{
                                        backgroundColor: x === 1 && y === 1 ? '#00FFFF' : 
                                                         x === 2 && y === 1 ? '#00FFFF' : 
                                                         x === 3 && y === 1 ? '#00FFFF' : '#1a1a1a'
                                      }}
                                    />
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className={styles.gameInfo}>
                            <div className={styles.gameTitle}>PENTOMINO TETRIS</div>
                            <div className={styles.gameDescription}>
                              Piekielnie trudna wersja Tetrisa z 12 unikalnymi, 5-blokowymi klockami!<br/>
                              Ukończ linie, aby zdobywać punkty i wspinać się po rankingu.
                            </div>
                                                          <div className={styles.gameStats}>
                                                            <div className={styles.stat}>🎯 Cel: 1000 punktów</div>
                                                            <div className={styles.stat}>🎁 Nagroda: 30% rabatu</div>
                                                            <div className={styles.stat}>⭐ Poziom: Bardzo Trudny</div>
                                                          </div>                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className={styles.gameArea}>
                    <TetrisGame onGameComplete={handleGameComplete} />
                  </div>
                </div>
              </div>
            )}

            {view === VIEWS.WEBRING && (
              <div className={styles.webringSection}>
                <div className={styles.sectionTitle}>🎮 RETRO WEBRING v1.0</div>
                <div className={styles.statusBar}>
                  <span>STATUS: ONLINE</span>
                  <span>MODE: CIRCULAR NAVIGATION</span>
                  <span>{currentTime}</span>
                  <span>VISITOR: #{visitorCount}</span>
                </div>
                <div className={styles.webringContent}>
                  <div className={styles.infoBox}>
                    [SYSTEM] Retro Webring v1.0<br/>
                    [INFO] Circular navigation between retro sites<br/>
                    [STATUS] Ready for exploration<br/>
                    [OK] Click below to explore
                  </div>
                  <div className={styles.webringActions}>
                    <button 
                      className={styles.addToCartBtn}
                      onClick={() => window.open('/webring', '_blank')}
                    >
                      ▶ EXPLORE WEBRING
                    </button>
                    <button 
                      className={styles.moreBtn}
                      onClick={() => window.open('/webring', '_blank')}
                    >
                      📋 ALL SITES
                    </button>
                  </div>
                  <div className={styles.webringComponent}>
                    <Webring currentUrl="https://api.kupmax.pl/" variant="full" />
                  </div>
                </div>
              </div>
            )}

            {view !== VIEWS.NEWS && view !== VIEWS.GALLERY && view !== VIEWS.GUESTBOOK && view !== VIEWS.CHATROOM && view !== VIEWS.PRIVATE_CHAT && view !== VIEWS.FORUMS && view !== VIEWS.PHOTOS && view !== VIEWS.DOWNLOADS && view !== VIEWS.GAMES && view !== VIEWS.WEBRING && (
              <div className={styles.cartSection}>
                <div className={styles.sectionTitle}>Section: {view}</div>
                <div className={styles.infoBox}>W budowie…</div>
              </div>
            )}
          </div>

          {/* Right menu and friends */}
          <aside className={styles.portalAside}>
            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>Menu</div>
              <div style={{ display: 'grid', gap: 8 }}>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.NEWS)}>Latest News</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.GALLERY)}>Product Gallery</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.GUESTBOOK)}>Guestbook</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.CHATROOM)}>Chatroom</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.PRIVATE_CHAT)}>🔒 Private Chat</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.FORUMS)}>Forums</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.PHOTOS)}>Photo Gallery</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.DOWNLOADS)}>Downloads</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.GAMES)}>🎮 Games</button>
                <button className={styles.categoryBtn} onClick={() => changeView(VIEWS.WEBRING)}>🎮 Webring</button>
              </div>
            </div>

            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>🛒 Shopping Cart</div>
              <div style={{ display: 'grid', gap: 8 }}>
                <button 
                  className={styles.categoryBtn} 
                  onClick={() => {
                    setShowCart(!showCart);
                    // Przewiń do koszyka po kliknięciu
                    setTimeout(() => {
                      const cartElement = document.getElementById('retro-cart');
                      if (cartElement) {
                        cartElement.scrollIntoView({ 
                          behavior: 'smooth', 
                          block: 'center' 
                        });
                      }
                    }, showCart ? 0 : 300); // Jeśli ukrywamy koszyk - od razu, jeśli pokazujemy - z opóźnieniem
                  }}
                  style={{ 
                    backgroundColor: showCart ? '#4CAF50' : '#333',
                    color: showCart ? '#000' : '#fff'
                  }}
                >
                  {showCart ? '▼ Hide Cart' : '▶ Show Cart'} ({getTotalItems()})
                </button>
                {wooCart.length > 0 && (
                  <div className={styles.terminalBox} style={{ fontSize: '10px', padding: '4px' }}>
                    Total: {getTotalPrice()} zł<br/>
                    Items: {getTotalItems()}
                  </div>
                )}
              </div>
            </div>

            <div className={styles.cartSection}>
              <div className={styles.sectionTitle} style={{ textAlign: 'center' }}>Friends</div>
              <div style={{ display: 'grid', gap: 6 }}>
                <div className={styles.guestbookItem} style={{ padding: '6px', fontSize: '10px' }}>
                  <div className={styles.guestbookHeader} style={{ fontSize: '10px' }}><strong>🤖 ChatGPT</strong></div>
                  <div className={styles.guestbookMessage} style={{ fontSize: '9px', textAlign: 'center' }}>AI Assistant</div>
                </div>
                <div className={styles.guestbookItem} style={{ padding: '6px', fontSize: '10px' }}>
                  <div className={styles.guestbookHeader} style={{ fontSize: '10px' }}><strong>⚡ Claude</strong></div>
                  <div className={styles.guestbookMessage} style={{ fontSize: '9px', textAlign: 'center' }}>AI Assistant</div>
                </div>
                <div className={styles.guestbookItem} style={{ padding: '6px', fontSize: '10px' }}>
                  <div className={styles.guestbookHeader} style={{ fontSize: '10px' }}><strong>💎 Gemini</strong></div>
                  <div className={styles.guestbookMessage} style={{ fontSize: '9px', textAlign: 'center' }}>AI Assistant</div>
                </div>
                <div className={styles.guestbookItem} style={{ padding: '6px', fontSize: '10px' }}>
                  <div className={styles.guestbookHeader} style={{ fontSize: '10px' }}><strong>🧠 DeepSeek</strong></div>
                  <div className={styles.guestbookMessage} style={{ fontSize: '9px', textAlign: 'center' }}>AI Assistant</div>
                </div>
              </div>
            </div>

            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>Webring</div>
              <div className={styles.webringSidebar}>
                <WebringCompact currentUrl="https://api.kupmax.pl" />
              </div>
            </div>

            <div className={styles.cartSection}>
              <ReactRadio />
            </div>
          </aside>
        </div>
      </div>

      {/* Retro Product Modal */}
      {selectedProduct && (
        <div className={styles.modalOverlay} onClick={closeProductModal}>
          <div className={styles.modalWindow} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span>PRODUCT_INFO.EXE</span>
              <div className={styles.modalControls}>
                <span>_</span>
                <span>□</span>
                <span onClick={closeProductModal}>×</span>
              </div>
            </div>
            <div className={styles.modalContent}>
              {loadingDetails ? (
                <div className={styles.modalLoading}>
                  <div className={styles.terminalBox}>[SYSTEM] Loading product details...</div>
                </div>
              ) : productDetails ? (
                <>
                  <div className={styles.modalProductImage}>
                    {productDetails.image && productDetails.image !== '/images/no-product.png' ? (
                      <Image
                        src={productDetails.image}
                        alt={productDetails.name}
                        width={200}
                        height={200}
                        className={styles.modalImage}
                      />
                    ) : (
                      <div className={styles.modalIcon}>{getProductIcon(productDetails)}</div>
                    )}
                  </div>
                  <div className={styles.modalProductName}>{productDetails.name}</div>
                  <div className={styles.modalProductDescription}>
                    {productDetails.short_description ? productDetails.short_description.replace(/<[^>]*>/g, '') : 'Brak krótkiego opisu produktu.'}
                  </div>

                  {/* Full Description Toggle */}
                  {!showFullDescription && productDetails.description && (
                    <button onClick={() => setShowFullDescription(true)} className={styles.readMoreBtn}>
                      Czytaj więcej...
                    </button>
                  )}

                  {showFullDescription && (
                    <div className={styles.modalFullDescription}>
                      <div dangerouslySetInnerHTML={{ __html: productDetails.description }} />
                      <button onClick={() => setShowFullDescription(false)} className={styles.readMoreBtn}>
                        Ukryj
                      </button>
                    </div>
                  )}

                  <div className={styles.modalProductInfo}>
                    <div className={styles.infoBox}>
                      [SYSTEM] Product ID: {productDetails.id}<br/>
                      [INFO] Category: {productDetails.category}<br/>
                      [STATUS] Stock: {productDetails.stock_status === 'instock' ? 'Available' : 'Out of stock'}<br/>
                      [PRICE] {productDetails.price} zł<br/>
                      [OK] Ready for purchase
                    </div>
                  </div>
                  <div className={styles.modalActions}>
                    <button 
                      className={styles.modalAddToCartBtn}
                      onClick={() => {
                        addToCart(productDetails);
                        closeProductModal();
                      }}
                    >
                      ▶ ADD TO CART
                    </button>
                    <button 
                      className={styles.modalCloseBtn}
                      onClick={closeProductModal}
                    >
                      ▼ CLOSE
                    </button>
                  </div>
                </>
              ) : (
                <div className={styles.terminalBox}>[ERROR] Failed to load product details</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Retro Post Modal */}
      {showPostModal && (
        <RetroPostModal
          post={selectedPost}
          isOpen={showPostModal}
          onClose={closePostModal}
        />
      )}

      {/* Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          cart={wooCart}
          total={getTotalPrice()}
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={(orderData) => {
            setShowPaymentModal(false);
            // Show success notification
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
              ✅ ZAMÓWIENIE ZŁOŻONE!<br/>
              <small>Numer zamówienia: ${orderData.order.number}</small>
            `;
            
            document.body.appendChild(notification);
            
            setTimeout(() => {
              document.body.removeChild(notification);
            }, 5000);
            
            // Clear cart after successful order
            clearCart();
            setShowCart(false);
          }}
        />
      )}

      {/* Discount Code Modal */}
      {showDiscountModal && (
        <div className={styles.modalOverlay} onClick={closeDiscountModal}>
          <div className={styles.modalWindow} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <span>DISCOUNT_CODE.EXE</span>
              <div className={styles.modalControls}>
                <span>_</span>
                <span>□</span>
                <span onClick={closeDiscountModal}>×</span>
              </div>
            </div>
            <div className={styles.modalContent}>
              <div className={styles.discountSuccess}>
                <div className={styles.successIcon}>🎉</div>
                <div className={styles.successTitle}>GRATULACJE!</div>
                <div className={styles.successMessage}>
                  Ukończyłeś grę i zdobyłeś kod rabatowy!
                </div>
                <div className={styles.discountCode}>
                  {discountCode}
                </div>
                <div className={styles.discountInfo}>
                  Kod rabatowy: <strong>30% zniżki</strong><br/>
                  Ważny przez: <strong>30 dni</strong><br/>
                  Użyj podczas zakupów w sklepie
                </div>
                <div className={styles.discountActions}>
                  <button 
                    className={styles.addToCartBtn}
                    onClick={() => {
                      window.open('/shop', '_blank');
                      closeDiscountModal();
                    }}
                  >
                    ▶ PRZEJDŹ DO SKLEPU
                  </button>
                  <button 
                    className={styles.moreBtn}
                    onClick={closeDiscountModal}
                  >
                    ▼ ZAMKNIJ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
