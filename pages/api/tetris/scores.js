import TetrisS3Service from '../../../lib/tetris-s3-service';

export default async function handler(req, res) {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    try {
      const { scores, success, error } = await TetrisS3Service.getScores();
      if (!success) {
        return res.status(500).json({ success: false, error });
      }
      return res.status(200).json({ success: true, scores });
    } catch (error) {
      console.error('Error in GET /api/tetris/scores:', error);
      return res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
  }

  if (req.method === 'POST') {
    try {
      const { name, score } = req.body;

      // Basic validation
      if (!name || typeof name !== 'string' || name.trim().length === 0 || name.length > 15) {
        return res.status(400).json({ success: false, error: 'Invalid name provided.' });
      }
      if (!score || typeof score !== 'number' || score < 0) {
        return res.status(400).json({ success: false, error: 'Invalid score provided.' });
      }

      const newScore = {
        name: name.trim(),
        score,
        date: new Date().toISOString(),
      };

      const { scores, success, error } = await TetrisS3Service.addScore(newScore);

      if (!success) {
        return res.status(500).json({ success: false, error });
      }

      return res.status(201).json({ success: true, scores });

    } catch (error) {
      console.error('Error in POST /api/tetris/scores:', error);
      return res.status(500).json({ success: false, error: 'Internal Server Error' });
    }
  }

  // Handle other methods
  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).end(`Method ${req.method} Not Allowed`);
}
