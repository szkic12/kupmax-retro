'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// Dynamiczny import całego komponentu mapy - prostsze podejście
const MapComponent = dynamic(
  () => import('./MapComponent'),
  {
    ssr: false,
    loading: () => <div style={{ height: '500px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f0f0' }}>
      <p>Ładowanie mapy...</p>
    </div>
  }
);

const NominatimGeocoding = async (address) => {
  const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
  const data = await response.json();
  if (data && data.length > 0) {
    return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
  }
  return null;
};

const ParcelLockerSelector = ({
  onLockerSelect,
  courierType = 'inpost',  // 'inpost', 'dhl', 'dpd', lub 'all'
  initialLocation = { lat: 52.2297, lon: 21.0122 }
}) => {
  const [address, setAddress] = useState('');
  const [currentLocation, setCurrentLocation] = useState(initialLocation);
  const [lockers, setLockers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedLocker, setSelectedLocker] = useState(null);

  const fetchLockers = async (lat, lon) => {
    setLoading(true);
    setError(null);
    try {
      // Mapuj courier type na operator
      const operatorParam = courierType !== 'all' ? `&operator=${courierType}` : '';
      const response = await fetch(`/api/parcel-lockers?lat=${lat}&lon=${lon}${operatorParam}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      setLockers(data);
    } catch (e) {
      setError(`Nie udało się pobrać punktów odbioru: ${e.message}`);
      console.error("Error fetching lockers:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentLocation.lat && currentLocation.lon) {
      fetchLockers(currentLocation.lat, currentLocation.lon);
    }
  }, [currentLocation]);

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const coords = await NominatimGeocoding(address);
    if (coords) {
      setCurrentLocation(coords);
    } else {
      setError('Could not find coordinates for the given address.');
    }
    setLoading(false);
  };

  const handleGeolocation = () => {
    setLoading(true);
    setError(null);
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentLocation({ lat: position.coords.latitude, lon: position.coords.longitude });
          setLoading(false);
        },
        (err) => {
          setError(`Geolocation failed: ${err.message}`);
          setLoading(false);
        }
      );
    } else {
      setError('Geolocation is not supported by this browser.');
      setLoading(false);
    }
  };

  const handleLockerSelect = (locker) => {
    setSelectedLocker(locker);
    if (onLockerSelect) {
      onLockerSelect(locker);
    }
  };

  return (
    <div style={{ width: '100%', height: '600px', display: 'flex', flexDirection: 'column' }}>
      <form onSubmit={handleAddressSubmit} style={{ marginBottom: '10px' }}>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder={`Wpisz adres, aby wyszukać punkty odbioru ${courierType !== 'all' ? courierType.toUpperCase() : ''}`}
          style={{ width: '70%', padding: '8px', marginRight: '5px' }}
        />
        <button type="submit" disabled={loading} style={{ padding: '8px 15px' }}>
          Szukaj
        </button>
        <button type="button" onClick={handleGeolocation} disabled={loading} style={{ padding: '8px 15px', marginLeft: '5px' }}>
          Użyj mojej lokalizacji
        </button>
      </form>

      {loading && <p>Ładowanie...</p>}
      {error && <p style={{ color: 'red' }}>Błąd: {error}</p>}

      <div style={{ flexGrow: 1, height: 'calc(100% - 50px)' }}>
        <MapComponent
          currentLocation={currentLocation}
          lockers={lockers}
          onLockerSelect={handleLockerSelect}
          height="100%"
        />
      </div>

      {selectedLocker && (
        <div style={{ marginTop: '10px', padding: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
          <h4>Wybrany paczkomat:</h4>
          <p><strong>Nazwa:</strong> {selectedLocker.name}</p>
          <p><strong>Adres:</strong> {selectedLocker.address}</p>
          <p><strong>Operator:</strong> {selectedLocker.operator}</p>
        </div>
      )}
    </div>
  );
};

export default ParcelLockerSelector;
