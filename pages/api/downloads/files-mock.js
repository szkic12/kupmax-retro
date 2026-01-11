// Mock API dla Downloads - działa bez AWS S3
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const { page = 1, limit = 20, search = '', category = '' } = req.query;
    
    // Mock dane - przykładowe pliki
    const mockFiles = [
      {
        id: '1',
        name: 'retro-wallpaper-1.jpg',
        type: 'image/jpeg',
        size: 2456789,
        downloads: 42,
        uploadedAt: new Date(Date.now() - 86400000).toISOString(), // 1 dzień temu
        description: 'Retro wallpaper in Windows 95 style',
        category: 'wallpapers'
      },
      {
        id: '2',
        name: 'kupmax-logo.png',
        type: 'image/png',
        size: 123456,
        downloads: 15,
        uploadedAt: new Date(Date.now() - 172800000).toISOString(), // 2 dni temu
        description: 'Official KupMax logo',
        category: 'logos'
      },
      {
        id: '3',
        name: 'retro-portal-guide.pdf',
        type: 'application/pdf',
        size: 4567890,
        downloads: 8,
        uploadedAt: new Date(Date.now() - 259200000).toISOString(), // 3 dni temu
        description: 'Complete guide to Retro Portal features',
        category: 'documents'
      },
      {
        id: '4',
        name: 'sample-music.mp3',
        type: 'audio/mpeg',
        size: 3456789,
        downloads: 23,
        uploadedAt: new Date(Date.now() - 345600000).toISOString(), // 4 dni temu
        description: 'Retro background music',
        category: 'audio'
      },
      {
        id: '5',
        name: 'project-backup.zip',
        type: 'application/zip',
        size: 12345678,
        downloads: 5,
        uploadedAt: new Date(Date.now() - 432000000).toISOString(), // 5 dni temu
        description: 'Complete project backup',
        category: 'archives'
      }
    ];

    // Filtrowanie po wyszukiwaniu
    let filteredFiles = mockFiles;
    if (search) {
      const searchLower = search.toLowerCase();
      filteredFiles = mockFiles.filter(file => 
        file.name.toLowerCase().includes(searchLower) ||
        file.description.toLowerCase().includes(searchLower) ||
        file.category.toLowerCase().includes(searchLower)
      );
    }

    // Filtrowanie po kategorii
    if (category && category !== 'all') {
      filteredFiles = filteredFiles.filter(file => file.category === category);
    }

    // Paginacja
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + parseInt(limit);
    const paginatedFiles = filteredFiles.slice(startIndex, endIndex);

    // Kategorie
    const categories = [...new Set(mockFiles.map(file => file.category))];

    // Statystyki
    const stats = {
      totalFiles: mockFiles.length,
      totalDownloads: mockFiles.reduce((sum, file) => sum + file.downloads, 0),
      totalSize: mockFiles.reduce((sum, file) => sum + file.size, 0)
    };

    // Paginacja info
    const pagination = {
      currentPage: parseInt(page),
      totalPages: Math.ceil(filteredFiles.length / limit),
      totalFiles: filteredFiles.length,
      hasNext: endIndex < filteredFiles.length,
      hasPrev: page > 1
    };

    res.status(200).json({
      success: true,
      files: paginatedFiles,
      categories,
      stats,
      pagination
    });

  } catch (error) {
    console.error('Mock files API error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error',
      message: error.message 
    });
  }
}
