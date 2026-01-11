import { useRouter } from 'next/router';
import { useState, useEffect, useCallback, memo } from 'react';
import styles from './HeroSlider.module.scss';

const HeroSlider = memo(({ slides }) => {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || !slides || slides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isClient, slides]);

  const handleSlideClick = useCallback((slide) => {
    if (slide.linkTo) {
      router.push(slide.linkTo);
    }
  }, [router]);

  const goToSlide = useCallback((index) => {
    setCurrentSlide(index);
  }, []);

  if (!slides || slides.length === 0) {
    return (
      <div className={styles.sliderWrapper}>
        <div 
          className={styles.slideItem}
          style={{ backgroundImage: `url('/images/slider-1.jpg')` }}
        >
          <div className={styles.slideOverlay}></div>
          <h2 className={styles.slideTitle}>Koniec odkładania. Czas tworzenia.</h2>
        </div>
      </div>
    );
  }

  // Renderowanie wszystkich slajdów nawet w SSR
  const currentSlideToShow = isClient ? currentSlide : 0;

  return (
    <div className={styles.sliderWrapper}>
      <div className={styles.sliderContainer}>
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`${styles.slideItem} ${slide.linkTo ? styles.clickable : ''} ${index === currentSlideToShow ? styles.active : ''}`}
            style={{ backgroundImage: `url(${slide.imageUrl})` }}
            onClick={() => handleSlideClick(slide)}
          >
            <div className={styles.slideOverlay}></div>
            <h2 className={styles.slideTitle}>{slide.title}</h2>
          </div>
        ))}
      </div>
      
      {/* Kropki nawigacyjne - tylko po stronie klienta */}
      {isClient && (
        <div className={styles.dotsContainer}>
          {slides.map((_, index) => (
            <button
              key={index}
              className={`${styles.dot} ${index === currentSlide ? styles.active : ''}`}
              onClick={() => goToSlide(index)}
              aria-label={`Przejdź do slajdu ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
});

HeroSlider.displayName = 'HeroSlider';

export default HeroSlider;
