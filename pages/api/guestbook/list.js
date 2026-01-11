import axios from 'axios';

export default async function handler(req, res) {
  try {
    const base = process.env.WORDPRESS_REST_URL || 'https://api.kupmax.pl/wp-json';

    const url = new URL('/wp/v2/guestbook_entry', base);
    url.searchParams.set('status', 'publish');
    url.searchParams.set('per_page', '3');
    url.searchParams.set('_fields', 'id,title,content,date');

    const response = await axios.get(url.toString(), { timeout: 8000 });

    const items = (response.data || []).map((post) => ({
      id: post.id,
      nickname: post.title?.rendered || 'Gość',
      message: post.content?.rendered || '',
      date: post.date,
    }));

    return res.status(200).json({ entries: items });
  } catch (err) {
    console.error('Guestbook list error:', err.message);
    return res.status(200).json({
      entries: [
        { id: 1, nickname: 'Gość', message: 'Witaj na KupMax Retro!', date: new Date().toISOString() },
      ],
      note: 'fallback',
    });
  }
}


