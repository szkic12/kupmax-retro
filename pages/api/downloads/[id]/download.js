import S3Service from '../../../../lib/aws-s3';
import FileDatabase from '../../../../lib/file-database';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
    });
  }

  const { id } = req.query;

  try {
    // Znajdź plik w bazie danych
    const file = FileDatabase.getFileById(id);
    
    if (!file) {
      return res.status(404).json({
        success: false,
        error: 'File not found',
      });
    }

    // Generuj signed URL dla pobierania
    const downloadResult = await S3Service.getDownloadUrl(
      file.s3Key,
      file.name
    );

    if (!downloadResult.success) {
      return res.status(500).json({
        success: false,
        error: downloadResult.error,
      });
    }

    // Zwiększ licznik pobrań w bazie danych
    const updatedFile = FileDatabase.incrementDownload(id);

    // Zwróć URL do pobrania
    res.status(200).json({
      success: true,
      downloadUrl: downloadResult.url,
      file: updatedFile,
    });

  } catch (error) {
    console.error('Error generating download URL:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}
