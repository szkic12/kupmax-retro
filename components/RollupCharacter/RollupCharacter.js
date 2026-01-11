import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Preload, useAnimations, Environment, Lightformer } from '@react-three/drei';
import { Suspense, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import styles from './RollupCharacter.module.scss';

function CharacterModel({ src }) {
  const group = useRef();
  const { scene, animations } = useGLTF(src);
  const { actions } = useAnimations(animations, group);
  const { viewport } = useThree();
  
  // Odtwarzanie animacji jeśli istnieją
  useEffect(() => {
    if (actions && Object.keys(actions).length > 0) {
      const firstAction = Object.values(actions)[0];
      firstAction?.play();
    }
  }, [actions]);
  
  // Skalowanie dla postaci
  const scale = Math.min(viewport.width, viewport.height) * 0.6;
  
  return (
    <group ref={group}>
      <primitive 
        object={scene} 
        scale={[scale, scale, scale]}
        position={[0, -1, 0]}
        rotation={[0, Math.PI / 6, 0]} 
      />
    </group>
  );
}

function LoadingSpinner() {
  return (
    <mesh position={[0, 0, 0]}>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshBasicMaterial color="#666" />
    </mesh>
  );
}

const RollupCharacter = ({ src }) => {
  return (
    <div className={styles.rollupContainer}>
      <Canvas
        camera={{ 
          position: [0, 1, 4],
          fov: 45,
          near: 0.1,
          far: 1000
        }}
        style={{ width: '100%', height: '100%' }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        shadows
        onCreated={({ gl }) => {
          // Ustaw poprawne zarządzanie kolorem i tone mapping dla materiałów PBR
          gl.outputColorSpace = THREE.SRGBColorSpace;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
        }}
      >
        <Suspense fallback={<LoadingSpinner />}>
          {/* Proceduralne środowisko bez zewnętrznych plików */}
          <Environment background={false} resolution={64}>
            <Lightformer form="ring" intensity={2} color="#ffffff" position={[2, 2, 3]} scale={3} />
            <Lightformer form="rect" intensity={1.5} color="#ffd9c0" position={[-2, 1, -3]} scale={[2, 3]} />
            <Lightformer form="circle" intensity={1.2} color="#c0d8ff" position={[0, 3, 1]} scale={2} />
          </Environment>
          <ambientLight intensity={0.5} />
          <directionalLight 
            position={[10, 10, 5]} 
            intensity={1.2}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <hemisphereLight 
            skyColor="#87CEEB" 
            groundColor="#f0f0f0" 
            intensity={0.5} 
          />
          
          <CharacterModel src={src} />
          
          <OrbitControls 
            enableZoom={true}
            zoomSpeed={0.8}
            enablePan={false}
            enableDamping={true}
            dampingFactor={0.08}
            autoRotate={true}
            autoRotateSpeed={0.5}
            minDistance={1.5}
            maxDistance={12}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 2}
          />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default RollupCharacter;

// Preload modelu postaci
useGLTF.preload('/models/postac.glb');
