'use client';

import React, { useState, useEffect } from 'react';

const ShippingSelector = ({ cart, onShippingSelect, selectedShipping, deliveryType = 'home' }) => {
  const [shippingOptions, setShippingOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (cart && cart.length > 0) {
      calculateShipping();
    }
  }, [cart, deliveryType]);

  const calculateShipping = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/shipping/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: cart.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            // Domyślne wymiary - w przyszłości można pobierać z WooCommerce
            length: 15, // cm
            width: 10,  // cm  
            height: 5,  // cm
            weight: 0.5 // kg
          })),
          deliveryType: deliveryType
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setShippingOptions(data.options);
        
        // Automatycznie wybierz najtańszą opcję
        if (data.options.length > 0 && !selectedShipping) {
          onShippingSelect(data.options[0]);
        }
      } else {
        throw new Error(data.error || 'Błąd obliczania wysyłki');
      }
    } catch (err) {
      setError(err.message);
      console.error('Shipping calculation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleShippingChange = (option) => {
    onShippingSelect(option);
  };

  if (loading) {
    return (
      <div className="shipping-selector">
        <h4>Sposób dostawy</h4>
        <div className="shipping-loading">
          <div className="spinner"></div>
          <span>Obliczanie kosztów wysyłki...</span>
        </div>
        
        <style jsx>{`
          .shipping-loading {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 15px;
            color: #666;
          }
          .spinner {
            width: 20px;
            height: 20px;
            border: 2px solid #f3f3f3;
            border-top: 2px solid #0070f3;
            border-radius: 50%;
            animation: spin 1s linear infinite;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="shipping-selector">
        <h4>Sposób dostawy</h4>
        <div className="shipping-error">
          <p>❌ {error}</p>
          <button onClick={calculateShipping} className="retry-button">
            Spróbuj ponownie
          </button>
        </div>
        
        <style jsx>{`
          .shipping-error {
            padding: 15px;
            background: #ffebee;
            border: 1px solid #ffcdd2;
            border-radius: 6px;
            color: #d32f2f;
          }
          .retry-button {
            margin-top: 10px;
            padding: 8px 16px;
            background: #0070f3;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
          }
          .retry-button:hover {
            background: #0051a8;
          }
        `}</style>
      </div>
    );
  }

  const getDeliveryTitle = () => {
    switch(deliveryType) {
      case 'parcel_locker':
        return 'Wybierz przewoźnika - Paczkomat';
      case 'international':
        return 'Wybierz przewoźnika - Europa/Świat';
      default:
        return 'Wybierz przewoźnika - Kurier';
    }
  };

  return (
    <div className="shipping-selector">
      <h4>{getDeliveryTitle()}</h4>
      
      {shippingOptions.length === 0 ? (
        <div className="no-shipping">
          <p>Brak dostępnych opcji wysyłki</p>
        </div>
      ) : (
        <div className="shipping-options">
          {shippingOptions.map((option) => (
            <div 
              key={option.id} 
              className={`shipping-option ${selectedShipping?.id === option.id ? 'selected' : ''}`}
              onClick={() => handleShippingChange(option)}
            >
              <div className="option-content">
                <div className="option-main">
                  <input
                    type="radio"
                    name="shipping"
                    value={option.id}
                    checked={selectedShipping?.id === option.id}
                    onChange={() => handleShippingChange(option)}
                  />
                  <div className="option-details">
                    <div className="option-label">{option.label}</div>
                    {option.packages > 1 && (
                      <div className="option-info">
                        📦 {option.packages} paczek
                      </div>
                    )}
                  </div>
                </div>
                <div className="option-price">
                  {option.cost.toFixed(2)} zł
                </div>
              </div>
              
              {option.boxes && option.boxes.length > 0 && selectedShipping?.id === option.id && (
                <div className="option-breakdown">
                  <small>Szczegóły:</small>
                  {option.boxes.map((box, idx) => (
                    <div key={idx} className="box-detail">
                      • {box.name}: {box.cost.toFixed(2)} zł ({box.items} produktów)
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <style jsx>{`
        .shipping-selector {
          margin-bottom: 20px;
        }
        
        .shipping-selector h4 {
          margin: 0 0 15px 0;
          color: #333;
          font-size: 1.1rem;
        }
        
        .shipping-options {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        
        .shipping-option {
          border: 2px solid #e1e1e1;
          border-radius: 8px;
          padding: 15px;
          cursor: pointer;
          transition: all 0.2s;
          background: white;
        }
        
        .shipping-option:hover {
          border-color: #ccc;
          background: #f9f9f9;
        }
        
        .shipping-option.selected {
          border-color: #0070f3;
          background: #f0f8ff;
        }
        
        .option-content {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
        }
        
        .option-main {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          flex: 1;
        }
        
        .option-main input[type="radio"] {
          margin-top: 2px;
        }
        
        .option-details {
          flex: 1;
        }
        
        .option-label {
          font-weight: 600;
          color: #333;
          margin-bottom: 5px;
        }
        
        .option-info {
          font-size: 0.9rem;
          color: #666;
        }
        
        .option-price {
          font-weight: 700;
          color: #0070f3;
          font-size: 1.1rem;
        }
        
        .option-breakdown {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 1px solid #e1e1e1;
          font-size: 0.85rem;
          color: #666;
        }
        
        .box-detail {
          margin-top: 5px;
          padding-left: 10px;
        }
        
        .no-shipping {
          padding: 20px;
          text-align: center;
          color: #666;
          background: #f5f5f5;
          border-radius: 6px;
        }

        @media (max-width: 768px) {
          .option-content {
            flex-direction: column;
            gap: 10px;
          }
          
          .option-price {
            align-self: flex-end;
          }
        }
      `}</style>
    </div>
  );
};

export default ShippingSelector;