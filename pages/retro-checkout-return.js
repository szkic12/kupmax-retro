import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { getStripe } from '../components/StripeCheckoutForm';

const CheckoutReturn = () => {
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Trwa weryfikacja płatności...');
  const router = useRouter();

  useEffect(() => {
    const verifyPayment = async () => {
      const stripe = await getStripe();
      const clientSecret = new URLSearchParams(window.location.search).get(
        'payment_intent_client_secret'
      );

      if (!clientSecret) {
        setStatus('error');
        setMessage('Brak klucza płatności. Prosimy o kontakt z obsługą.');
        return;
      }

      const { paymentIntent } = await stripe.retrievePaymentIntent(clientSecret);

      if (!paymentIntent) {
        setStatus('error');
        setMessage('Nie znaleziono intencji płatności. Prosimy o kontakt z obsługą.');
        return;
      }

      switch (paymentIntent.status) {
        case 'succeeded':
          setStatus('succeeded');
          setMessage('Płatność zakończona sukcesem! Finalizowanie zamówienia...');
          
          // Tutaj powinniśmy mieć dane zamówienia, aby je utworzyć.
          // W tym przepływie, dane formularza są tracone po przekierowaniu.
          // To jest ograniczenie tego podejścia. Idealnie, dane zamówienia
          // powinny być zapisane w stanie tymczasowym (np. localStorage) przed przekierowaniem.
          // Na teraz, zakładamy, że backend może mieć te dane lub tworzymy zamówienie z tym, co mamy.

          // Próbujemy odzyskać dane z localStorage (jeśli zostały tam zapisane)
          const orderDetails = JSON.parse(localStorage.getItem('stripe_order_details') || '{}');

          try {
            const orderResponse = await fetch('/api/orders/create', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                paymentIntentId: paymentIntent.id,
                items: orderDetails.cart || [],
                total: orderDetails.total || (paymentIntent.amount / 100).toFixed(2),
                shipping: orderDetails.shipping || {},
                customer: orderDetails.customerData || {},
              }),
            });

            if (orderResponse.ok) {
              const orderData = await orderResponse.json();
              localStorage.removeItem('stripe_order_details'); // Wyczyść dane po użyciu
              // Przekieruj na stronę podziękowania
              const orderParams = new URLSearchParams();
              if (orderData && orderData.order) {
                orderParams.append('orderId', orderData.order.id);
                orderParams.append('orderNumber', orderData.order.number);
                orderParams.append('total', orderData.order.total);
              }
              router.push(`/retro-thank-you?${orderParams.toString()}`);
            } else {
              const errorData = await orderResponse.json();
              throw new Error(errorData.error || 'Nie udało się utworzyć zamówienia w systemie.');
            }
          } catch (orderError) {
            setStatus('error');
            setMessage(`Krytyczny błąd: Płatność została pobrana, ale nie udało się utworzyć zamówienia w naszym systemie. Prosimy o natychmiastowy kontakt z obsługą, podając ID płatności: ${paymentIntent.id}`);
          }
          break;

        case 'processing':
          setStatus('processing');
          setMessage('Twoja płatność jest przetwarzana. Otrzymasz powiadomienie o wyniku.');
          break;

        case 'requires_payment_method':
          setStatus('error');
          setMessage('Płatność nie powiodła się. Prosimy spróbować ponownie.');
          // Można by przekierować z powrotem do koszyka
          setTimeout(() => router.push('/retro-portal'), 5000);
          break;

        default:
          setStatus('error');
          setMessage('Wystąpił nieoczekiwany błąd. Prosimy spróbować ponownie.');
          setTimeout(() => router.push('/retro-portal'), 5000);
          break;
      }
    };

    verifyPayment();
  }, [router]);

  // Zapisywanie danych do localStorage w PaymentModal
  // To jest kluczowy brakujący element. Musimy zmodyfikować PaymentModal, aby to robił.
  // Poniższy kod jest tylko ilustracją, jak to powinno działać.
  // W `StripeCheckoutForm.js`, w `handleSubmit` przed `stripe.confirmPayment`:
  /*
    const orderDetails = {
      cart,
      total,
      shipping,
      customerData,
    };
    localStorage.setItem('stripe_order_details', JSON.stringify(orderDetails));
  */

  return (
    <div style={styles.container}>
      <div style={styles.box}>
        <h1 style={styles.header}>{status === 'loading' && 'Weryfikacja...'}</h1>
        <h1 style={styles.header}>{status === 'succeeded' && 'Sukces!'}</h1>
        <h1 style={styles.header}>{status === 'processing' && 'Przetwarzanie...'}</h1>
        <h1 style={styles.header}>{status === 'error' && 'Błąd!'}</h1>
        <p style={styles.message}>{message}</p>
        {status === 'loading' && <div style={styles.spinner}></div>}
      </div>
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#f0e6d4',
    fontFamily: 'Arial, sans-serif',
  },
  box: {
    padding: '40px',
    borderRadius: '16px',
    background: 'white',
    maxWidth: '500px',
    textAlign: 'center',
    boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
  },
  header: {
    fontSize: '2rem',
    fontFamily: 'VT323, monospace',
    color: '#2c2416',
    marginBottom: '20px',
  },
  message: {
    fontSize: '1rem',
    color: '#333',
    lineHeight: '1.5',
  },
  spinner: {
    margin: '20px auto',
    width: '40px',
    height: '40px',
    border: '4px solid #f3f3f3',
    borderTop: '4px solid #0070f3',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  // Keyframes for spinner animation needs to be global or handled by a CSS-in-JS library
  // For simplicity, we assume a global style or it might not animate without one.
};

export default CheckoutReturn;
