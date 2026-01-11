import axios from 'axios';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const base = process.env.WORDPRESS_REST_URL || 'https://api.kupmax.pl/wp-json';
    const user = process.env.WP_GB_USER;
    const appPass = process.env.WP_GB_APP_PASS; // Application Password for basic auth

    if (!user || !appPass) {
      return res.status(500).json({ error: 'Guestbook credentials missing' });
    }

    const { nickname, message, product_ref } = req.body || {};
    if (!nickname || !message) {
      return res.status(400).json({ error: 'Missing nickname or message' });
    }
    if (String(message).length > 280) {
      return res.status(400).json({ error: 'Message too long (max 280)' });
    }

    // Basic content sanitization (server-side)
    const cleanNickname = String(nickname).replace(/<[^>]*>/g, '').slice(0, 40);
    const cleanMessage = String(message).replace(/<[^>]*>/g, '').slice(0, 280);
    const meta = {};
    if (product_ref) meta.product_ref = String(product_ref).slice(0, 120);

    const url = new URL('/wp/v2/guestbook_entry', base);
    let payload = {
      status: 'pending',
      title: cleanNickname,
      content: cleanMessage,
      meta,
    };

    let response = await axios.post(url.toString(), payload, {
      auth: { username: user, password: appPass },
      headers: { 'Content-Type': 'application/json' },
      timeout: 8000,
      validateStatus: () => true,
    });

    if (response.status >= 200 && response.status < 300) {
      return res.status(200).json({ success: true, id: response.data?.id });
    }

    // Jeśli błąd może dotyczyć metadanych (często gdy meta nie jest zarejestrowane w CPT), spróbuj ponownie bez meta
    const isMetaError = response?.data?.code?.includes('meta') || /meta/i.test(response?.data?.message || '');
    if (isMetaError && Object.keys(meta).length > 0) {
      try {
        payload = { status: 'pending', title: cleanNickname, content: cleanMessage };
        response = await axios.post(url.toString(), payload, {
          auth: { username: user, password: appPass },
          headers: { 'Content-Type': 'application/json' },
          timeout: 8000,
          validateStatus: () => true,
        });
        if (response.status >= 200 && response.status < 300) {
          return res.status(200).json({ success: true, id: response.data?.id, note: 'saved_without_meta' });
        }
      } catch {
        // fallthrough to final error
      }
    }

    return res.status(response.status).json({ 
      error: response.data?.message || 'Create failed',
      status: response.status,
      code: response.data?.code || null
    });
  } catch (err) {
    console.error('Guestbook create error:', err.message);
    return res.status(500).json({ error: 'Server error', message: err.message });
  }
}


