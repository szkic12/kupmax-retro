import { useState } from 'react';
import Image from 'next/image';
import styles from '../styles/RetroNew.module.scss';

const RetroNewsCard = ({ post, onShowMore }) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleShowMore = () => {
    if (onShowMore) {
      onShowMore(post);
    }
  };

  return (
    <div 
      className={`${styles.newsCard} ${isHovered ? styles.hovered : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={styles.newsWindow}>
        <div className={styles.windowHeader}>
          <span>NEWS.EXE</span>
          <div className={styles.windowControls}>
            <span>_</span>
            <span>□</span>
            <span>×</span>
          </div>
        </div>
        
        <div className={styles.newsContent}>
          {/* Obrazek posta */}
          <div className={styles.newsImageContainer}>
            {post.featuredImage ? (
              <Image
                src={post.featuredImage.sourceUrl}
                alt={post.featuredImage.altText || post.title}
                width={200}
                height={150}
                className={styles.newsImage}
                sizes="(max-width: 600px) 140px, (max-width: 900px) 170px, 200px"
              />
            ) : (
              <div className={styles.newsPlaceholder}>
                <span>📰</span>
              </div>
            )}
          </div>

          {/* Tytuł */}
          <div className={styles.newsTitle}>
             {post.title}
          </div>

          {/* Skrócona treść */}
          <div className={styles.newsExcerpt}>
            {post.excerpt}
          </div>

          {/* Informacje o poście */}
          <div className={styles.newsInfo}>
            <div className={styles.infoBox}>
              [SYSTEM] Post authenticated<br/>
              [INFO] Author: {post.author.name}<br/>
              [DATE] {post.date}<br/>
              [STATUS] Ready to read
            </div>
          </div>

          {/* Przyciski akcji */}
          <div className={styles.newsActions}>
            <button 
              className={styles.moreBtn}
              onClick={handleShowMore}
            >
              ▶ WIĘCEJ
            </button>
          </div>

          {/* Meta informacje */}
          <div className={styles.newsMeta}>
            ID: {post.id} | AUTHOR: {post.author.name.toUpperCase()} | DATE: {post.date.split(' ')[0]}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RetroNewsCard;
