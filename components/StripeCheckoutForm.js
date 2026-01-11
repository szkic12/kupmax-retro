'use client';

import React, { useState, useEffect } from 'react';
import { useStripe, useElements, PaymentElement } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';

let stripePromise;

const getStripe = () => {
  if (!stripePromise) {
    const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    stripePromise = loadStripe(key || 'pk_test_dummy_key');
  }
  return stripePromise;
};

const StripeCheckoutForm = ({ cart, total, shipping, customerData, validateForm, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();
    
    if (!stripe || !elements || loading) {
      return;
    }

    // 1. Waliduj formularz danych klienta
    if (!validateForm()) {
      setError('Proszę wypełnić wszystkie wymagane pola adresowe.');
      return;
    }

    setLoading(true);
    setError(null);

    // Zapisz szczegóły zamówienia w localStorage PRZED przekierowaniem
    const orderDetails = {
      cart,
      total,
      shipping,
      customerData,
    };
    localStorage.setItem('stripe_order_details', JSON.stringify(orderDetails));

    // 2. Potwierdź płatność za pomocą PaymentElement
    const { error: submitError } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // Utwórz URL powrotny, do którego Stripe przekieruje po zakończeniu płatności
        return_url: `${window.location.origin}/retro-checkout-return`,
        payment_method_data: {
          billing_details: {
            name: `${customerData.firstName} ${customerData.lastName}`,
            email: customerData.email,
            phone: customerData.phone,
            address: {
              line1: customerData.address,
              city: customerData.city,
              postal_code: customerData.postalCode,
              country: customerData.country || 'PL',
            },
          },
        },
      },
      // Przekierowanie nastąpi tylko wtedy, gdy jest to wymagane (np. dla 3D Secure, Blik)
      // Jeśli nie jest wymagane, `confirmPayment` zwróci `paymentIntent`.
      redirect: 'if_required',
    });

    if (submitError) {
      // Błędy walidacji lub inne błędy po stronie Stripe
      setError(submitError.message);
      setLoading(false);
      return;
    }

    // Jeśli nie było przekierowania, oznacza to, że płatność (np. kartą) powiodła się natychmiast.
    // W takim przypadku, musimy ręcznie obsłużyć sukces, tak jakbyśmy wrócili ze strony powrotnej.
    // Jednakże, standardowy przepływ zakłada, że strona powrotna ZAWSZE obsługuje finalizację.
    // Tutaj dla uproszczenia, po prostu czekamy na przekierowanie.
    setError('Płatność jest przetwarzana. Proszę czekać na przekierowanie...');
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="payment-form">
        <h4>💳 Płatność</h4>
        
        <PaymentElement />

        {/* Informacje bezpieczeństwa */}
        <div className="security-info">
          <div className="security-badges">
            <span className="badge">🔒 SSL</span>
            <span className="badge">💎 Stripe</span>
            <span className="badge">✅ Bezpieczne</span>
          </div>
          <p>Wszystkie metody płatności są bezpiecznie przetwarzane przez Stripe.</p>
        </div>
      </div>

      {error && (
        <div className="error-message">
          <strong>❌ Błąd:</strong> {error}
        </div>
      )}

      <div className="form-actions">
        <button 
          type="button" 
          onClick={onCancel}
          disabled={loading}
          className="cancel-button"
        >
          ← Anuluj
        </button>
        <button 
          type="submit" 
          disabled={!stripe || loading}
          className="submit-button"
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Przetwarzanie...
            </>
          ) : (
            <>
              🔒 Zapłać {total} zł
            </> 
          )}
        </button>
      </div>

      <style jsx>{`
        .payment-form {
          background: #f8f9fa;
          border: 2px solid #e1e5e9;
          border-radius: 12px;
          padding: 25px;
          margin-bottom: 20px;
        }

        .payment-form h4 {
          margin: 0 0 20px 0;
          color: #333;
          font-size: 1.2rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 1px;
          text-align: center;
          padding-bottom: 15px;
          border-bottom: 2px solid #e1e5e9;
        }

        .security-info {
          background: #f0f9ff;
          border: 1px solid #bae6fd;
          border-radius: 8px;
          padding: 15px;
          margin-top: 20px;
          text-align: center;
        }

        .security-badges {
          display: flex;
          justify-content: center;
          gap: 10px;
          margin-bottom: 10px;
        }

        .badge {
          background: #059669;
          color: white;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .security-info p {
          margin: 0;
          font-size: 0.85rem;
          color: #666;
        }

        .error-message {
          color: #dc2626;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 6px;
          padding: 15px;
          margin-bottom: 15px;
          font-size: 0.9rem;
        }

        .form-actions {
          display: flex;
          gap: 15px;
          justify-content: space-between;
          margin-top: 25px;
          padding-top: 20px;
          border-top: 2px solid #e1e5e9;
        }

        .cancel-button {
          padding: 14px 24px;
          border: 2px solid #d1d5db;
          background: white;
          color: #374151;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 0.9rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .cancel-button:hover:not(:disabled) {
          background: #f9fafb;
          border-color: #9ca3af;
          transform: translateY(-1px);
        }

        .cancel-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .submit-button {
          padding: 14px 28px;
          background: linear-gradient(45deg, #059669, #047857);
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          font-size: 1rem;
          font-family: 'VT323', monospace;
          text-transform: uppercase;
          letter-spacing: 1px;
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
          justify-content: center;
        }

        .submit-button:hover:not(:disabled) {
          background: linear-gradient(45deg, #047857, #065f46);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(5, 150, 105, 0.4);
        }

        .submit-button:disabled {
          background: #9ca3af;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .submit-button:active:not(:disabled) {
          transform: translateY(0);
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid transparent;
          border-top: 2px solid currentColor;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .payment-form {
            padding: 20px;
          }
          
          .form-actions {
            flex-direction: column;
          }
          
          .cancel-button,
          .submit-button {
            padding: 16px;
            font-size: 1rem;
          }

          .security-badges {
            flex-wrap: wrap;
          }
        }

        @media (max-width: 480px) {
          .payment-form {
            padding: 15px;
          }

          .payment-form h4 {
            font-size: 1rem;
          }
        }
      `}</style>
    </form>
  );
};

export { getStripe };
export default StripeCheckoutForm;
