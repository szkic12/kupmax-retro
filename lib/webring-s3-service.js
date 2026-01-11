// Webring S3 Service - specjalizowany serwis do pracy z danymi webringu w AWS S3
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import S3Service from './aws-s3';

export class WebringS3Service {
  constructor() {
    this.bucketName = process.env.AWS_S3_BUCKET || 'kupmax-downloads';
    this.webringKey = 'webring/data.json';
    console.log('🔧 WebringS3Service initialized with bucket:', this.bucketName);
  }

  // Pobierz dane webringu z S3
  async getWebringData() {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: this.webringKey,
      });

      const s3 = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });

      const response = await s3.send(command);
      const data = await response.Body.transformToString();
      
      return {
        success: true,
        data: JSON.parse(data),
        etag: response.ETag,
      };
    } catch (error) {
      // Jeśli plik nie istnieje, zwróć pustą strukturę
      if (error.name === 'NoSuchKey' || error.name === 'NotFound') {
        const initialData = {
          sites: [],
          categories: [],
          stats: {
            totalSites: 0,
            lastUpdated: new Date().toISOString(),
            activeUsers: 0,
            dailyVisits: 0
          },
          analytics: {
            clicks: {},
            views: {}
          }
        };
        
        // Utwórz początkowy plik
        await this.saveWebringData(initialData);
        
        return {
          success: true,
          data: initialData,
        };
      }
      
      console.error('Error getting webring data from S3:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Zapisz dane webringu do S3
  async saveWebringData(webringData, etag) {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: this.webringKey,
        Body: JSON.stringify(webringData, null, 2),
        ContentType: 'application/json',
        ...(etag && { IfMatch: etag }),
      });

      const s3 = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        },
      });

      await s3.send(command);
      
      return {
        success: true,
        message: 'Webring data saved successfully',
      };
    } catch (error) {
      console.error('Error saving webring data to S3:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Aktualizuj dane webringu w sposób atomowy
  async updateWebringData(updateFunction) {
    let retries = 3;
    while (retries > 0) {
      try {
        const { data, etag, success, error } = await this.getWebringData();
        if (!success) {
          return { success, error };
        }

        const updatedData = updateFunction(data);

        const saveResult = await this.saveWebringData(updatedData, etag);
        if (saveResult.success) {
          return { success: true, data: updatedData };
        }
        
        throw new Error(saveResult.error);
      } catch (error) {
        if (error.name === 'PreconditionFailed') {
          console.warn('PreconditionFailed: Object was modified by another process. Retrying...');
          retries--;
          await new Promise(resolve => setTimeout(resolve, 100));
        } else {
          console.error('Error updating webring data:', error);
          return { success: false, error: error.message };
        }
      }
    }
    return { success: false, error: 'Failed to update webring data after multiple retries due to contention.' };
  }

  // Dodaj nową stronę do webringu
  async addSite(siteData) {
    return this.updateWebringData(data => {
      // Walidacja
      if (!siteData.name || !siteData.url || !siteData.description) {
        throw new Error('Name, URL, and description are required');
      }

      // Sprawdź czy URL już istnieje
      const existingSite = data.sites.find(site => site.url === siteData.url);
      if (existingSite) {
        throw new Error('Site with this URL already exists in the webring');
      }

      // Utwórz nową stronę
      const newSite = {
        id: siteData.id || Date.now().toString(),
        name: siteData.name.trim(),
        url: siteData.url.trim(),
        description: siteData.description.trim(),
        category: (siteData.category || 'retro').trim(),
        owner: (siteData.owner || 'Anonymous').trim(),
        tags: Array.isArray(siteData.tags) ? siteData.tags : (siteData.tags || '').split(',').map(tag => tag.trim()).filter(tag => tag),
        addedAt: siteData.addedAt || new Date().toISOString(),
        status: 'approved', // approved, pending, rejected
        views: 0,
        clicks: 0,
        icon: siteData.icon || '🌐'
      };

      // Dodaj do listy
      data.sites.push(newSite);

      // Aktualizuj kategorie
      if (newSite.category && !data.categories.includes(newSite.category)) {
        data.categories.push(newSite.category);
        data.categories.sort();
      }

      // Aktualizuj statystyki
      data.stats.totalSites = data.sites.length;
      data.stats.lastUpdated = new Date().toISOString();

      return data;
    });
  }

  // Usuń stronę z webringu
  async deleteSite(siteId) {
    return this.updateWebringData(data => {
      const siteIndex = data.sites.findIndex(site => site.id === siteId);
      if (siteIndex === -1) {
        throw new Error('Site not found');
      }
      data.sites.splice(siteIndex, 1);
      data.stats.totalSites = data.sites.length;
      data.stats.lastUpdated = new Date().toISOString();
      return data;
    });
  }

  // Zwiększ licznik wyświetleń
  async incrementView(siteId) {
    try {
      const currentData = await this.getWebringData();
      if (!currentData.success) {
        return currentData;
      }

      const webringData = currentData.data;
      const site = webringData.sites.find(s => s.id === siteId);
      
      if (site) {
        site.views += 1;
        
        // Śledź analitykę
        const today = new Date().toISOString().split('T')[0];
        if (!webringData.analytics.views[today]) {
          webringData.analytics.views[today] = 0;
        }
        webringData.analytics.views[today] += 1;
        
        // Zapisz zaktualizowane dane
        await this.saveWebringData(webringData);
        return {
          success: true,
          site: site,
        };
      }
      
      return {
        success: false,
        error: 'Site not found',
      };

    } catch (error) {
      console.error('Error incrementing view count:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Zwiększ licznik kliknięć
  async incrementClick(siteId) {
    try {
      const currentData = await this.getWebringData();
      if (!currentData.success) {
        return currentData;
      }

      const webringData = currentData.data;
      const site = webringData.sites.find(s => s.id === siteId);
      
      if (site) {
        site.clicks += 1;
        
        // Śledź analitykę
        const today = new Date().toISOString().split('T')[0];
        if (!webringData.analytics.clicks[today]) {
          webringData.analytics.clicks[today] = 0;
        }
        webringData.analytics.clicks[today] += 1;
        
        // Zapisz zaktualizowane dane
        await this.saveWebringData(webringData);
        return {
          success: true,
          site: site,
        };
      }
      
      return {
        success: false,
        error: 'Site not found',
      };

    } catch (error) {
      console.error('Error incrementing click count:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // Pobierz statystyki
  async getStats() {
    try {
      const currentData = await this.getWebringData();
      if (!currentData.success) {
        return currentData;
      }

      const webringData = currentData.data;
      const sites = webringData.sites.filter(site => site.status === 'approved');
      
      return {
        success: true,
        stats: {
          totalSites: sites.length,
          lastUpdated: webringData.stats.lastUpdated,
          activeUsers: webringData.stats.activeUsers,
          dailyVisits: webringData.stats.dailyVisits,
          categories: [...new Set(sites.map(site => site.category).filter(Boolean))],
          totalViews: sites.reduce((sum, site) => sum + site.views, 0),
          totalClicks: sites.reduce((sum, site) => sum + site.clicks, 0),
          recentActivity: webringData.analytics && webringData.analytics.clicks ? Object.entries(webringData.analytics.clicks)
            .sort(([a], [b]) => new Date(b) - new Date(a))
            .slice(0, 30)
            .reduce((acc, [date, count]) => {
              acc[date] = count;
              return acc;
            }, {}) : {}
        }
      };

    } catch (error) {
      console.error('Error getting webring stats:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

export default new WebringS3Service();
