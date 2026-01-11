import { syncAllData } from 'lib/sync';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  }

  try {
    console.log('🚀 Manual synchronization requested...');
    
    const result = await syncAllData();
    
    return res.status(200).json({
      success: true,
      message: 'Synchronization completed successfully',
      data: result
    });
  } catch (error) {
    console.error('❌ Manual synchronization failed:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Synchronization failed',
      message: error.message
    });
  }
}
