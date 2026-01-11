import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Preload } from '@react-three/drei';
import { Suspense } from 'react';
import { useThree } from '@react-three/fiber';

function Model({ src }) {
  const { scene } = useGLTF(src);
  const { viewport } = useThree();
  
  // Lepsze skalowanie dla różnych kontenerów
  const scale = Math.min(viewport.width, viewport.height) * 0.8;
  
  return (
    <primitive 
      object={scene} 
      scale={[scale, scale, scale]}
      position={[0, 0, 0]}
      rotation={[0, 0, 0]} 
    />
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

export default function Rollup3D({ src }) {
  const safeSrc = src || '/models/koszulka.glb';
  return (
    <div style={{ 
      width: '100%', 
      height: '100%', 
      position: 'relative',
      background: 'linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%)',
      borderRadius: 'inherit',
      overflow: 'hidden',
      touchAction: 'none'
    }}>
      <Canvas
        camera={{ 
          position: [0, 0, 3],
          fov: 50,
          near: 0.1,
          far: 1000
        }}
        style={{ width: '100%', height: '100%' }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={<LoadingSpinner />}>
          <ambientLight intensity={0.6} />
          <directionalLight 
            position={[5, 5, 5]} 
            intensity={0.8}
            castShadow
          />
          <pointLight position={[-5, -5, -5]} intensity={0.3} />
          
          <Model src={safeSrc} />
          
          <OrbitControls 
            makeDefault
            enableZoom={true}
            zoomSpeed={0.9}
            enablePan={false}
            enableDamping={true}
            dampingFactor={0.08}
            autoRotate={true}
            autoRotateSpeed={0.6}
            minDistance={1.2}
            maxDistance={8}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 1.8}
            touches={{ ONE: 'rotate', TWO: 'dolly-pan' }}
          />
          <Preload all />
        </Suspense>
      </Canvas>
    </div>
  );
}

// Preload modeli
useGLTF.preload('/models/koszulka.glb');
