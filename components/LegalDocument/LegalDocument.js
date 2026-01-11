import React from 'react';
import styles from './LegalDocument.module.scss';
import Head from 'next/head';
import Link from 'next/link';

/**
 * LegalDocument Component
 * Komponent do wyświetlania dokumentów prawnych (Regulaminy, Polityki, Warunki)
 * 
 * @param {string} title - Tytuł dokumentu (np. "Polityka Prywatności")
 * @param {string} content - Zawartość HTML dokumentu (przekonwertowana z Markdown)
 * @param {string} lastUpdated - Data ostatniej aktualizacji (np. "5 października 2025")
 */
export default function LegalDocument({ title, content, lastUpdated }) {
  return (
    <>
      <Head>
        <title>{title} | KupMax</title>
        <meta name="description" content={`${title} - KupMax.pl E-commerce & Retro Portal`} />
        <meta name="robots" content="index, follow" />
      </Head>

      <div className={styles.legalContainer}>
        {/* Breadcrumbs */}
        <nav className={styles.breadcrumbs} aria-label="breadcrumb">
          <Link href="/">Strona główna</Link>
          <span className={styles.separator}>/</span>
          <span className={styles.current}>{title}</span>
        </nav>

        {/* Header */}
        <header className={styles.header}>
          <h1>{title}</h1>
          {lastUpdated && (
            <p className={styles.lastUpdated}>
              <strong>Ostatnia aktualizacja:</strong> {lastUpdated}
            </p>
          )}
        </header>

        {/* Content */}
        <article 
          className={styles.content}
          dangerouslySetInnerHTML={{ __html: content }}
        />

        {/* Footer Navigation */}
        <nav className={styles.footerNav}>
          <h3>Inne dokumenty prawne:</h3>
          <ul>
            <li><Link href="/polityka-prywatnosci">📋 Polityka Prywatności</Link></li>
            <li><Link href="/regulamin-sklepu">🛒 Regulamin Sklepu</Link></li>
            <li><Link href="/warunki-zwrotow">↩️ Warunki Zwrotów</Link></li>
            <li><Link href="/polityka-cookies">🍪 Polityka Cookies</Link></li>
            <li><Link href="/regulamin-portalu">💬 Regulamin Portalu</Link></li>
            <li><Link href="/warunki-uzytkowania">⚖️ Warunki Użytkowania</Link></li>
          </ul>
        </nav>

        {/* Contact Box */}
        <aside className={styles.contactBox}>
          <h3>📞 Masz pytania?</h3>
          <p>
            Jeśli masz pytania dotyczące tego dokumentu, skontaktuj się z nami:
          </p>
          <ul>
            <li><strong>Email:</strong> <a href="mailto:kontakt@kupmax.pl">kontakt@kupmax.pl</a></li>
            <li><strong>Formularz:</strong> <Link href="/kontakt">Formularz kontaktowy</Link></li>
            <li><strong>RODO:</strong> <a href="mailto:rodo@kupmax.pl">rodo@kupmax.pl</a></li>
          </ul>
        </aside>

        {/* Print/Download Buttons */}
        <div className={styles.actions}>
          <button 
            className={styles.printBtn} 
            onClick={() => window.print()}
            aria-label="Drukuj dokument"
          >
            🖨️ Drukuj
          </button>
          <button 
            className={styles.downloadBtn}
            onClick={() => {
              // Pobierz jako PDF (wymaga biblioteki jsPDF lub html2pdf)
              alert('Funkcja pobierania PDF - do wdrożenia');
            }}
            aria-label="Pobierz jako PDF"
          >
            📥 Pobierz PDF
          </button>
        </div>

        {/* Back to Top */}
        <button 
          className={styles.backToTop}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Wróć na górę"
        >
          ⬆️ Wróć na górę
        </button>
      </div>
    </>
  );
}
