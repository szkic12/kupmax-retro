import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import Link from 'next/link';
import styles from '../styles/RetroNew.module.scss';

export default function RetroThankYou() {
  const router = useRouter();
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState('');
  const [visitorCount, setVisitorCount] = useState(7513);
  const [showConfetti, setShowConfetti] = useState(true);

  // Pobierz dane zamówienia z localStorage lub query params
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString('pl-PL'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    
    // Visitor counter
    try {
      const key = 'retroVisitorCount';
      const current = parseInt(localStorage.getItem(key) || '7500', 10) + 1;
      localStorage.setItem(key, String(current));
      setVisitorCount(current);
    } catch {}

    // Pobierz dane zamówienia
    const savedOrder = localStorage.getItem('retroLastOrder');
    if (savedOrder) {
      try {
        setOrderData(JSON.parse(savedOrder));
      } catch {
        // Jeśli nie ma danych, spróbuj z query params
        if (router.query.orderId) {
          setOrderData({
            id: router.query.orderId,
            number: router.query.orderNumber || router.query.orderId,
            status: 'processing',
            total: router.query.total || '0.00',
            date_created: new Date().toISOString(),
            payment_method: 'Stripe'
          });
        }
      }
    } else if (router.query.orderId) {
      setOrderData({
        id: router.query.orderId,
        number: router.query.orderNumber || router.query.orderId,
        status: 'processing',
        total: router.query.total || '0.00',
        date_created: new Date().toISOString(),
        payment_method: 'Stripe'
      });
    }
    
    setLoading(false);

    // Animacja konfetti
    setTimeout(() => {
      setShowConfetti(false);
    }, 5000);

    return () => clearInterval(interval);
  }, [router.query]);

  // Retro dźwięk sukcesu
  const playSuccessSound = () => {
    try {
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Melodia sukcesu
      oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
      oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
      oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
      oscillator.frequency.setValueAtTime(1046.50, audioContext.currentTime + 0.3); // C6
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.4);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (orderData) {
      playSuccessSound();
    }
  }, [orderData]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('pl-PL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'processing': return '🔄';
      case 'completed': return '✅';
      case 'pending': return '⏳';
      case 'failed': return '❌';
      default: return '📦';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'processing': return 'W TRAKCIE REALIZACJI';
      case 'completed': return 'ZREALIZOWANE';
      case 'pending': return 'OCZEKUJE NA PŁATNOŚĆ';
      case 'failed': return 'BŁĄD PŁATNOŚCI';
      default: return status?.toUpperCase() || 'PRZYJĘTE';
    }
  };

  if (loading) {
    return (
      <div className={styles.retroContainer}>
        <div className={styles.header}>
          <div className={styles.title}>🔥 RETRO KUPMAX 2000 🔥</div>
          <div className={styles.subtitle}>🎮 Visitor #{visitorCount} • {currentTime} 🎮</div>
        </div>
        <div className={styles.portalMain}>
          <div className={styles.cartSection}>
            <div className={styles.sectionTitle}>🎉 DZIĘKUJEMY ZA ZAKUPY!</div>
            <div className={styles.terminalBox}>
              [SYSTEM] Ładowanie szczegółów zamówienia...
              <br/>
              [INFO] Proszę czekać...
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Dziękujemy za zakupy! - Retro Kupmax</title>
      </Head>
      
      {/* Retro konfetti */}
      {showConfetti && (
        <div className={styles.retroConfetti}>
          {Array.from({ length: 50 }).map((_, i) => (
            <div key={i} className={styles.confettiPiece} style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              backgroundColor: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF'][Math.floor(Math.random() * 6)]
            }}>
              {['🎉', '🎊', '✨', '🌟', '💫', '⭐'][Math.floor(Math.random() * 6)]}
            </div>
          ))}
        </div>
      )}

      <div className={styles.retroContainer}>
        <div className={styles.header}>
          <div className={styles.title}>🔥 RETRO KUPMAX 2000 🔥</div>
          <div className={styles.subtitle}>🎮 Visitor #{visitorCount} • {currentTime} 🎮</div>
        </div>

        <div className={styles.portalLayout}>
          {/* Center content */}
          <div className={styles.portalMain}>
            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>🎉 DZIĘKUJEMY ZA ZAKUPY!</div>
              
              <div className={styles.successWindow}>
                <div className={styles.windowHeader}>
                  <span>ORDER_CONFIRMED.EXE</span>
                  <div className={styles.windowControls}>
                    <span>_</span>
                    <span>□</span>
                    <span>×</span>
                  </div>
                </div>
                
                <div className={styles.successContent}>
                  <div className={styles.successIcon}>✅</div>
                  
                  <div className={styles.successMessage}>
                    <h2>ZAMÓWIENIE PRZYJĘTE POMYŚLNIE!</h2>
                    <p>Twoje zamówienie zostało zarejestrowane w systemie. Dziękujemy za zaufanie!</p>
                  </div>

                  {orderData ? (
                    <div className={styles.orderDetails}>
                      <div className={styles.infoBox}>
                        [SYSTEM] Order authenticated<br/>
                        [INFO] Status: {getStatusIcon(orderData.status)} {getStatusText(orderData.status)}<br/>
                        [ID] Numer zamówienia: <strong>#{orderData.number || orderData.id}</strong><br/>
                        [DATE] Data utworzenia: {formatDate(orderData.date_created)}<br/>
                        [TOTAL] Kwota: <strong>{orderData.total} zł</strong><br/>
                        [PAYMENT] Metoda: {orderData.payment_method}<br/>
                        [OK] Ready for processing
                      </div>
                    </div>
                  ) : (
                    <div className={styles.infoBox}>
                      [SYSTEM] Order details not available<br/>
                      [INFO] Check your email for confirmation<br/>
                      [STATUS] Processing started<br/>
                      [OK] Contact support if needed
                    </div>
                  )}

                  <div className={styles.nextSteps}>
                    <h3>🎯 NASTĘPNE KROKI:</h3>
                    <div className={styles.stepsList}>
                      <div className={styles.step}>
                        <span className={styles.stepNumber}>1</span>
                        <span className={styles.stepText}>Otrzymasz email z potwierdzeniem</span>
                      </div>
                      <div className={styles.step}>
                        <span className={styles.stepNumber}>2</span>
                        <span className={styles.stepText}>Przygotujemy Twoje zamówienie</span>
                      </div>
                      <div className={styles.step}>
                        <span className={styles.stepNumber}>3</span>
                        <span className={styles.stepText}>Wyślemy powiadomienie o wysyłce</span>
                      </div>
                      <div className={styles.step}>
                        <span className={styles.stepNumber}>4</span>
                        <span className={styles.stepText}>Odbierz paczkę i ciesz się zakupami!</span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.actionButtons}>
                    <Link href="/retro-portal" className={styles.continueBtn}>
                      ▶ KONTYNUUJ ZAKUPY
                    </Link>
                    <button 
                      className={styles.trackBtn}
                      onClick={() => {
                        // Tutaj można dodać funkcję śledzenia zamówienia
                        alert('Funkcja śledzenia zamówienia wkrótce dostępna!');
                      }}
                    >
                      📦 ŚLEDŹ ZAMÓWIENIE
                    </button>
                  </div>

                  <div className={styles.supportInfo}>
                    <div className={styles.infoBox}>
                      [SUPPORT] Potrzebujesz pomocy?<br/>
                      [EMAIL] support@kupmax.pl<br/>
                      [PHONE] +48 123 456 789<br/>
                      [HOURS] Pon-Pt: 9:00-17:00
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right menu */}
          <aside className={styles.portalAside}>
            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>Quick Links</div>
              <div style={{ display: 'grid', gap: 8 }}>
                <Link href="/retro-portal" className={styles.categoryBtn}>
                  🔥 Powrót do sklepu
                </Link>
                <Link href="/retro-gallery" className={styles.categoryBtn}>
                  🎨 Galeria produktów
                </Link>
                <button className={styles.categoryBtn} onClick={() => window.print()}>
                  🖨️ Wydrukuj potwierdzenie
                </button>
              </div>
            </div>

            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>Order Status</div>
              <div className={styles.terminalBox} style={{ fontSize: '10px', padding: '8px' }}>
                {orderData ? (
                  <>
                    ORDER: #{orderData.number}<br/>
                    STATUS: {getStatusText(orderData.status)}<br/>
                    TOTAL: {orderData.total} zł<br/>
                    DATE: {formatDate(orderData.date_created).split(' ')[0]}
                  </>
                ) : (
                  'Brak danych zamówienia'
                )}
              </div>
            </div>

            <div className={styles.cartSection}>
              <div className={styles.sectionTitle}>Did You Know?</div>
              <div className={styles.infoBox} style={{ fontSize: '10px', padding: '6px' }}>
                • 95% zamówień wysyłamy w 24h<br/>
                • Darmowy zwrot w 30 dni<br/>
                • Obsługa klienta 7/7
              </div>
            </div>
          </aside>
        </div>
      </div>

      <style jsx global>{`
        @keyframes confettiFall {
          0% {
            transform: translateY(-100px) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
          }
        }
        
        .retro-confetti {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 9999;
        }
        
        .confetti-piece {
          position: absolute;
          width: 20px;
          height: 20px;
          animation: confettiFall 3s linear forwards;
          font-size: 16px;
          text-align: center;
        }
      `}</style>
    </>
  );
}
