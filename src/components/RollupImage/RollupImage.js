import Image from 'components/Image'; // Używamy istniejącego komponentu Image
import { useRouter } from 'next/router';
import styles from './RollupImage.module.scss';

const RollupImage = ({ src, alt, linkTo = null }) => {
  const router = useRouter();

  const handleClick = () => {
    if (linkTo) {
      router.push(linkTo);
    }
  };

  return (
    <div 
      className={`${styles.rollupContainer} ${linkTo ? styles.clickable : ''}`}
      onClick={handleClick}
      style={{ cursor: linkTo ? 'pointer' : 'default' }}
    >
      <Image src={src} alt={alt} width="100%" height="100%" />
    </div>
  );
};

export default RollupImage;