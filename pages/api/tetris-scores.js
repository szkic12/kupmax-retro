import tetrisS3Service from '../../lib/tetris-s3-service';

export default async function handler(req, res) {
  // Set cache-control headers to prevent caching
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'GET') {
    try {
      const { success, scores, error } = await tetrisS3Service.getScores();
      if (success) {
        res.status(200).json({ scores });
      } else {
        res.status(500).json({ error: error || 'Failed to fetch scores.' });
      }
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  } else if (req.method === 'POST') {
    try {
      const { name, score } = req.body;
      if (!name || typeof score !== 'number') {
        return res.status(400).json({ error: 'Invalid score data. Name and score are required.' });
      }

      const newScore = { name, score };
      const { success, scores, error } = await tetrisS3Service.addScore(newScore);

      if (success) {
        res.status(200).json({ scores });
      } else {
        res.status(500).json({ error: error || 'Failed to save score.' });
      }
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}