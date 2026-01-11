import path from 'path';
import { promises as fs } from 'fs';

export default async function handler(req, res) {
  const { id } = req.query;
  const jsonDirectory = path.join(process.cwd(), 'data');
  const filePath = path.join(jsonDirectory, 'stations.json');

  try {
    const fileContents = await fs.readFile(filePath, 'utf8');
    let stations = JSON.parse(fileContents);
    const stationIndex = stations.findIndex(station => station.id === id);

    if (stationIndex === -1) {
      return res.status(404).json({ message: 'Nie znaleziono stacji.' });
    }

    if (req.method === 'DELETE') {
      stations.splice(stationIndex, 1);
      await fs.writeFile(filePath, JSON.stringify(stations, null, 2));
      res.status(200).json({ message: 'Stacja została usunięta.' });
    } else if (req.method === 'PUT') {
      const { name, url, genre } = req.body;
      if (!name || !url || !genre) {
        return res.status(400).json({ message: 'Wszystkie pola są wymagane.' });
      }

      const updatedStation = {
        ...stations[stationIndex],
        name: name.trim(),
        url: url.trim(),
        genre: genre.trim(),
      };

      stations[stationIndex] = updatedStation;

      await fs.writeFile(filePath, JSON.stringify(stations, null, 2));

      res.status(200).json(updatedStation);
    } else {
      res.setHeader('Allow', ['DELETE', 'PUT']);
      res.status(405).end(`Method ${req.method} Not Allowed`);
    }
  } catch (error) {
    res.status(500).json({ message: 'Błąd serwera.' });
  }
}
