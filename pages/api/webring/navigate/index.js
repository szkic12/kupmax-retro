// Professional Webring Navigation API - uses WebringS3Service for consistency
import WebringS3Service from '../../../../lib/webring-s3-service';

export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cache-Control');
  res.setHeader('Access-Control-Max-Age', '86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { currentUrl, direction = 'next' } = req.query;

    if (!currentUrl) {
      return res.status(400).json({ success: false, error: 'currentUrl parameter is required' });
    }

    const validDirections = ['next', 'prev', 'random'];
    if (!validDirections.includes(direction)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid direction. Use "next", "prev", or "random"'
      });
    }

    // Load webring data from AWS S3 via the service
    const { data: webringData, success, error } = await WebringS3Service.getWebringData();

    if (!success) {
      return res.status(500).json({ success: false, error: `Failed to fetch webring data from S3: ${error}` });
    }

    const sites = webringData.sites.filter(site => site.status === 'approved' || !site.status);

    if (sites.length === 0) {
      return res.status(404).json({ success: false, error: 'No sites available in webring' });
    }

        const normalizedCurrentUrl = currentUrl.replace(/\/$/, '');
    const currentIndex = sites.findIndex(site => site.url.replace(/\/$/, '') === normalizedCurrentUrl);
    
    if (currentIndex === -1) {
      return res.status(404).json({
        success: false,
        error: 'Current site not found in webring'
      });
    }
    
    let targetIndex;
    if (direction === 'next') {
      targetIndex = (currentIndex + 1) % sites.length;
    } else if (direction === 'prev') {
      targetIndex = (currentIndex - 1 + sites.length) % sites.length;
    } else { // 'random'
      let randomIndex;
      do {
        randomIndex = Math.floor(Math.random() * sites.length);
      } while (randomIndex === currentIndex && sites.length > 1);
      targetIndex = randomIndex;
    }

    const navigationData = {
      currentSite: sites[currentIndex],
      targetSite: sites[targetIndex],
      direction,
      navigation: {
        currentIndex,
        targetIndex,
        totalSites: sites.length
      }
    };

    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    
    res.status(200).json({
      success: true,
      ...navigationData,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error in webring navigation API:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
