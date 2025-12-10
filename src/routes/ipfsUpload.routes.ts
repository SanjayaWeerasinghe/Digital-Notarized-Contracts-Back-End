import { Router } from 'express';
import { upload } from '../config/multer.config';
import { IpfsUploadController } from '../controllers/ipfsUpload.controller';

const router = Router();

// Health check route
router.get('/health', IpfsUploadController.healthCheck);

// Single file upload to IPFS
router.post('/upload',
  upload.single('file'),
  IpfsUploadController.uploadSingle
);

// Multiple file upload to IPFS
router.post('/upload-multiple',
  upload.array('files', 10),
  IpfsUploadController.uploadMultiple
);

// Pin existing IPFS file
router.post('/pin/:ipfsHash', IpfsUploadController.pinFile);

// Unpin IPFS file
router.delete('/pin/:ipfsHash', IpfsUploadController.unpinFile);

export default router;
