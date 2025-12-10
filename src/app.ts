import express from 'express';
import cors from 'cors';
import uploadRoutes from './routes/upload.routes';
import fileTrackingRoutes from './routes/fileTracking.routes';
import downloadRoutes from './routes/download.routes';
import authRoutes from './routes/auth.routes';
import publicKeyRoutes from './routes/publicKey.routes';
import usersRoutes from './routes/users.routes';
import ipfsUploadRoutes from './routes/ipfsUpload.routes';
import ipfsDownloadRoutes from './routes/ipfsDownload.routes';
import ipfsFileTrackingRoutes from './routes/ipfsFileTracking.routes';
import { errorHandler } from './middleware/error.middleware';
import { connectDatabase } from './config/database.config';

// NEW: Unified storage routes
import storageRoutes from './routes/storage.routes';
import ipfsSpecificRoutes from './routes/ipfsSpecific.routes';
import './config/storage.config'; // Validate storage configuration on startup

const app = express();

// Connect to MongoDB
connectDatabase().catch(console.error);

// CORS middleware - Allow frontend to connect
app.use(cors({
  origin: 'http://localhost:5173', // Frontend URL
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware
app.use(express.json());

// ========================================
// NEW: Unified Storage Routes
// Single API that works with both Storj and IPFS
// Backend selection based on USE_IPFS environment variable
// ========================================
app.use('/api', storageRoutes);

// IPFS-specific features (pin/unpin, hash-based download)
app.use('/api/ipfs', ipfsSpecificRoutes);

// ========================================
// LEGACY ROUTES (Kept for backward compatibility)
// These will be removed after migration is complete
// ========================================

// Legacy Storj Routes
app.use('/api/legacy/storj', uploadRoutes);
app.use('/api/legacy/storj/files', fileTrackingRoutes);
app.use('/api/legacy/storj/download', downloadRoutes);

// Legacy IPFS Routes
app.use('/api/legacy/ipfs', ipfsUploadRoutes);
app.use('/api/legacy/ipfs/files', ipfsFileTrackingRoutes);
app.use('/api/legacy/ipfs/download', ipfsDownloadRoutes);

// ========================================
// Other Routes (Authentication, Users, etc.)
// ========================================
app.use('/api/auth', authRoutes);
app.use('/api/public-keys', publicKeyRoutes);
app.use('/api/users', usersRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

export default app;