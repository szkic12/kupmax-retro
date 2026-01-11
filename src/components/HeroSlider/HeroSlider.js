import Slider from 'react-slick';
import { useRouter } from 'next/router';
import styles from './HeroSlider.module.scss';

const HeroSlider = ({ slides }) => {
  const router = useRouter();

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true, // Zmieniamy na 'true', aby slider sam się przesuwał
    autoplaySpeed: 5000, // Czas w milisekundach (5 sekund) na jeden slajd
    arrows: false,
    customPaging: i => (
      <div className={styles.dot}></div>
    ),
    dotsClass: styles.dotsContainer
  };

  const handleSlideClick = (slide) => {
    if (slide.linkTo) {
      router.push(slide.linkTo);
    }
  };

  if (!slides || slides.length === 0) {
    return <div className={styles.slideItem}>Brak slajdów do wyświetlenia</div>;
  }

  return (
    <div className={styles.sliderWrapper}>
      <Slider {...settings}>
        {slides.map((slide, index) => (
          <div key={index}>
            <div
              className={`${styles.slideItem} ${slide.linkTo ? styles.clickable : ''}`}
              style={{ backgroundImage: `url(${slide.imageUrl})` }}
              onClick={() => handleSlideClick(slide)}
            >
              <div className={styles.slideOverlay}></div>
              <h2 className={styles.slideTitle}>{slide.title}</h2>
            </div>
          </div>
        ))}
      </Slider>
    </div>
  );
};

export default HeroSlider;
