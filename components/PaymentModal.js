'use client';

import React, { useState, useEffect } from 'react';
import { Elements } from '@stripe/react-stripe-js';
import StripeCheckoutForm from './StripeCheckoutForm';
import { getStripe } from './StripeCheckoutForm';
import ShippingSelector from './ShippingSelector';
import dynamic from 'next/dynamic';

// Dynamiczny import ParcelLockerSelector aby uniknąć problemów z SSR i Leaflet
const ParcelLockerSelector = dynamic(
  () => import('./ParcelLockerSelector'),
  {
    ssr: false,
    loading: () => <div style={{ padding: '20px', textAlign: 'center' }}>
      <p>Ładowanie selektora paczkomatu...</p>
    </div>
  }
);

const PaymentModal = ({ cart, total, isOpen, onClose, onSuccess }) => {
  const [clientSecret, setClientSecret] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedShipping, setSelectedShipping] = useState(null);
  const [deliveryType, setDeliveryType] = useState('home'); // 'home', 'parcel_locker', 'international'
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);
  const [customerData, setCustomerData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'PL',
    parcelLocker: '',
    notes: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [selectedParcelLocker, setSelectedParcelLocker] = useState(null);

  // Fetch Payment Intent client secret
  useEffect(() => {
    if (isOpen && total > 0) {
      setLoading(true);
      fetch('/api/stripe/create-payment-intent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(parseFloat(getTotalWithShipping()) * 100),
          currency: 'pln',
          items: cart.map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
          }))
        }),
      })
      .then(res => res.json())
      .then(data => {
        if (data.clientSecret) {
          setClientSecret(data.clientSecret);
        } else {
          console.error("Failed to get client secret");
        }
      })
      .finally(() => setLoading(false));
    }
  }, [isOpen, total, cart, selectedShipping]);

  // Hook do obsługi responsywności
  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleCancel = () => {
    if (!loading) {
      onClose();
    }
  };

  const handleShippingSelect = (shipping) => {
    setSelectedShipping(shipping);
  };

  const handleInputChange = (field, value) => {
    // Formatowanie kodu pocztowego
    if (field === 'postalCode') {
      value = value.replace(/\D/g, '').slice(0, 5);
      if (value.length > 2) {
        value = value.slice(0, 2) + '-' + value.slice(2);
      }
    }
    
    setCustomerData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Usuń błąd dla tego pola jeśli użytkownik zaczyna pisać
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleDeliveryTypeChange = (type) => {
    setDeliveryType(type);
    // Wyczyść błędy formularza przy zmianie typu
    setFormErrors({});
    // Wyczyść dane które nie są potrzebne dla nowego typu
    if (type === 'parcel_locker') {
      setCustomerData(prev => ({ ...prev, lastName: '', address: '', city: '', postalCode: '' }));
    } else if (type !== 'international') {
      setCustomerData(prev => ({ ...prev, parcelLocker: '', country: 'PL' }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    // Wspólne pola dla wszystkich typów
    if (!customerData.firstName.trim()) {
      errors.firstName = deliveryType === 'parcel_locker' ? 'Imię/Ksywa jest wymagane' : 'Imię jest wymagane';
    }
    
    if (!customerData.email.trim()) {
      errors.email = 'Email jest wymagany';
    } else if (!/\S+@\S+\.\S+/.test(customerData.email)) {
      errors.email = 'Nieprawidłowy format email';
    }
    
    if (!customerData.phone.trim()) {
      errors.phone = 'Telefon jest wymagany';
    }

    // Różne wymagania w zależności od typu wysyłki
    if (deliveryType === 'parcel_locker') {
      // Paczkomat - sprawdź czy wybrano punkt odbioru z mapy
      if (requiresParcelLockerSelection() && !selectedParcelLocker) {
        const courierName = getCourierTypeForSelector().toUpperCase();
        errors.parcelLocker = `Wybierz punkt odbioru ${courierName} z mapy`;
      }
    } else {
      // Dostawa do domu lub zagraniczna - pełne dane
      if (!customerData.lastName.trim()) {
        errors.lastName = 'Nazwisko jest wymagane';
      }
      
      if (!customerData.address.trim()) {
        errors.address = 'Adres jest wymagany';
      }
      
      if (!customerData.city.trim()) {
        errors.city = 'Miasto jest wymagane';
      }
      
      if (!customerData.postalCode.trim()) {
        errors.postalCode = 'Kod pocztowy jest wymagany';
      } else if (customerData.country === 'PL' && !/^\d{2}-\d{3}$/.test(customerData.postalCode)) {
        errors.postalCode = 'Format: 00-000';
      }
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Renderuj sekcję wyboru typu dostawy
  const renderDeliveryTypeSelector = () => (
    <div className="delivery-type-selector">
      <h3>Sposób dostawy</h3>
      <div className="delivery-options">
        <div 
          className={`delivery-option ${deliveryType === 'home' ? 'active' : ''}`}
          onClick={() => handleDeliveryTypeChange('home')}
        >
          <div className="delivery-header">
            <span className="delivery-icon">🏠</span>
            <span className="delivery-label">Kurier 24/7</span>
          </div>
          <div className="delivery-description">Dostawa kurierem do domu</div>
        </div>
        
        <div 
          className={`delivery-option ${deliveryType === 'parcel_locker' ? 'active' : ''}`}
          onClick={() => handleDeliveryTypeChange('parcel_locker')}
        >
          <div className="delivery-header">
            <span className="delivery-icon">📫</span>
            <span className="delivery-label">Paczkomat 24/7</span>
          </div>
          <div className="delivery-description">Odbiór w paczkomacie InPost</div>
        </div>
        
        <div 
          className={`delivery-option ${deliveryType === 'international' ? 'active' : ''}`}
          onClick={() => handleDeliveryTypeChange('international')}
        >
          <div className="delivery-header">
            <span className="delivery-icon">🌍</span>
            <span className="delivery-label">Europa/Świat</span>
          </div>
          <div className="delivery-description">Wysyłka międzynarodowa</div>
        </div>
      </div>
    </div>
  );

  // Renderuj odpowiedni formularz w zależności od typu wysyłki
  const renderCustomerForm = () => {
    if (deliveryType === 'parcel_locker') {
      return renderParcelLockerForm();
    } else if (deliveryType === 'international') {
      return renderInternationalForm();
    } else {
      return renderHomeDeliveryForm();
    }
  };

  // Style inline dla formularza - responsywne
  const isMobile = windowWidth <= 768;
  const isSmallMobile = windowWidth <= 480;
  const isTablet = windowWidth > 768 && windowWidth <= 1024;
  
  const formGroupStyle = { 
    display: 'flex', 
    flexDirection: 'column', 
    marginBottom: isMobile ? '16px' : '20px',
    width: '100%'
  };
  
  const labelStyle = { 
    display: 'block', 
    marginBottom: isMobile ? '6px' : '8px', 
    width: '100%',
    fontWeight: '700',
    color: '#2c2416',
    fontSize: isMobile ? '0.9rem' : '0.95rem',
    textTransform: 'uppercase',
    letterSpacing: '1px',
    fontFamily: "'VT323', monospace"
  };
  
  const inputStyle = { 
    display: 'block', 
    width: '100%',
    padding: isSmallMobile ? '12px' : isMobile ? '14px' : '14px 16px',
    border: '2px solid #d4c4b0',
    borderRadius: '8px',
    fontSize: isSmallMobile ? '1rem' : isMobile ? '1.05rem' : '1rem',
    background: 'white',
    color: '#333',
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.05)',
    WebkitAppearance: 'none', // Dla Safari na iOS
    MozAppearance: 'none', // Dla Firefox
    touchAction: 'manipulation' // Lepsze działanie na urządzeniach dotykowych
  };
  
  const errorInputStyle = {
    ...inputStyle,
    borderColor: '#d32f2f',
    background: '#ffebee'
  };

  // Sprawdź czy wybrany kurier wymaga wyboru punktu odbioru
  const requiresParcelLockerSelection = () => {
    if (!selectedShipping || !selectedShipping.courier) return false;

    // Wszystkie paczkomaty wymagają wyboru z mapy
    return ['inpost_paczkomat', 'dhl_box', 'dpd_pickup'].includes(selectedShipping.courier);
  };

  // Pobierz typ kuriera dla selectora paczkomatu
  const getCourierTypeForSelector = () => {
    if (!selectedShipping || !selectedShipping.courier) return 'inpost';

    if (selectedShipping.courier === 'dhl_box') return 'dhl';
    if (selectedShipping.courier === 'dpd_pickup') return 'dpd';
    return 'inpost';
  };

  // Formularz dla paczkomatu
  const renderParcelLockerForm = () => (
    <div className="customer-form">
      <h3>Dane do odbioru z paczkomatu</h3>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Imię/Ksywa *</label>
        <input
          type="text"
          value={customerData.firstName}
          onChange={(e) => handleInputChange('firstName', e.target.value)}
          className={formErrors.firstName ? 'error' : ''}
          placeholder="Jak mamy Cię nazywać?"
          style={formErrors.firstName ? errorInputStyle : inputStyle}
        />
        {formErrors.firstName && <span className="error-message">{formErrors.firstName}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Telefon * (do odbioru)</label>
        <input
          type="tel"
          value={customerData.phone}
          onChange={(e) => handleInputChange('phone', e.target.value)}
          className={formErrors.phone ? 'error' : ''}
          placeholder="123 456 789"
          style={inputStyle}
        />
        {formErrors.phone && <span className="error-message">{formErrors.phone}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Email *</label>
        <input
          type="email"
          value={customerData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className={formErrors.email ? 'error' : ''}
          placeholder="twoj@email.pl"
          style={inputStyle}
        />
        {formErrors.email && <span className="error-message">{formErrors.email}</span>}
      </div>

      {/* Pokazuj wybór paczkomatu/punktu odbioru - z mapą dla wszystkich kurierów */}
      {requiresParcelLockerSelection() && (
        <div style={formGroupStyle}>
          <label style={labelStyle}>
            Wybierz punkt odbioru {getCourierTypeForSelector().toUpperCase()} *
          </label>
          <ParcelLockerSelector
            onLockerSelect={setSelectedParcelLocker}
            courierType={getCourierTypeForSelector()}
          />
          {selectedParcelLocker && (
            <div style={{ marginTop: '10px', padding: '10px', border: '1px solid #4CAF50', borderRadius: '5px', background: '#f0f8f0' }}>
              <p><strong>Wybrany punkt:</strong> {selectedParcelLocker.name}</p>
              <p><strong>Adres:</strong> {selectedParcelLocker.address}</p>
              <p><strong>Operator:</strong> {selectedParcelLocker.operator}</p>
            </div>
          )}
          {formErrors.parcelLocker && <span className="error-message">{formErrors.parcelLocker}</span>}
        </div>
      )}

      <div style={formGroupStyle}>
        <label style={labelStyle}>Uwagi do zamówienia (opcjonalne)</label>
        <textarea
          value={customerData.notes}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          placeholder="Dodatkowe informacje..."
          rows="3"
          style={{
            ...inputStyle, 
            resize: 'vertical', 
            minHeight: isSmallMobile ? '80px' : '100px',
            touchAction: 'manipulation'
          }}
        />
      </div>
    </div>
  );

  // Formularz dla dostawy do domu
  const renderHomeDeliveryForm = () => (
    <div className="customer-form">
      <h3>Dane do dostawy</h3>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Imię *</label>
        <input
          type="text"
          value={customerData.firstName}
          onChange={(e) => handleInputChange('firstName', e.target.value)}
          className={formErrors.firstName ? 'error' : ''}
          placeholder="Twoje imię"
          style={inputStyle}
        />
        {formErrors.firstName && <span className="error-message">{formErrors.firstName}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Nazwisko *</label>
        <input
          type="text"
          value={customerData.lastName}
          onChange={(e) => handleInputChange('lastName', e.target.value)}
          className={formErrors.lastName ? 'error' : ''}
          placeholder="Twoje nazwisko"
          style={inputStyle}
        />
        {formErrors.lastName && <span className="error-message">{formErrors.lastName}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Email *</label>
        <input
          type="email"
          value={customerData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className={formErrors.email ? 'error' : ''}
          placeholder="twoj@email.pl"
          style={inputStyle}
        />
        {formErrors.email && <span className="error-message">{formErrors.email}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Telefon *</label>
        <input
          type="tel"
          value={customerData.phone}
          onChange={(e) => handleInputChange('phone', e.target.value)}
          className={formErrors.phone ? 'error' : ''}
          placeholder="123 456 789"
          style={inputStyle}
        />
        {formErrors.phone && <span className="error-message">{formErrors.phone}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Adres dostawy *</label>
        <input
          type="text"
          value={customerData.address}
          onChange={(e) => handleInputChange('address', e.target.value)}
          className={formErrors.address ? 'error' : ''}
          placeholder="ul. Przykładowa 123/45"
          style={inputStyle}
        />
        {formErrors.address && <span className="error-message">{formErrors.address}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Miasto *</label>
        <input
          type="text"
          value={customerData.city}
          onChange={(e) => handleInputChange('city', e.target.value)}
          className={formErrors.city ? 'error' : ''}
          placeholder="Warszawa"
          style={inputStyle}
        />
        {formErrors.city && <span className="error-message">{formErrors.city}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Kod pocztowy *</label>
        <input
          type="text"
          value={customerData.postalCode}
          onChange={(e) => handleInputChange('postalCode', e.target.value)}
          className={formErrors.postalCode ? 'error' : ''}
          placeholder="00-000"
          maxLength="6"
          style={inputStyle}
        />
        {formErrors.postalCode && <span className="error-message">{formErrors.postalCode}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Uwagi do zamówienia (opcjonalne)</label>
        <textarea
          value={customerData.notes}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          placeholder="Dodatkowe informacje, np. kod bramy, piętro..."
          rows="3"
          style={{
            ...inputStyle, 
            resize: 'vertical', 
            minHeight: isSmallMobile ? '80px' : '100px',
            touchAction: 'manipulation'
          }}
        />
      </div>
    </div>
  );

  // Formularz dla dostawy zagranicznej
  const renderInternationalForm = () => (
    <div className="customer-form">
      <h3>Dane do dostawy zagranicznej</h3>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Imię *</label>
        <input
          type="text"
          value={customerData.firstName}
          onChange={(e) => handleInputChange('firstName', e.target.value)}
          className={formErrors.firstName ? 'error' : ''}
          placeholder="Twoje imię"
          style={inputStyle}
        />
        {formErrors.firstName && <span className="error-message">{formErrors.firstName}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Nazwisko *</label>
        <input
          type="text"
          value={customerData.lastName}
          onChange={(e) => handleInputChange('lastName', e.target.value)}
          className={formErrors.lastName ? 'error' : ''}
          placeholder="Twoje nazwisko"
          style={inputStyle}
        />
        {formErrors.lastName && <span className="error-message">{formErrors.lastName}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Email *</label>
        <input
          type="email"
          value={customerData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className={formErrors.email ? 'error' : ''}
          placeholder="twoj@email.pl"
          style={inputStyle}
        />
        {formErrors.email && <span className="error-message">{formErrors.email}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Telefon *</label>
        <input
          type="tel"
          value={customerData.phone}
          onChange={(e) => handleInputChange('phone', e.target.value)}
          className={formErrors.phone ? 'error' : ''}
          placeholder="+48 123 456 789"
          style={inputStyle}
        />
        {formErrors.phone && <span className="error-message">{formErrors.phone}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Kraj *</label>
        <select
          value={customerData.country}
          onChange={(e) => handleInputChange('country', e.target.value)}
          style={inputStyle}
        >
          <option value="PL">Polska</option>
          <option value="DE">Niemcy</option>
          <option value="CZ">Czechy</option>
          <option value="SK">Słowacja</option>
          <option value="AT">Austria</option>
          <option value="HU">Węgry</option>
          <option value="LT">Litwa</option>
          <option value="LV">Łotwa</option>
          <option value="EE">Estonia</option>
        </select>
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Adres dostawy *</label>
        <input
          type="text"
          value={customerData.address}
          onChange={(e) => handleInputChange('address', e.target.value)}
          className={formErrors.address ? 'error' : ''}
          placeholder="ul. Przykładowa 123/45"
          style={inputStyle}
        />
        {formErrors.address && <span className="error-message">{formErrors.address}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Miasto *</label>
        <input
          type="text"
          value={customerData.city}
          onChange={(e) => handleInputChange('city', e.target.value)}
          className={formErrors.city ? 'error' : ''}
          placeholder="Berlin"
          style={inputStyle}
        />
        {formErrors.city && <span className="error-message">{formErrors.city}</span>}
      </div>
      
      <div style={formGroupStyle}>
        <label style={labelStyle}>Kod pocztowy *</label>
        <input
          type="text"
          value={customerData.postalCode}
          onChange={(e) => handleInputChange('postalCode', e.target.value)}
          className={formErrors.postalCode ? 'error' : ''}
          placeholder="12345"
          style={inputStyle}
        />
        {formErrors.postalCode && <span className="error-message">{formErrors.postalCode}</span>}
      </div>

      <div style={formGroupStyle}>
        <label style={labelStyle}>Uwagi do zamówienia (opcjonalne)</label>
        <textarea
          value={customerData.notes}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          placeholder="Dodatkowe informacje..."
          rows="3"
          style={{
            ...inputStyle, 
            resize: 'vertical', 
            minHeight: isSmallMobile ? '80px' : '100px',
            touchAction: 'manipulation'
          }}
        />
      </div>
    </div>
  );

  // Oblicz total z wysyłką
  const getTotalWithShipping = () => {
    const baseTotal = parseFloat(total);
    const shippingCost = selectedShipping ? selectedShipping.cost : 0;
    return (baseTotal + shippingCost).toFixed(2);
  };

  // Pobierz koszt wysyłki
  const getShippingCost = () => {
    return selectedShipping ? selectedShipping.cost : 0;
  };

  if (!isOpen) return null;

  const appearance = {
    theme: 'stripe',
  };
  const options = {
    clientSecret,
    appearance,
  };

  return (
    <div className="payment-modal-overlay">
      <div className="payment-modal">
        <div className="modal-header">
          <h2>Finalizacja zamówienia</h2>
          <button 
            className="close-button" 
            onClick={handleCancel}
            disabled={loading}
          >
            ×
          </button>
        </div>

        <div className="modal-content">
          <div className="order-summary">
            <h3>Podsumowanie zamówienia</h3>
            <div className="order-items">
              {cart.map(item => (
                <div key={item.key} className="order-item">
                  <span className="item-name">{item.name}</span>
                  <span className="item-quantity">{item.quantity} × {item.price} zł</span>
                  <span className="item-total">{(item.quantity * parseFloat(item.price)).toFixed(2)} zł</span>
                </div>
              ))}
            </div>
            <div className="order-subtotal">
              <span>Produkty: {total} zł</span>
              {getShippingCost() > 0 && (
                <span>Wysyłka: {getShippingCost().toFixed(2)} zł</span>
              )}
            </div>
            <div className="order-total">
              <strong>Razem: {getTotalWithShipping()} zł</strong>
            </div>
          </div>

          {renderDeliveryTypeSelector()}
          
          {renderCustomerForm()}

          {/* Używaj ShippingSelector dla wszystkich typów dostawy */}
          <div className="shipping-section">
            <ShippingSelector
              cart={cart}
              onShippingSelect={handleShippingSelect}
              selectedShipping={selectedShipping}
              deliveryType={deliveryType}
            />
          </div>

          <div className="payment-section">
            {clientSecret ? (
              <Elements stripe={getStripe()} options={options}>
                <StripeCheckoutForm
                  cart={cart}
                  total={getTotalWithShipping()}
                  shipping={selectedShipping}
                  customerData={customerData}
                  validateForm={validateForm}
                  onCancel={handleCancel}
                />
              </Elements>
            ) : (
              <div className="loading-overlay">
                <div className="loading-spinner"></div>
                <p>Przygotowywanie płatności...</p>
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div className="loading-overlay">
            <div className="loading-spinner"></div>
            <p>Przetwarzanie płatności...</p>
          </div>
        )}
      </div>

      <style jsx>{`
        .payment-modal-overlay {
          font-family: 'Arial', sans-serif;
          background-color: #f0e6d4;
          color: #333;
        }
        .payment-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10;
          padding: 20px;
        }

        .payment-modal {
          background: white;
          border-radius: 16px;
          max-width: 600px;
          max-height: 90vh;
          overflow-y: auto;
          position: relative;
          color: #333 !important;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        }

        .modal-header {
          display: flex;
          justify-content: space-around;
          align-items: center;
          padding: 25px;
          border-bottom: 2px solid #d4c4b0;
          position: sticky;
          top: 0;
          background: #f8f4f0;
          z-index: 10;
        }

        .modal-header h2 {
          margin: 0;
          color: #2c2416;
          font-size: 1.8rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 3px;
        }

        .close-button {
          background: none;
          border: none;
          font-size: 2rem;
          cursor: pointer;
          color: #8b7355;
          padding: 0;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 8px;
          transition: all 0.2s;
        }

        .close-button:hover:not(:disabled) {
          background: rgba(139, 115, 85, 0.1);
          color: #6b5a45;
        }

        .close-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .modal-content {
          padding: 30px;
        }

        .order-summary {
          margin-bottom: 30px;
          padding: 25px;
          background: #f8f4f0;
          border-radius: 12px;
          color: #333;
          border: 2px solid #d4c4b0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .order-summary h3 {
          margin: 0 0 20px 0;
          color: #2c2416;
          font-size: 1.3rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 2px;
          text-align: center;
        }

        .order-items {
          margin-bottom: 15px;
        }

        .order-item {
          display: grid;
          grid-template-columns: 2fr, 1fr, 1fr;
          gap: 10px;
          padding: 8px 0;
          border-bottom: 1px solid #eee;
          color: #333;
        }

        .order-item:last-child {
          border-bottom: none;
        }

        .item-name {
          font-weight: 500;
        }

        .item-quantity {
          color: #666;
          text-align: right;
        }

        .item-total {
          font-weight: 600;
          text-align: right;
        }

        .order-subtotal {
          display: flex;
          justify-content: space-between;
          padding: 10px 0;
          border-top: 1px solid #eee;
          color: #666;
        }

        .order-total {
          text-align: right;
          font-size: 1.3rem;
          padding-top: 15px;
          border-top: 2px solid #d4c4b0;
          color: #2c2416;
          font-weight: 700;
        }

        .delivery-type-selector {
          margin-bottom: 30px;
          padding: 25px;
          background: #afa490;
          border-radius: 12px;
          border: 2px solid #d4c4b0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .delivery-type-selector h3 {
          margin: 0 0 25px 0;
          color: #2c2416;
          font-size: 1.3rem;
          text-align: center;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 2px;
        }

        .delivery-options {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
        }

        .delivery-option {
          padding: 25px 20px;
          border: 2px solid #d4c4b0;
          border-radius: 12px;
          text-align: center;
          cursor: pointer !important;
          transition: all 0.3s ease;
          background: white;
          user-select: none;
          position: relative;
          overflow: hidden;
        }

        .delivery-option *,
        .delivery-icon,
        .delivery-label,
        .delivery-description {
          cursor: pointer !important;
          user-select: none;
        }

        .delivery-option:hover {
          border-color: #8b7355;
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(139, 115, 85, 0.15);
          background: #fffcf8;
        }

        .delivery-option.active {
          border-color: #8b7355;
          background: #f5ede4;
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(139, 115, 85, 0.2);
        }

        .delivery-header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 8px;
          justify-content: center;
        }

        .delivery-icon {
          font-size: 2.2rem;
          margin-bottom: 0;
          margin-right: 8px;
          display: inline-block;
        }

        .delivery-label {
          font-weight: 700;
          color: #333 !important;
          margin-bottom: 0;
          font-size: 1rem !important;
          font-family: 'VT323', monospace !important;
          letter-spacing: 0.5px;
          text-transform: uppercase;
        }

        .delivery-description {
          font-size: 0.85rem;
          color: #333 !important;
          font-weight: 500;
          text-align: left;
        }

        .delivery-option.active .delivery-label {
          color: #6b5a45 !important;
        }

        .delivery-option.active .delivery-description {
          color: #6b5a45 !important;
          font-weight: 600;
        }

        .customer-form {
          margin-bottom: 30px;
          padding: 30px;
          background: #f8f4f0;
          border-radius: 12px;
          border: 2px solid #d4c4b0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }
        
        /* Bardziej specyficzne selektory dla pewności */
        .payment-modal .customer-form .form-group {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          width: 100% !important;
        }
        
        .payment-modal .customer-form .form-group > label {
          display: block !important;
          width: 100% !important;
          text-align: left !important;
          margin-bottom: 8px !important;
        }
        
        .payment-modal .customer-form .form-group > input,
        .payment-modal .customer-form .form-group > textarea,
        .payment-modal .customer-form .form-group > select {
          display: block !important;
          width: 100% !important;
          margin-top: 0 !important;
        }

        .customer-form h3 {
          margin: 0 0 25px 0;
          color: #333;
          font-size: 1.2rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          text-align: center;
          padding-bottom: 15px;
          border-bottom: 2px solid #d4c4b0;
        }

        .form-row {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 0;
        }

        .form-group {
          display: flex !important;
          flex-direction: column !important;
          margin-bottom: 20px;
          width: 100%;
        }

        .form-group label {
          display: block !important;
          width: 100% !important;
          margin-bottom: 8px !important;
          font-weight: 700;
          color: #2c2416;
          font-size: 0.95rem;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-family: 'VT323', monospace;
          float: none !important;
          clear: both !important;
        }

        .form-group input,
        .form-group textarea,
        .form-group select {
          display: block !important;
          width: 100% !important;
          padding: 14px 16px;
          border: 2px solid #d4c4b0;
          border-radius: 8px;
          font-size: 1rem;
          transition: all 0.2s;
          background: white;
          color: #333;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          box-shadow: inset 0 1px 3px rgba(0,0,0,0.05);
          margin: 0 !important;
          float: none !important;
          clear: both !important;
        }

        .form-group input:focus,
        .form-group textarea:focus,
        .form-group select:focus {
          outline: none;
          border-color: #8b7355;
          box-shadow: 0 0 0 3px rgba(139, 115, 85, 0.15);
          background: #fffcf8;
        }

        .form-group input.error,
        .form-group textarea.error,
        .form-group select.error {
          border-color: #d32f2f;
          background: #ffebee;
        }

        .error-message {
          color: #d32f2f;
          font-size: 0.85rem;
          margin-top: 5px;
        }

        .form-group textarea {
          resize: vertical;
          min-height: 100px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .shipping-section {
          margin-bottom: 20px;
          padding: 20px;
          background: #fafafa;
          border-radius: 8px;
          border: 1px solid #e1e1e1;
        }

        .static-shipping {
          margin-bottom: 20px;
          padding: 25px;
          background: #ded4c0;
          border-radius: 12px;
          border: 2px solid #d4c4b0;
          box-shadow: 0 2px 8px rgba(0,0,0,0.05);
        }

        .static-shipping h4 {
          margin: 0 0 20px 0;
          color: #2c2416;
          font-size: 1.2rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 1.5px;
        }

        .static-shipping .shipping-option {
          border: 2px solid #0070f3;
          border-radius: 8px;
          padding: 15px;
          background: #f0f8ff;
          cursor: default;
        }

        .static-shipping .option-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }

        .static-shipping .option-main {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          flex: 1;
        }

        .static-shipping .option-details {
          flex: 1;
        }

        .static-shipping .option-label {
          font-weight: 600;
          color: #333;
          margin-bottom: 5px;
        }

        .static-shipping .option-info {
          font-size: 0.9rem;
          color: #666;
        }

        .static-shipping .option-price {
          font-weight: 700;
          color: #0070f3;
          font-size: 1.1rem;
        }

        .payment-section {
          border-top: 1px solid #e1e1e1;
          padding-top: 20px;
          color: #333;
        }

        .loading-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(255, 255, 255, 0.9);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          border-radius: 12px;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #0070f3;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 15px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        /* Tablety i małe laptopy */
        @media (max-width: 1024px) {
          .delivery-options {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
          }
        }

        /* Tablety pionowo */
        @media (max-width: 768px) {
          .payment-modal-overlay {
            padding: 15px;
          }

          .payment-modal {
            max-height: 95vh;
          }

          .modal-header {
            padding: 15px;
          }

          .modal-header h2 {
            font-size: 1.3rem;
          }

          .modal-content {
            padding: 15px;
          }

          .order-item {
            grid-template-columns: 1fr, 1fr, 1fr;
              gap: 8px;
            padding: 10px 0;
          }

          .item-quantity,
          .item-total {
            text-align: left;
          }

          .form-row {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 0;
          }

          .delivery-options {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .delivery-option {
            padding: 18px;
          }

          .delivery-header {
            gap: 8px;
          }

          .delivery-icon {
            font-size: 1.8rem;
          }

          .delivery-label {
            font-size: 0.8rem !important;
          }

          .delivery-description {
            font-size: 0.9rem;
          }

          .form-group input,
          .form-group textarea,
          .form-group select {
            padding: 14px;
            font-size: 1.05rem;
          }

          .form-group label {
            font-size: 0.95rem;
            margin-bottom: 8px;
          }
        }

        /* Małe telefony */
        @media (max-width: 480px) {
          .payment-modal-overlay {
            padding: 10px;
          }

          .payment-modal {
            max-height: 98vh;
            border-radius: 8px;
          }

          .modal-header {
            padding: 12px;
          }

          .modal-header h2 {
            font-size: 1.1rem;
          }

          .modal-content {
            padding: 12px;
          }

          .delivery-option {
            padding: 15px;
          }

          .delivery-header {
            gap: 6px;
          }

          .delivery-icon {
            font-size: 1.6rem;
          }

          .delivery-label {
            font-size: 0.75rem !important;
          }

          .delivery-description {
            font-size: 0.85rem;
          }

          .form-group input,
          .form-group textarea,
          .form-group select {
            padding: 12px;
            font-size: 1rem;
          }

          .order-summary,
          .delivery-type-selector,
          .customer-form,
          .shipping-section,
          .static-shipping {
            padding: 15px;
            margin-bottom: 15px;
          }
        }
      `}</style>
    </div>

  );
};

export default PaymentModal;
