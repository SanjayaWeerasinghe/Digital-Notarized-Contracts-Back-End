import { ipfsClient } from '../config/ipfs.config';
import { IpfsFileTracking, IIpfsFileTracking } from '../models/IpfsFileTracking.model';
import {
  IStorageService,
  ContractMetadata,
  UploadResult,
  DownloadResult,
  FileMetadata,
  IpfsStorage
} from '../interfaces/storage.interface';

/**
 * IPFS Storage Service
 * Provides IPFS backend implementation matching IStorageService interface
 */
export class IpfsService {
  /**
   * Upload a single file to IPFS
   */
  static async uploadFile(
    file: Express.Multer.File,
    contractMetadata?: ContractMetadata
  ): Promise<UploadResult> {
    let fileTracking: IIpfsFileTracking | null = null;

    try {
      const frontendFileName = contractMetadata?.contractName || file.originalname;

      // Create initial file tracking record
      fileTracking = new IpfsFileTracking({
        originalFileName: file.originalname,
        frontendFileName: frontendFileName,
        fileSize: file.size,
        mimeType: file.mimetype,
        ipfsHash: 'pending',
        ipfsUrl: 'pending',
        contractId: contractMetadata?.contractId,
        contractHash: contractMetadata?.contractHash,
        contractName: contractMetadata?.contractName,
        signatureHash: contractMetadata?.signatureHash,
        uploadedBy: contractMetadata?.uploadedBy,
        status: 'uploading',
        ipfsNodeUrl: process.env.IPFS_NODE_URL || 'http://localhost:5001'
      });

      await fileTracking.save();
      console.log('📝 IPFS file tracking record created:', fileTracking._id);

      // Upload to IPFS
      const result = await ipfsClient.add(
        {
          path: file.originalname,
          content: file.buffer
        },
        {
          pin: true, // Pin the file to prevent garbage collection
          wrapWithDirectory: false,
          progress: (bytes: number) => {
            console.log(`IPFS upload progress: ${bytes} bytes`);
          }
        }
      );

      const ipfsHash = result.cid.toString();
      const ipfsGatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs';
      const ipfsUrl = `${ipfsGatewayUrl}/${ipfsHash}`;

      // Update file tracking with IPFS hash
      fileTracking.ipfsHash = ipfsHash;
      fileTracking.ipfsUrl = ipfsUrl;
      fileTracking.pinned = true;
      await fileTracking.markAsCompleted();

      console.log('☁️ File uploaded to IPFS successfully:', ipfsHash);

      const storage: IpfsStorage = {
        backend: 'ipfs',
        ipfsHash: ipfsHash,
        ipfsUrl: ipfsUrl,
        pinned: true,
        ipfsNodeUrl: fileTracking.ipfsNodeUrl || ''
      };

      return {
        trackingId: (fileTracking._id as string).toString(),
        filename: frontendFileName,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        uploadedAt: fileTracking.uploadedAt,
        contractMetadata,
        storage
      };
    } catch (error) {
      console.error('❌ IPFS upload error:', error);

      // Mark as failed if tracking record exists
      if (fileTracking) {
        try {
          await fileTracking.markAsFailed(
            error instanceof Error ? error.message : 'Unknown error'
          );
        } catch (dbError) {
          console.error('❌ Failed to update file tracking record:', dbError);
        }
      }

      throw new Error(`Failed to upload file to IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload multiple files to IPFS
   */
  static async uploadMultipleFiles(
    files: Express.Multer.File[],
    contractMetadata?: ContractMetadata
  ): Promise<UploadResult[]> {
    try {
      const uploadPromises = files.map((file) => this.uploadFile(file, contractMetadata));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error('❌ Multiple IPFS upload error:', error);
      throw new Error(`Failed to upload files to IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Download a file from IPFS by tracking ID
   */
  static async downloadFileByTrackingId(trackingId: string): Promise<DownloadResult> {
    try {
      console.log('📥 Downloading file from IPFS by tracking ID:', trackingId);

      const fileTracking = await IpfsFileTracking.findById(trackingId);

      if (!fileTracking) {
        throw new Error('File not found in tracking system');
      }

      if (fileTracking.status === 'deleted') {
        throw new Error('File has been deleted');
      }

      if (fileTracking.status !== 'completed' && fileTracking.status !== 'pinned') {
        throw new Error('File is not available for download (not completed)');
      }

      console.log('📥 Found file record, IPFS hash:', fileTracking.ipfsHash);

      // Get file from IPFS
      const chunks: Uint8Array[] = [];
      for await (const chunk of ipfsClient.cat(fileTracking.ipfsHash)) {
        chunks.push(chunk);
      }

      // Combine chunks into a single buffer
      const buffer = Buffer.concat(chunks);

      console.log('📥 File downloaded from IPFS successfully, size:', buffer.length);

      return {
        buffer,
        filename: fileTracking.ipfsHash,
        originalName: fileTracking.originalFileName,
        frontendName: fileTracking.frontendFileName,
        mimeType: fileTracking.mimeType,
        fileSize: fileTracking.fileSize
      };
    } catch (error) {
      console.error('❌ IPFS download error:', error);
      throw new Error(`Failed to download file from IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Download the most recent file for a given contract ID from IPFS
   */
  static async downloadFileByContractId(contractId: string): Promise<DownloadResult> {
    try {
      console.log('📥 Downloading file from IPFS by contract ID:', contractId);

      const fileTracking = await IpfsFileTracking.findOne({
        contractId,
        status: { $ne: 'deleted' }
      }).sort({ uploadedAt: -1 }); // Get the most recent one

      if (!fileTracking) {
        throw new Error('No files found for this contract');
      }

      return await this.downloadFileByTrackingId((fileTracking._id as string).toString());
    } catch (error) {
      console.error('❌ IPFS download by contract error:', error);
      throw new Error(`Failed to download contract file from IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get file metadata without downloading the file
   */
  static async getFileMetadata(trackingId: string): Promise<FileMetadata> {
    try {
      const fileTracking = await IpfsFileTracking.findById(trackingId);

      if (!fileTracking) {
        throw new Error('File not found');
      }

      const storage: IpfsStorage = {
        backend: 'ipfs',
        ipfsHash: fileTracking.ipfsHash,
        ipfsUrl: fileTracking.ipfsUrl,
        pinned: fileTracking.pinned,
        ipfsNodeUrl: fileTracking.ipfsNodeUrl || ''
      };

      return {
        trackingId: (fileTracking._id as string).toString(),
        originalName: fileTracking.originalFileName,
        frontendName: fileTracking.frontendFileName,
        mimeType: fileTracking.mimeType,
        fileSize: fileTracking.fileSize,
        status: fileTracking.status,
        backend: 'ipfs',
        storage,
        uploadedAt: fileTracking.uploadedAt,
        contractId: fileTracking.contractId,
        contractHash: fileTracking.contractHash,
        contractName: fileTracking.contractName
      };
    } catch (error) {
      console.error('❌ Get IPFS file metadata error:', error);
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * IPFS-specific: Pin a file by IPFS hash
   */
  static async pinFile(ipfsHash: string): Promise<void> {
    try {
      console.log('📌 Pinning IPFS file:', ipfsHash);

      await ipfsClient.pin.add(ipfsHash);

      // Update tracking if exists
      const fileTracking = await IpfsFileTracking.findOne({ ipfsHash });
      if (fileTracking) {
        await fileTracking.markAsPinned();
      }

      console.log('✅ File pinned successfully:', ipfsHash);
    } catch (error) {
      console.error('❌ Pin error:', error);
      throw new Error(`Failed to pin file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * IPFS-specific: Unpin a file by IPFS hash
   */
  static async unpinFile(ipfsHash: string): Promise<void> {
    try {
      console.log('📌 Unpinning IPFS file:', ipfsHash);

      await ipfsClient.pin.rm(ipfsHash);

      // Update tracking if exists
      const fileTracking = await IpfsFileTracking.findOne({ ipfsHash });
      if (fileTracking) {
        await fileTracking.markAsUnpinned();
      }

      console.log('✅ File unpinned successfully:', ipfsHash);
    } catch (error) {
      console.error('❌ Unpin error:', error);
      throw new Error(`Failed to unpin file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * IPFS-specific: Download file directly by IPFS hash
   */
  static async downloadByIpfsHash(ipfsHash: string): Promise<DownloadResult> {
    try {
      console.log('📥 Downloading file from IPFS by hash:', ipfsHash);

      // Check if we have tracking information
      const fileTracking = await IpfsFileTracking.findOne({
        ipfsHash,
        status: { $ne: 'deleted' }
      });

      // Get file from IPFS
      const chunks: Uint8Array[] = [];
      for await (const chunk of ipfsClient.cat(ipfsHash)) {
        chunks.push(chunk);
      }

      const buffer = Buffer.concat(chunks);

      console.log('📥 File downloaded from IPFS by hash successfully, size:', buffer.length);

      return {
        buffer,
        filename: ipfsHash,
        originalName: fileTracking?.originalFileName || ipfsHash,
        frontendName: fileTracking?.frontendFileName || ipfsHash,
        mimeType: fileTracking?.mimeType || 'application/octet-stream',
        fileSize: fileTracking?.fileSize || buffer.length
      };
    } catch (error) {
      console.error('❌ Download by IPFS hash error:', error);
      throw new Error(`Failed to download file from IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * IPFS-specific: Check IPFS node health
   */
  static async healthCheck(): Promise<{ status: string; version?: string }> {
    try {
      const version = await ipfsClient.version();
      return {
        status: 'OK',
        version: version.version
      };
    } catch (error) {
      return {
        status: 'ERROR'
      };
    }
  }
}
