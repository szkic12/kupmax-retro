import FileDatabase from '../../../lib/file-database';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
    });
  }

  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search,
      sortBy = 'uploadedAt',
      sortOrder = 'desc'
    } = req.query;

    // Get files from database with filters
    const filters = {
      category,
      search,
      sortBy,
      sortOrder
    };

    const result = FileDatabase.getPaginatedFiles(page, limit, filters);
    const stats = FileDatabase.getStats();

    res.status(200).json({
      success: true,
      files: result.files,
      pagination: result.pagination,
      categories: stats.categories,
      stats: {
        totalFiles: stats.totalFiles,
        totalDownloads: stats.totalDownloads,
        totalSize: stats.totalSize,
      },
    });

  } catch (error) {
    console.error('Error fetching files:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}
