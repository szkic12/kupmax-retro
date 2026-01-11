export default async function handler(req, res) {
  const { lat, lon, operator } = req.query;

  if (!lat || !lon) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  if (!isNumeric(lat) || !isNumeric(lon)) {
    return res.status(400).json({ error: 'Latitude and longitude must be numeric' });
  }

  try {
    // Jeśli mamy WordPress API, użyj go
    const wordpressUrl = process.env.WORDPRESS_API_URL || 'https://api.kupmax.pl';

    // Najpierw spróbuj WordPress API
    try {
      const wpUrl = `${wordpressUrl}/wp-json/kupmax-shipping/v1/lockers?lat=${lat}&lon=${lon}${operator ? `&operator=${operator}` : ''}`;
      const response = await fetch(wpUrl);

      if (response.ok) {
        const data = await response.json();
        return res.status(200).json(data);
      }
    } catch (wpError) {
      console.log('WordPress API unavailable, using Overpass API directly');
    }

    // Fallback: użyj Overpass API bezpośrednio
    const radius = 10000; // 10 km
    const lat_deg_offset = radius / 111000;
    const lon_deg_offset = radius / (111000 * Math.cos((parseFloat(lat) * Math.PI) / 180));

    const min_lat = parseFloat(lat) - lat_deg_offset;
    const max_lat = parseFloat(lat) + lat_deg_offset;
    const min_lon = parseFloat(lon) - lon_deg_offset;
    const max_lon = parseFloat(lon) + lon_deg_offset;

    // Query dla różnych operatorów
    let operatorFilter = '';
    if (operator) {
      const operatorMap = {
        'inpost': 'InPost',
        'dhl': 'DHL',
        'dpd': 'DPD',
        'poczta': 'Poczta Polska'
      };
      const operatorName = operatorMap[operator.toLowerCase()] || operator;
      operatorFilter = `["operator"="${operatorName}"]`;
    }

    const overpassQuery = `
      [out:json][timeout:30];
      (
        node["amenity"="parcel_locker"]${operatorFilter}(${min_lat},${min_lon},${max_lat},${max_lon});
        node["amenity"="post_box"]${operatorFilter}(${min_lat},${min_lon},${max_lat},${max_lon});
      );
      out body center;
    `;

    const overpassUrl = 'https://overpass-api.de/api/interpreter';
    const overpassResponse = await fetch(overpassUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(overpassQuery)}`
    });

    if (!overpassResponse.ok) {
      throw new Error(`Overpass API error: ${overpassResponse.status}`);
    }

    const overpassData = await overpassResponse.json();

    const lockers = (overpassData.elements || []).map(element => ({
      id: element.id,
      lat: element.lat,
      lon: element.lon,
      operator: element.tags?.operator || 'Unknown',
      name: element.tags?.name || element.tags?.ref || `Punkt ${element.id}`,
      address: formatAddress(element.tags),
      type: element.tags?.amenity || 'parcel_locker'
    }));

    res.status(200).json(lockers);
  } catch (error) {
    console.error('Error fetching parcel lockers:', error);
    res.status(500).json({ error: 'Failed to fetch parcel lockers', message: error.message });
  }
}

function formatAddress(tags) {
  if (!tags) return '';

  const parts = [];
  if (tags['addr:street']) parts.push(tags['addr:street']);
  if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
  if (tags['addr:postcode']) parts.push(tags['addr:postcode']);
  if (tags['addr:city']) parts.push(tags['addr:city']);

  if (parts.length === 0 && tags.address) return tags.address;

  return parts.join(', ') || 'Brak adresu';
}

function isNumeric(value) {
  return !isNaN(parseFloat(value)) && isFinite(value);
}
