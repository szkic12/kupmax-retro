import React from 'react';
import { useRouter } from 'next/router';
import ReactRadio from '../components/ReactRadio/ReactRadio';

const RadioPlayerPage = () => {
  const router = useRouter();
  const { stationUrl, stationName, stationGenre } = router.query;

  const station = stationUrl ? {
    id: '1',
    url: stationUrl,
    name: stationName,
    genre: stationGenre,
  } : null;

  return (
    <div style={{ padding: '20px', backgroundColor: '#282c34', color: 'white', minHeight: '100vh' }}>
      <ReactRadio initialStation={station} isPlayerPage={true} />
    </div>
  );
};

export default RadioPlayerPage;
