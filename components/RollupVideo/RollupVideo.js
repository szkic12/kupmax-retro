import styles from './RollupVideo.module.scss';

const RollupVideo = ({ src, type = 'video/mp4' }) => {
  return (
    <div className={styles.rollupContainer}>
      <video className={styles.videoPlayer} controls autoPlay muted loop>
        <source src={src} type={type} />
        Twoja przeglądarka nie obsługuje tagu wideo.
      </video>
    </div>
  );
};

export default RollupVideo;