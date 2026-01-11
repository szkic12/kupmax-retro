import React, { useState, useEffect } from 'react';
import { useSession, signIn, signOut } from 'next-auth/react';
import styles from '../../styles/RadioAdmin.module.scss';

const RadioAdmin = () => {
  const { data: session, status } = useSession();
  const [password, setPassword] = useState('');
  
  // States dla stacji
  const [stations, setStations] = useState([]);
  const [newStationName, setNewStationName] = useState('');
  const [newStationUrl, setNewStationUrl] = useState('');
  const [newStationGenre, setNewStationGenre] = useState('');
  
  // States dla edycji
  const [editingStationId, setEditingStationId] = useState(null);
  const [editingStationName, setEditingStationName] = useState('');
  const [editingStationUrl, setEditingStationUrl] = useState('');
  const [editingStationGenre, setEditingStationGenre] = useState('');

  useEffect(() => {
    if (status === 'authenticated') {
      fetchStations();
    }
  }, [status]);

  const fetchStations = async () => {
    try {
      const response = await fetch('/api/radio/stations');
      const data = await response.json();
      setStations(data);
    } catch (err) {
      console.error('Błąd podczas pobierania stacji', err);
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    signIn('credentials', { password, callbackUrl: '/admin/radio' });
  };

  const handleAddStation = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/radio/stations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: newStationName, url: newStationUrl, genre: newStationGenre }),
      });

      if (response.ok) {
        fetchStations();
        setNewStationName('');
        setNewStationUrl('');
        setNewStationGenre('');
      } else {
        alert('Nie udało się dodać stacji.');
      }
    } catch (err) {
      alert('Wystąpił błąd podczas dodawania stacji.');
    }
  };

  const handleDeleteStation = async (stationId) => {
    if (window.confirm('Czy na pewno chcesz usunąć tę stację?')) {
      try {
        const response = await fetch(`/api/radio/stations/${stationId}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          fetchStations();
        } else {
          alert('Nie udało się usunąć stacji.');
        }
      } catch (err) {
        alert('Wystąpił błąd podczas usuwania stacji.');
      }
    }
  };

  const handleEditClick = (station) => {
    setEditingStationId(station.id);
    setEditingStationName(station.name);
    setEditingStationUrl(station.url);
    setEditingStationGenre(station.genre);
  };

  const handleCancelEdit = () => {
    setEditingStationId(null);
  };

  const handleUpdateStation = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`/api/radio/stations/${editingStationId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          name: editingStationName, 
          url: editingStationUrl, 
          genre: editingStationGenre 
        }),
      });

      if (response.ok) {
        fetchStations();
        setEditingStationId(null);
      } else {
        alert('Nie udało się zaktualizować stacji.');
      }
    } catch (err) {
      alert('Wystąpił błąd podczas aktualizacji stacji.');
    }
  };

  if (status === 'loading') {
    return (
      <div className={styles.adminContainer}>
        <p>Ładowanie...</p>
      </div>
    );
  }

  if (status !== 'authenticated') {
    return (
      <div className={styles.adminContainer}>
        <div className={styles.loginBox}>
          <h1>Panel Administratora Radia</h1>
          <form onSubmit={handleLogin} className={styles.loginForm}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Wprowadź hasło"
            />
            <button type="submit">Zaloguj</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.adminPanel}>
      <div className={styles.header}>
        <h1>Panel Administratora Radia</h1>
        <button onClick={() => signOut()} className={styles.logoutButton}>Wyloguj</button>
      </div>
      
      <div className={styles.stationManager}>
        <div className={styles.addStationForm}>
          <h3>Dodaj nową stację</h3>
          <form onSubmit={handleAddStation} className={styles.formGrid}>
            <input type="text" placeholder="Nazwa stacji" value={newStationName} onChange={(e) => setNewStationName(e.target.value)} required />
            <input type="url" placeholder="URL do strumienia" value={newStationUrl} onChange={(e) => setNewStationUrl(e.target.value)} required />
            <input type="text" placeholder="Gatunek" value={newStationGenre} onChange={(e) => setNewStationGenre(e.target.value)} required />
            <button type="submit">Dodaj stację</button>
          </form>
        </div>

        <div className={styles.stationList}>
          <h3>Istniejące stacje</h3>
          {stations.length > 0 ? (
            <ul>
              {stations.map(station => (
                <li key={station.id}>
                  {editingStationId === station.id ? (
                    <form onSubmit={handleUpdateStation} className={styles.editForm}>
                      <input type="text" value={editingStationName} onChange={(e) => setEditingStationName(e.target.value)} required />
                      <input type="url" value={editingStationUrl} onChange={(e) => setEditingStationUrl(e.target.value)} required />
                      <input type="text" value={editingStationGenre} onChange={(e) => setEditingStationGenre(e.target.value)} required />
                      <button type="submit">Zapisz</button>
                      <button type="button" onClick={handleCancelEdit}>Anuluj</button>
                    </form>
                  ) : (
                    <>
                      <span><strong>{station.name}</strong> ({station.genre})</span>
                      <div className={styles.stationActions}>
                        <button onClick={() => handleEditClick(station)} className={styles.editButton}>Edytuj</button>
                        <button onClick={() => handleDeleteStation(station.id)} className={styles.deleteButton}>Usuń</button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p>Brak stacji do wyświetlenia.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default RadioAdmin;
