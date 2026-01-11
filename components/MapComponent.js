'use client';

import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon issues with Webpack
if (typeof window !== 'undefined') {
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  });
}

// Component to handle map initialization
function MapInitializer() {
  const map = useMap();

  useEffect(() => {
    // Invalidate size to ensure map renders correctly on initial load
    setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [map]);

  return null;
}

const MapComponent = ({
  currentLocation,
  lockers,
  onLockerSelect,
  height = '500px'
}) => {
  return (
    <MapContainer
      center={[currentLocation.lat, currentLocation.lon]}
      zoom={13}
      style={{ height, width: '100%' }}
    >
      <MapInitializer />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {lockers.map((locker) => (
        <Marker key={locker.id} position={[locker.lat, locker.lon]}>
          <Popup>
            <div>
              <h3>{locker.name}</h3>
              <p>{locker.address}</p>
              <p>Operator: {locker.operator}</p>
              <button
                onClick={() => onLockerSelect(locker)}
                style={{
                  padding: '8px 16px',
                  background: '#0070f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Wybierz ten paczkomat
              </button>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default MapComponent;
