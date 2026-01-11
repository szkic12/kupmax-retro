// Strona Webring - lista wszystkich stron retro
import { useState, useEffect } from 'react';
import Head from 'next/head';
import Webring from '../components/Webring/Webring';
import { isAdmin } from '../lib/admin-auth';
import styles from './webring.module.scss';

export default function WebringPage() {
  const [sites, setSites] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [currentTime, setCurrentTime] = useState('');

  const fetchWebringData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const queryParams = new URLSearchParams();
      if (selectedCategory) queryParams.append('category', selectedCategory);
      if (searchTerm) queryParams.append('search', searchTerm);
      
      const response = await fetch(`/api/webring/aws-sites?${queryParams}`);
      
      const data = await response.json();
      
      if (data.success) {
        setSites(data.sites);
        setCategories(data.categories);
        setStats(data.stats);
      } else {
        setError(data.error || 'Failed to fetch webring data');
      }
    } catch (err) {
      console.error('Webring data fetch error:', err);
      setError('Network error occurred. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Debounced search - opóźnienie 500ms
  useEffect(() => {
    const delaySearch = setTimeout(() => {
      fetchWebringData();
    }, 500);

    return () => clearTimeout(delaySearch);
  }, [selectedCategory, searchTerm]);

  // Aktualizacja czasu po stronie klienta - naprawa błędu hydracji
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString('pl-PL'));
    };
    
    // Ustaw początkowy czas
    updateTime();
    
    // Aktualizuj co sekundę
    const interval = setInterval(updateTime, 1000);
    
    return () => clearInterval(interval);
  }, []);

  const validateUrl = (url) => {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const validateForm = (siteData) => {
    const errors = [];

    if (!siteData.name || siteData.name.trim().length < 2) {
      errors.push('Nazwa strony musi mieć co najmniej 2 znaki');
    }

    if (!siteData.url || !validateUrl(siteData.url)) {
      errors.push('URL musi być poprawnym adresem HTTP lub HTTPS');
    }

    if (!siteData.description || siteData.description.trim().length < 10) {
      errors.push('Opis musi mieć co najmniej 10 znaków');
    }

    if (siteData.tags && siteData.tags.length > 10) {
      errors.push('Maksymalnie 10 tagów');
    }

    return errors;
  };

  const handleAddSite = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const siteData = {
      name: formData.get('name'),
      url: formData.get('url'),
      description: formData.get('description'),
      category: formData.get('category'),
      owner: formData.get('owner'),
      tags: formData.get('tags').split(',').map(tag => tag.trim()).filter(tag => tag)
    };

    // Client-side validation
    const validationErrors = validateForm(siteData);
    if (validationErrors.length > 0) {
      alert(`Błędy walidacji:\n${validationErrors.join('\n')}`);
      return;
    }

    try {
      const response = await fetch('/api/webring/aws-sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(siteData),
      });

      const data = await response.json();
      
      if (data.success) {
        alert(data.message || 'Strona dodana do webring!');
        e.target.reset();
        setShowAddForm(false);
        fetchWebringData(); // Odśwież dane
      } else {
        alert(`Błąd: ${data.error}`);
      }
    } catch (err) {
      alert('Błąd sieci podczas dodawania strony');
      console.error('Add site error:', err);
    }
  };

  // Funkcja do logowania administratora
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    
    try {
      const response = await fetch('/api/webring/admin-login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password: adminPassword }),
      });

      const data = await response.json();
      
      if (data.success) {
        setIsAdminLoggedIn(true);
        // Zapisz hasło w localStorage dla przyszłych żądań
        localStorage.setItem('webring_admin_password', adminPassword);
        alert('Zalogowano jako administrator!');
        setShowAdminLogin(false);
        setAdminPassword('');
      } else {
        alert('Nieprawidłowe hasło administratora!');
      }
    } catch (err) {
      alert('Błąd sieci podczas logowania');
      console.error('Admin login error:', err);
    }
  };

  // Funkcja do wylogowania administratora
  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('webring_admin_password');
    alert('Wylogowano z panelu administratora');
  };

  // Funkcja do usuwania strony
  const handleDeleteSite = async (siteId, siteName) => {
    if (!isAdminLoggedIn) {
      alert('Musisz być zalogowany jako administrator aby usuwać strony!');
      setShowAdminLogin(true);
      return;
    }

    if (!confirm(`Czy na pewno chcesz usunąć stronę "${siteName}" z webringu?`)) {
      return;
    }

    try {
      // Pobierz hasło z localStorage lub poproś o ponowne logowanie
      const adminPassword = localStorage.getItem('webring_admin_password');
      
      if (!adminPassword) {
        alert('Sesja administratora wygasła. Zaloguj się ponownie.');
        setIsAdminLoggedIn(false);
        setShowAdminLogin(true);
        return;
      }

      const response = await fetch(`/api/webring/delete-site?siteId=${siteId}&adminPassword=${encodeURIComponent(adminPassword)}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      
      if (data.success) {
        alert(data.message);
        fetchWebringData(); // Odśwież dane
      } else {
        alert(`Błąd: ${data.error}`);
        if (data.error.includes('Invalid admin password')) {
          // Hasło wygasło - wyloguj
          setIsAdminLoggedIn(false);
          localStorage.removeItem('webring_admin_password');
          setShowAdminLogin(true);
        }
      }
    } catch (err) {
      alert('Błąd sieci podczas usuwania strony');
      console.error('Delete site error:', err);
    }
  };

  return (
    <>
      <Head>
        <title>RETRO WEBRING ◆ Katalog Stron Vintage | Kupmax</title>
        <meta name="description" content="Webring stron retro - odkrywaj strony o starych technologiach, grach, komputerach z lat 80-90. Dołącz do kręgu nostalgicznych stron!" />
        <meta name="keywords" content="webring, retro, vintage, stare komputery, gry retro, BBS, ASCII art, demoscena, Commodore, Amiga" />
      </Head>

      <div className={styles.webringPage}>
        <div className={styles.retroTerminal}>
          <div className={styles.terminalHeader}>
            <div className={styles.terminalButtons}>
              <span className={styles.close}></span>
              <span className={styles.minimize}></span>
              <span className={styles.maximize}></span>
            </div>
            <div className={styles.terminalTitle}>WEBRING.EXE</div>
            <div className={styles.terminalTime}>{currentTime || 'Ładowanie...'}</div>
          </div>
          
          <header className={styles.pageHeader}>
            <div className={styles.asciiArt}>
              <pre>
{`╔════════════════════════════════════════════╗
║  ██╗    ██╗███████╗██████╗ ██████╗        ║
║  ██║    ██║██╔════╝██╔══██╗██╔══██╗       ║
║  ██║ █╗ ██║█████╗  ██████╔╝██████╔╝       ║
║  ██║███╗██║██╔══╝  ██╔══██╗██╔══██╗       ║
║  ╚███╔███╔╝███████╗██████╔╝██║  ██║       ║
║   ╚══╝╚══╝ ╚══════╝╚═════╝ ╚═╝  ╚═╝       ║
╚════════════════════════════════════════════╝`}
              </pre>
            </div>
            <h1 className={styles.title}>
              <span className={styles.blinkingCursor}>▶</span>
              RETRO WEBRING NETWORK
              <span className={styles.version}>v2.0</span>
            </h1>
            <div className={styles.subtitle}>
              <p>[ KRĄG STRON RETRO - ODKRYWAJ VINTAGE TECHNOLOGIE ]</p>
              <p className={styles.subtitleSmall}>Gry • Komputery • Muzyka • Demoscena • BBS • ASCII Art</p>
            </div>
          </header>

        {/* Komponent nawigacji webring */}
        <section className={styles.navigationSection}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionIcon}>▣</span>
            <h2>NAVIGATION MODULE</h2>
          </div>
          <Webring currentUrl="https://api.kupmax.pl" variant="full" />
        </section>

        {/* Statystyki i przyciski */}
        <div className={styles.statsSection}>
          <div className={styles.statsContainer}>
            <h3>📊 Statystyki Webring</h3>
            <p>
              <strong>{stats.totalSites || 0}</strong> stron w webring • 
              Ostatnia aktualizacja: {stats.lastUpdated ? new Date(stats.lastUpdated).toLocaleDateString('pl-PL') : 'brak'}
              {isAdminLoggedIn && ' • ✅ ADMIN MODE'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <button 
              className={styles.addButton}
              onClick={() => setShowAddForm(!showAddForm)}
            >
              {showAddForm ? '✕ ZAMKNIJ FORMULARZ' : '➕ DODAJ SWOJĄ STRONĘ'}
            </button>
            {!isAdminLoggedIn ? (
              <button 
                className={styles.adminButton}
                onClick={() => setShowAdminLogin(!showAdminLogin)}
              >
                {showAdminLogin ? '✕ ZAMKNIJ LOGOWANIE' : '🔐 PANEL ADMINISTRATORA'}
              </button>
            ) : (
              <button 
                className={styles.logoutButton}
                onClick={handleAdminLogout}
              >
                🚪 WYLOGUJ ADMINA
              </button>
            )}
          </div>
        </div>

        {/* Formularz logowania administratora */}
        {showAdminLogin && (
          <section className={styles.adminLoginSection}>
            <div className={styles.formHeader}>
              <h2>◆ ADMINISTRATOR LOGIN</h2>
            </div>
            <form onSubmit={handleAdminLogin} className={styles.addForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  ADMIN PASSWORD
                </label>
                <input
                  type="password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                  className={styles.formInput}
                  placeholder="Enter admin password..."
                />
              </div>
              <button 
                type="submit"
                className={styles.submitButton}
              >
                ▸ LOGIN AS ADMIN
              </button>
            </form>
          </section>
        )}

        {/* Filtry i wyszukiwanie */}
        <div style={{ 
          display: 'flex', 
          gap: '1rem', 
          marginBottom: '2rem',
          flexWrap: 'wrap',
          alignItems: 'center'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              Kategoria:
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className={styles.retroSelect}
            >
              <option value="">Wszystkie kategorie</option>
              {categories.map(category => (
                <option key={category} value={category}>
                  {category.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
              Szukaj: {loading && searchTerm && <span style={{ color: '#008000' }}>(wyszukiwanie...)</span>}
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Szukaj po nazwie, opisie lub tagach..."
              className={styles.retroInput}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {/* Lista stron */}
        <section>
          <h2 style={{ color: '#8b4513', marginBottom: '1rem' }}>
            Strony w Webring ({sites.length})
          </h2>

          {loading && (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              Ładowanie stron webring...
            </div>
          )}

          {error && (
            <div style={{ 
              background: '#f8d7da', 
              color: '#721c24', 
              padding: '1rem', 
              borderRadius: '4px',
              marginBottom: '1rem'
            }}>
              Błąd: {error}
            </div>
          )}

          {!loading && !error && sites.length === 0 && (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
              Brak stron spełniających kryteria wyszukiwania.
            </div>
          )}

          <div style={{ display: 'grid', gap: '1rem' }}>
            {sites.map(site => (
              <div 
                key={site.id}
                style={{
                  background: 'white',
                  border: '2px solid #8b4513',
                  borderRadius: '8px',
                  padding: '1.5rem',
                  transition: 'all 0.3s ease'
                }}
              >
                <h3 style={{ margin: '0 0 0.5rem 0' }}>
                  <a 
                    href={site.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    style={{ 
                      color: '#8b4513', 
                      textDecoration: 'none',
                      fontSize: '1.3rem'
                    }}
                  >
                    {site.name}
                  </a>
                </h3>
                
                <p style={{ margin: '0 0 1rem 0', color: '#666' }}>
                  {site.description}
                </p>
                
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{
                    background: '#8b4513',
                    color: 'white',
                    padding: '0.2rem 0.8rem',
                    borderRadius: '12px',
                    fontSize: '0.9rem',
                    textTransform: 'uppercase'
                  }}>
                    {site.category}
                  </span>
                  
                  <span style={{ color: '#888', fontSize: '0.9rem' }}>
                    Dodane: {new Date(site.addedAt).toLocaleDateString('pl-PL')}
                  </span>
                  
                  <span style={{ color: '#888', fontSize: '0.9rem' }}>
                    Przez: {site.owner}
                  </span>
                </div>
                
                {site.tags && site.tags.length > 0 && (
                  <div style={{ marginTop: '1rem' }}>
                    {site.tags.map(tag => (
                      <span 
                        key={tag}
                        style={{
                          background: '#e8e8e8',
                          color: '#666',
                          padding: '0.1rem 0.5rem',
                          borderRadius: '10px',
                          fontSize: '0.8rem',
                          marginRight: '0.5rem'
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Przycisk usuwania - TYLKO DLA ADMINA */}
                {isAdminLoggedIn && (
                  <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                    <button
                      onClick={() => handleDeleteSite(site.id, site.name)}
                      className={styles.deleteButton}
                    >
                      🗑️ Usuń z webringu
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Formularz dodawania strony */}
        {showAddForm && (
          <section className={styles.addFormSection}>
            <div className={styles.formHeader}>
              <h2>◆ ADD YOUR SITE TO WEBRING</h2>
            </div>
            <form onSubmit={handleAddSite} className={styles.addForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  SITE NAME *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  className={styles.formInput}
                  placeholder="Enter site name..."
                />
              </div>
              
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  SITE URL *
                </label>
                <input
                  type="url"
                  name="url"
                  required
                  placeholder="https://..."
                  className={styles.formInput}
                />
              </div>
              
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  DESCRIPTION *
                </label>
                <textarea
                  name="description"
                  required
                  rows="3"
                  placeholder="Describe your site..."
                  className={styles.formTextarea}
                />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    CATEGORY
                  </label>
                  <select 
                    name="category"
                    className={styles.formSelect}
                  >
                    <option value="retro">RETRO</option>
                    <option value="gaming">GAMING</option>
                    <option value="photography">PHOTOGRAPHY</option>
                    <option value="music">MUSIC</option>
                    <option value="technology">TECHNOLOGY</option>
                    <option value="computers">COMPUTERS</option>
                    <option value="audio">AUDIO</option>
                    <option value="arcade">ARCADE</option>
                  </select>
                </div>
                
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    OWNER NAME
                  </label>
                  <input
                    type="text"
                    name="owner"
                    placeholder="Your name..."
                    className={styles.formInput}
                  />
                </div>
              </div>
              
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  TAGS (comma separated)
                </label>
                <input
                  type="text"
                  name="tags"
                  placeholder="retro, gaming, computers..."
                  className={styles.formInput}
                />
              </div>
              
              <button 
                type="submit"
                className={styles.submitButton}
              >
                ▸ SUBMIT TO WEBRING
              </button>
            </form>
          </section>
        )}
        
        {/* ASCII Art Footer */}
        <footer className={styles.pageFooter}>
          <div className={styles.footerArt}>
            <pre>
{`╔════════════════════════════════════════════════╗
║  WEBRING NETWORK © 1995-2025 | KUPMAX.PL      ║
║  Connected Sites: ${String(stats.totalSites || 0).padStart(3, '0')} | Status: ONLINE     ║
╚════════════════════════════════════════════════╝`}
            </pre>
          </div>
        </footer>
        </div>
      </div>
    </>
  );
}
