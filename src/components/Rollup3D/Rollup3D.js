import { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import styles from './Rollup3D.module.scss';

// Komponent ładowania
function Loader() {
  return (
    <Html center>
      <div className={styles.loader}>Ładowanie modelu 3D...</div>
    </Html>
  );
}

// Komponent błędu
function ErrorFallback({ error }) {
  return (
    <Html center>
      <div className={styles.error}>
        <p>Błąd ładowania modelu 3D</p>
        <details>{error?.message || 'Unknown error'}</details>
      </div>
    </Html>
  );
}

// Komponent modelu z obsługą błędów
function Model({ url, onError, onLoad }) {
  const { scene, error } = useGLTF(url, true);
  
  useEffect(() => {
    if (error && onError) {
      onError(error);
    } else if (scene && onLoad) {
      onLoad();
    }
  }, [error, scene, onError, onLoad]);

  if (error) {
    return null;
  }

  return <primitive object={scene} scale={1} />;
}

// Główny komponent z obsługą stanów ładowania i błędów
const Rollup3D = ({ src }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
  }, [src]);

  const handleError = (error) => {
    setError(error);
    setLoading(false);
    console.error('Błąd ładowania modelu 3D:', error);
  };

  const handleLoad = () => {
    setLoading(false);
    setError(null);
  };

  return (
    <div className={styles.rollupContainer}>
      <Canvas>
        <Suspense fallback={<Loader />}>
          <ambientLight intensity={1.5} />
          <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} />
          <pointLight position={[-10, -10, -10]} />
          
          {error ? (
            <ErrorFallback error={error} />
          ) : (
            <Model 
              url={src} 
              onError={handleError}
              onLoad={handleLoad}
            />
          )}
          
          <OrbitControls />
        </Suspense>
      </Canvas>
      
      {/* Dodatkowy indicator ładowania poza canvas */}
      {loading && !error && (
        <div className={styles.externalLoader}>
          <div className={styles.spinner}></div>
          <p>Ładowanie modelu 3D...</p>
        </div>
      )}
    </div>
  );
};

export default Rollup3D;
