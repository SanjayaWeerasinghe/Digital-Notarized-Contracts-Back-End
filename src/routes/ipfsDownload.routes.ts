import { Router } from 'express';
import { IpfsDownloadController } from '../controllers/ipfsDownload.controller';

const router = Router();

// Get file download information (metadata only)
// GET /api/ipfs/download/info/:trackingId
router.get('/info/:trackingId', IpfsDownloadController.getDownloadInfo);

// Get all files by contract ID (metadata)
// GET /api/ipfs/download/contract/:contractId/files
router.get('/contract/:contractId/files', IpfsDownloadController.getFilesByContractId);

// Download file by contract ID (downloads the first file)
// GET /api/ipfs/download/contract/:contractId
router.get('/contract/:contractId', IpfsDownloadController.downloadByContractId);

// Download file by IPFS hash
// GET /api/ipfs/download/hash/:ipfsHash
router.get('/hash/:ipfsHash', IpfsDownloadController.downloadByIpfsHash);

// Download file by tracking ID
// GET /api/ipfs/download/:trackingId
router.get('/:trackingId', IpfsDownloadController.downloadByTrackingId);

export default router;
