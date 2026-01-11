import path from 'path';
import { promises as fs } from 'fs';

export default async function handler(req, res) {
  const jsonDirectory = path.join(process.cwd(), 'data');
  const filePath = path.join(jsonDirectory, 'stations.json');

  if (req.method === 'GET') {
    try {
      const fileContents = await fs.readFile(filePath, 'utf8');
      res.status(200).json(JSON.parse(fileContents));
    } catch (error) {
      res.status(500).json({ message: 'Nie udało się odczytać pliku stacji.' });
    }
  } else if (req.method === 'POST') {
    try {
      const { name, url, genre } = req.body;

      if (!name || !url || !genre) {
        return res.status(400).json({ message: 'Wszystkie pola są wymagane.' });
      }

      const fileContents = await fs.readFile(filePath, 'utf8');
      const stations = JSON.parse(fileContents);

      const newStation = {
        id: Date.now().toString(), // Prosty sposób na unikalne ID
        name: name.trim(),
        url: url.trim(),
        genre: genre.trim(),
      };

      stations.push(newStation);

      await fs.writeFile(filePath, JSON.stringify(stations, null, 2));

      res.status(201).json(newStation);
    } catch (error) {
      res.status(500).json({ message: 'Nie udało się zapisać stacji.' });
    }
  } else {
    res.setHeader('Allow', ['GET', 'POST']);
    res.status(405).end(`Method ${req.method} Not Allowed`);
  }
}
