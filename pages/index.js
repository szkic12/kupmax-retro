import Layout from 'components/Layout';
import styles from 'styles/pages/Home.module.scss';

// Importujemy wszystkie nasze komponenty
import HeroSlider from 'components/HeroSlider/HeroSlider';
import RollupImage from 'components/RollupImage/RollupImage';
import RollupVideo from 'components/RollupVideo/RollupVideo';
import Rollup3D from 'components/Rollup3D/Rollup3D';
import RollupCharacter from 'components/RollupCharacter/RollupCharacter';

export default function Home() {

  const slides = [
    {
      title: 'Koniec odkładania. Czas tworzenia.',
      imageUrl: '/images/slider-1.jpg',
      linkTo: 'https://www.facebook.com/annajuszczakfotografia/',
    },
    {
      title: 'Przestań marzyć. Zacznij działać.',
      imageUrl: '/images/slider-2.jpg',
      linkTo: 'https://www.facebook.com/annajuszczakfotografia/',
    },
    {
      title: 'Każdy wielki projekt zaczyna się od pierwszego kroku. Zrób go teraz.',
      imageUrl: '/images/slider-3.jpg',
      linkTo: 'https://www.facebook.com/annajuszczakfotografia/',
    },
  ];

  return (
    <Layout hideChrome>
      <main>
        <div className={styles.homeGrid}>

          <div className={styles.centerContent}>
            <HeroSlider slides={slides} />
          </div>

          <div className={styles.rollup1}>
            <RollupImage
              src="/images/chlapak.avif"
              alt="Reklama - Chlapak"
              linkTo="/retro-portal"
            />
          </div>

          <div className={styles.rollup2}>
            <RollupVideo src="/videos/reklama.mp4" />
          </div>

          <div className={styles.rollup3}>
            <Rollup3D src="/models/koszulka.glb" />
          </div>

          <div className={styles.rollup4}>
             <RollupCharacter src="/models/postac.glb" />
          </div>

        </div>
      </main>
    </Layout>
  );
}

// ISR: Static generation with revalidation every 1 hour
export async function getStaticProps() {
  return {
    props: {},
    revalidate: 3600, // Rebuild page every 1 hour
  };
}
