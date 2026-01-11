import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import styles from './RollupCharacter.module.scss';

// Komponent pomocniczy do wczytywania modelu - identyczny jak w Rollup3D
function Model({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} scale={1} />; // Dostosuj 'scale' w razie potrzeby
}

// Główny komponent dla postaci
const RollupCharacter = ({ src }) => {
  return (
    <div className={styles.rollupContainer}>
      <Canvas>
        <Suspense fallback={null}>
          <ambientLight intensity={1.5} />
          <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} />
          <pointLight position={[-10, -10, -10]} />
          
          <Model url={src} />
          
          <OrbitControls />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default RollupCharacter;
