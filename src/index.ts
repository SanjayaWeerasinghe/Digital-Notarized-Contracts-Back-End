import express from 'express';
import multer from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { config } from 'dotenv';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// Load environment variables
config();

const app = express();
const port = process.env.PORT || 3000;
// Add this to the top of your index.ts file temporarily for debugging
console.log('STORJ_ACCESS_KEY:', process.env.STORJ_ACCESS_KEY);
console.log('STORJ_SECRET_KEY:', process.env.STORJ_SECRET_KEY ? 'SET' : 'NOT SET');
console.log('STORJ_BUCKET_NAME:', process.env.STORJ_BUCKET_NAME);
// Configure multer for file upload handling
const storage = multer.memoryStorage();
const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB limit
  }
});

// Configure Storj S3 client
const s3Client = new S3Client({
  endpoint: 'https://gateway.storjshare.io',
  region: 'us-east-1', // Storj uses us-east-1 as default
  credentials: {
    accessKeyId: process.env.STORJ_ACCESS_KEY!,
    secretAccessKey: process.env.STORJ_SECRET_KEY!
  }
});

// Types
interface UploadResponse {
  success: boolean;
  message: string;
  data?: {
    filename: string;
    originalName: string;
    size: number;
    uploadedAt: string;
    storjUrl: string;
  };
  error?: string;
}

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// File upload endpoint
app.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided',
        error: 'Please upload a file using the "file" field'
      } as UploadResponse);
    }

    // Generate unique filename
    const fileExtension = path.extname(req.file.originalname);
    const uniqueFilename = `${uuidv4()}${fileExtension}`;
    const bucketName = process.env.STORJ_BUCKET_NAME!;

    // Upload to Storj
    const uploadCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: uniqueFilename,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
      Metadata: {
        'original-name': req.file.originalname,
        'uploaded-at': new Date().toISOString()
      }
    });

    await s3Client.send(uploadCommand);

    // Construct the Storj URL
    const storjUrl = `https://link.storjshare.io/s/${bucketName}/${uniqueFilename}`;

    const response: UploadResponse = {
      success: true,
      message: 'File uploaded successfully',
      data: {
        filename: uniqueFilename,
        originalName: req.file.originalname,
        size: req.file.size,
        uploadedAt: new Date().toISOString(),
        storjUrl: storjUrl
      }
    };

    res.status(200).json(response);

  } catch (error) {
    console.error('Upload error:', error);
    
    const response: UploadResponse = {
      success: false,
      message: 'Failed to upload file',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };

    res.status(500).json(response);
  }
});

// Multiple file upload endpoint
app.post('/upload-multiple', upload.array('files', 10), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files provided',
        error: 'Please upload files using the "files" field'
      });
    }

    const bucketName = process.env.STORJ_BUCKET_NAME!;
    const uploadPromises = files.map(async (file) => {
      const fileExtension = path.extname(file.originalname);
      const uniqueFilename = `${uuidv4()}${fileExtension}`;

      const uploadCommand = new PutObjectCommand({
        Bucket: bucketName,
        Key: uniqueFilename,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: {
          'original-name': file.originalname,
          'uploaded-at': new Date().toISOString()
        }
      });

      await s3Client.send(uploadCommand);

      return {
        filename: uniqueFilename,
        originalName: file.originalname,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        storjUrl: `https://link.storjshare.io/s/${bucketName}/${uniqueFilename}`
      };
    });

    const uploadedFiles = await Promise.all(uploadPromises);

    res.status(200).json({
      success: true,
      message: `${uploadedFiles.length} files uploaded successfully`,
      data: uploadedFiles
    });

  } catch (error) {
    console.error('Multiple upload error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to upload files',
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Error handling middleware
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large',
        error: 'File size exceeds 100MB limit'
      });
    }
  }
  
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
});

// Start server
app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`📡 Upload endpoint: http://localhost:${port}/upload`);
  console.log(`📡 Multiple upload endpoint: http://localhost:${port}/upload-multiple`);
});

export default app;