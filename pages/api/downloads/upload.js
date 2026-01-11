import formidable from 'formidable';
import fs from 'fs';
import crypto from 'crypto';
import S3Service from '../../../lib/aws-s3';
import FileDatabase from '../../../lib/file-database';
import { requireAuth, generateCSRFToken, validateCSRFToken } from '../../../lib/auth-middleware';

// Rate limiting storage
const uploadAttempts = new Map();
const MAX_UPLOADS_PER_HOUR = 10;
const UPLOAD_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// Wyłącz domyślną parsowanie body przez Next.js
export const config = {
  api: {
    bodyParser: false,
  },
};

// Funkcja do sprawdzania rate limitingu
function checkRateLimit(ip) {
  const now = Date.now();
  const userAttempts = uploadAttempts.get(ip) || [];
  
  // Usuń stare próby
  const recentAttempts = userAttempts.filter(time => now - time < UPLOAD_WINDOW_MS);
  
  if (recentAttempts.length >= MAX_UPLOADS_PER_HOUR) {
    return false;
  }
  
  recentAttempts.push(now);
  uploadAttempts.set(ip, recentAttempts);
  return true;
}

// Funkcja do walidacji pliku
function validateFile(file) {
  // Dozwolone typy MIME
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'application/zip',
    'text/plain',
    'text/markdown',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'video/mp4',
    'audio/mpeg',
    'audio/wav'
  ];

  // Dozwolone rozszerzenia
  const allowedExtensions = [
    '.jpg', '.jpeg', '.png', '.gif', '.webp',
    '.pdf', '.zip', '.txt', '.md',
    '.doc', '.docx', '.mp4', '.mp3', '.wav'
  ];

  // Sprawdź typ MIME
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return { valid: false, error: 'File type not allowed' };
  }

  // Sprawdź rozszerzenie
  const fileExtension = file.originalFilename.toLowerCase().slice(-5);
  const hasValidExtension = allowedExtensions.some(ext => 
    file.originalFilename.toLowerCase().endsWith(ext)
  );
  
  if (!hasValidExtension) {
    return { valid: false, error: 'File extension not allowed' };
  }

  // Sprawdź rozmiar pliku
  const maxSize = 200 * 1024 * 1024; // 200MB
  if (file.size > maxSize) {
    return { valid: false, error: 'File size exceeds 200MB limit' };
  }

  // Sprawdź nazwę pliku (zabezpieczenie przed path traversal)
  const fileName = file.originalFilename;
  if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return { valid: false, error: 'Invalid file name' };
  }

  return { valid: true };
}


// Middleware do sprawdzania nagłówków
function validateHeaders(req) {
  const userAgent = req.headers['user-agent'];
  const contentType = req.headers['content-type'];
  
  // Sprawdź czy to prawdziwa przeglądarka
  if (!userAgent || userAgent.includes('bot') || userAgent.includes('crawler')) {
    return { valid: false, error: 'Invalid user agent' };
  }

  // Sprawdź Content-Type
  if (!contentType || !contentType.includes('multipart/form-data')) {
    return { valid: false, error: 'Invalid content type' };
  }

  return { valid: true };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
    });
  }

  try {
    // Sprawdź autoryzację
    const authResult = await new Promise((resolve) => {
      requireAuth(req, res, (err) => {
        if (err) {
          resolve({ valid: false, error: err.message });
        } else {
          resolve({ valid: true });
        }
      });
    });

    if (!authResult.valid) {
      return res.status(401).json({
        success: false,
        error: authResult.error || 'Authentication required',
      });
    }

    // Sprawdź nagłówki
    const headerValidation = validateHeaders(req);
    if (!headerValidation.valid) {
      return res.status(400).json({
        success: false,
        error: headerValidation.error,
      });
    }

    // Rate limiting - użyj IP klienta
    const clientIP = req.headers['x-forwarded-for'] || 
                    req.connection.remoteAddress || 
                    req.socket.remoteAddress;
    
    if (!checkRateLimit(clientIP)) {
      return res.status(429).json({
        success: false,
        error: 'Too many upload attempts. Please try again later.',
      });
    }

    // Parse multipart form data
    const form = formidable({
      maxFileSize: 100 * 1024 * 1024, // 100MB limit
      multiples: false,
      maxFields: 5, // Maksymalnie 5 pól formularza
    });

    const [fields, files] = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        resolve([fields, files]);
      });
    });

    const file = files.file?.[0]; // formidable v3 zwraca tablicę plików
    
    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded',
      });
    }

    // Walidacja pliku
    const fileValidation = validateFile(file);
    if (!fileValidation.valid) {
      return res.status(400).json({
        success: false,
        error: fileValidation.error,
      });
    }

    // Debug: sprawdź strukturę obiektu file
    console.log('File object structure:', {
      filepath: file.filepath,
      filepathAlt: file._writeStream?.path,
      originalFilename: file.originalFilename,
      mimetype: file.mimetype,
      size: file.size
    });

    // Użyj właściwej ścieżki pliku - formidable v3 może używać różnych właściwości
    const filePath = file.filepath || file._writeStream?.path;
    
    if (!filePath) {
      console.error('No file path found in file object:', file);
      return res.status(500).json({
        success: false,
        error: 'Could not determine file path',
      });
    }

    // Odczytaj plik z filesystem
    const fileBuffer = fs.readFileSync(filePath);
    
    // Upload do AWS S3
    const uploadResult = await S3Service.uploadFile(
      fileBuffer,
      file.originalFilename,
      file.mimetype
    );

    if (!uploadResult.success) {
      return res.status(500).json({
        success: false,
        error: uploadResult.error,
      });
    }

    // Dodaj plik do bazy danych
    const fileData = {
      id: Date.now().toString(),
      name: file.originalFilename,
      s3Key: uploadResult.key,
      size: file.size,
      type: file.mimetype,
      description: fields.description?.[0] || '',
      category: fields.category?.[0] || '',
      uploadedAt: new Date().toISOString(),
    };

    const savedFile = FileDatabase.addFile(fileData);

    // Zwróć informacje o uploadowanym pliku
    res.status(200).json({
      success: true,
      file: savedFile,
    });

    // Wyczyść tymczasowy plik
    fs.unlinkSync(filePath);

  } catch (error) {
    console.error('Error uploading file:', error);
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File size exceeds 500MB limit',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
}
