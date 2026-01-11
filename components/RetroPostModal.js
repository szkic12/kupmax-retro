import { useState, useEffect } from 'react';
import Image from 'next/image';
import styles from '../styles/RetroNew.module.scss';

const RetroPostModal = ({ post, isOpen, onClose }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
      setIsMinimized(false);
    } else {
      // Opóźnienie zamknięcia dla animacji
      const timer = setTimeout(() => {
        setIsVisible(false);
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleClose = () => {
    setIsVisible(false);
    onClose();
  };

  const handleMinimize = () => {
    setIsMinimized(!isMinimized);
  };

  const handleMaximize = () => {
    // Tymczasowo - można dodać funkcjonalność maksymalizacji
    console.log('Maximize clicked');
  };

  if (!isVisible && !isOpen) return null;

  return (
    <div className={`${styles.modalOverlay} ${isOpen ? styles.open : ''}`} onClick={handleClose}>
      <div 
        className={`${styles.newsModal} ${isMinimized ? styles.minimized : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modalHeader}>
          <span>POST_VIEWER.EXE - {post?.title}</span>
          <div className={styles.modalControls}>
            <span onClick={handleMinimize}>_</span>
            <span onClick={handleMaximize}>□</span>
            <span onClick={handleClose}>×</span>
          </div>
        </div>

        {!isMinimized && (
          <div className={styles.modalContent}>
            {post ? (
              <>
                {/* Nagłówek posta */}
                <div className={styles.modalPostHeader}>
                  <div className={styles.modalPostImage}>
                    {post.featuredImage ? (
                      <Image
                        src={post.featuredImage.sourceUrl}
                        alt={post.featuredImage.altText || post.title}
                        width={300}
                        height={200}
                        className={styles.modalImage}
                      />
                    ) : (
                      <div className={styles.modalPlaceholder}>
                        <span>📰</span>
                      </div>
                    )}
                  </div>
                  
                  <div className={styles.modalPostInfo}>
                    <h1 className={styles.modalPostTitle}>{post.title}</h1>
                    <div className={styles.modalPostMeta}>
                      <span className={styles.modalAuthor}>Autor: {post.author.name}</span>
                      <span className={styles.modalDate}>Data: {post.date}</span>
                    </div>
                  </div>
                </div>

                {/* Treść posta */}
                <div className={styles.modalPostContent}>
                  {post.content ? (
                    <div 
                      className={styles.postContent}
                      dangerouslySetInnerHTML={{ __html: post.content }}
                    />
                  ) : (
                    <div className={styles.noContent}>
                      <div className={styles.terminalBox}>
                        [SYSTEM] No content available for this post<br/>
                        [INFO] Post title: {post.title}<br/>
                        [STATUS] Content field is empty or missing
                      </div>
                    </div>
                  )}
                </div>

                {/* Informacje systemowe */}
                <div className={styles.modalSystemInfo}>
                  <div className={styles.infoBox}>
                    {post.content ? (
                      <>
                        [SYSTEM] Full post content loaded<br/>
                        [INFO] Author: {post.author.name}<br/>
                        [DATE] {post.date}<br/>
                        [STATUS] Reading mode active<br/>
                        [OK] Content displayed successfully
                      </>
                    ) : (
                      <>
                        [SYSTEM] Content status: MISSING<br/>
                        [INFO] Author: {post.author.name}<br/>
                        [DATE] {post.date}<br/>
                        [STATUS] Content field empty<br/>
                        [WARNING] No content to display
                      </>
                    )}
                  </div>
                </div>

                {/* Przyciski akcji */}
                <div className={styles.modalActions}>
                  <button 
                    className={styles.modalCloseBtn}
                    onClick={handleClose}
                  >
                    ▼ ZAMKNIJ
                  </button>
                </div>

                {/* Meta informacje */}
                <div className={styles.modalMeta}>
                  POST ID: {post.id} | SLUG: {post.slug} | SOURCE: WordPress GraphQL
                </div>
              </>
            ) : (
              <div className={styles.modalLoading}>
                <div className={styles.terminalBox}>
                  [SYSTEM] Loading post content...
                </div>
              </div>
            )}
          </div>
        )}

        {isMinimized && (
          <div className={styles.minimizedContent}>
            <span>Minimized: {post?.title}</span>
            <button onClick={handleMinimize} className={styles.restoreBtn}>
              ▶
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RetroPostModal;
