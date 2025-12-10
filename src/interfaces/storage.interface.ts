/**
 * Storage Backend Interface
 * Defines the common contract for all storage backends (Storj, IPFS, etc.)
 */

export interface ContractMetadata {
  contractId?: string;
  contractHash?: string;
  contractName?: string;
  signatureHash?: string;
  uploadedBy?: string;
}

export interface StorjStorage {
  backend: 'storj';
  storjUrl: string;
  storjFileName: string;
  storjBucket: string;
}

export interface IpfsStorage {
  backend: 'ipfs';
  ipfsHash: string;
  ipfsUrl: string;
  pinned: boolean;
  ipfsNodeUrl: string;
}

export type StorageDetails = StorjStorage | IpfsStorage;

export interface UploadResult {
  trackingId: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: Date;
  contractMetadata?: ContractMetadata;
  storage: StorageDetails;
}

export interface DownloadResult {
  buffer: Buffer;
  filename: string;
  originalName: string;
  frontendName: string;
  mimeType: string;
  fileSize: number;
}

export interface FileMetadata {
  trackingId: string;
  originalName: string;
  frontendName: string;
  mimeType: string;
  fileSize: number;
  status: string;
  backend: 'storj' | 'ipfs';
  storage: StorageDetails;
  uploadedAt: Date;
  contractId?: string;
  contractHash?: string;
  contractName?: string;
}

/**
 * Storage Service Interface
 * All storage backends must implement this interface
 */
export interface IStorageService {
  /**
   * Upload a single file to the storage backend
   */
  uploadFile(
    file: Express.Multer.File,
    contractMetadata?: ContractMetadata
  ): Promise<UploadResult>;

  /**
   * Upload multiple files to the storage backend
   */
  uploadMultipleFiles(
    files: Express.Multer.File[],
    contractMetadata?: ContractMetadata
  ): Promise<UploadResult[]>;

  /**
   * Download a file by its tracking ID
   */
  downloadFileByTrackingId(trackingId: string): Promise<DownloadResult>;

  /**
   * Download the most recent file for a given contract ID
   */
  downloadFileByContractId(contractId: string): Promise<DownloadResult>;

  /**
   * Get file metadata without downloading the file
   */
  getFileMetadata(trackingId: string): Promise<FileMetadata>;
}
