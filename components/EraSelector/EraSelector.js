import React from 'react';
import styles from './EraSelector.module.scss';

const eras = [
  {
    id: 'retro',
    name: '🔙 Retro 1980-2000',
    description: 'Nostalgiczny styl lat 80-90',
    color: '#ff6b6b'
  },
  {
    id: 'web2',
    name: '💻 Web 2.0 2000-2015', 
    description: 'Era social media i Web 2.0',
    color: '#4ecdc4'
  },
  {
    id: 'modern',
    name: '📱 Modern 2015-2025',
    description: 'Nowoczesny, minimalistyczny design',
    color: '#45b7d1'
  },
  {
    id: 'future',
    name: '🚀 Future 2025-3000',
    description: 'Futurystyczny, eksperymentalny styl',
    color: '#96ceb4'
  }
];

const EraSelector = ({ onEraSelect, currentEra }) => {
  return (
    <div className={styles.eraSelector}>
      <h2 className={styles.title}>🕰️ Wybierz epokę w której chcesz robić zakupy:</h2>
      <div className={styles.eraGrid}>
        {eras.map((era) => (
          <button
            key={era.id}
            className={`${styles.eraButton} ${currentEra === era.id ? styles.active : ''}`}
            onClick={() => onEraSelect(era.id)}
            style={{ '--era-color': era.color }}
          >
            <span className={styles.eraName}>{era.name}</span>
            <span className={styles.eraDescription}>{era.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default EraSelector;
