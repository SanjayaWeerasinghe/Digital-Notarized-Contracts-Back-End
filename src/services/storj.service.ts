import { PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { s3Client, storjConfig } from '../config/storj.config';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { FileTracking, IFileTracking } from '../models/FileTracking.model';
import {
  IStorageService,
  ContractMetadata,
  UploadResult,
  DownloadResult,
  FileMetadata,
  StorjStorage
} from '../interfaces/storage.interface';

/**
 * Storj Storage Service
 * Provides Storj backend implementation matching IStorageService interface
 */
export class StorjService {
  static async uploadFile(file: Express.Multer.File, contractMetadata?: ContractMetadata): Promise<UploadResult> {
    let fileTrackingRecord: IFileTracking | null = null;
    
    try {
      const fileExtension = path.extname(file.originalname);
      const uniqueFilename = `${uuidv4()}${fileExtension}`;
      const storjUrl = `https://link.storjshare.io/s/${storjConfig.bucketName}/${uniqueFilename}`;

      // Use contract name as frontend filename if provided, otherwise use original filename
      const frontendDisplayName = contractMetadata?.contractName || file.originalname;

      // Create file tracking record in MongoDB first
      fileTrackingRecord = new FileTracking({
        originalFileName: file.originalname,
        frontendFileName: frontendDisplayName,
        fileSize: file.size,
        mimeType: file.mimetype,
        storjFileName: uniqueFilename,
        storjBucket: storjConfig.bucketName,
        storjUrl: storjUrl,
        contractId: contractMetadata?.contractId,
        contractHash: contractMetadata?.contractHash,
        contractName: contractMetadata?.contractName,
        signatureHash: contractMetadata?.signatureHash,
        status: 'uploading',
        metadata: contractMetadata || {}
      });

      await fileTrackingRecord.save();
      console.log('📝 File tracking record created:', fileTrackingRecord._id);

      // Build metadata object with contract information
      const metadata: Record<string, string> = {
        'original-name': file.originalname,
        'uploaded-at': new Date().toISOString(),
        'tracking-id': (fileTrackingRecord._id as string).toString()
      };

      // Add contract metadata if provided
      if (contractMetadata) {
        if (contractMetadata.contractId) {
          metadata['contract-id'] = contractMetadata.contractId;
        }
        if (contractMetadata.contractHash) {
          metadata['contract-hash'] = contractMetadata.contractHash;
        }
        if (contractMetadata.contractName) {
          metadata['contract-name'] = contractMetadata.contractName;
        }
        if (contractMetadata.signatureHash) {
          metadata['signature-hash'] = contractMetadata.signatureHash;
        }
      }

      const uploadCommand = new PutObjectCommand({
        Bucket: storjConfig.bucketName,
        Key: uniqueFilename,
        Body: file.buffer,
        ContentType: file.mimetype,
        Metadata: metadata
      });

      await s3Client.send(uploadCommand);
      console.log('☁️ File uploaded to Storj successfully:', uniqueFilename);

      // Mark as completed in MongoDB
      await fileTrackingRecord.markAsCompleted();

      const storage: StorjStorage = {
        backend: 'storj',
        storjUrl: storjUrl,
        storjFileName: uniqueFilename,
        storjBucket: storjConfig.bucketName
      };

      return {
        trackingId: (fileTrackingRecord._id as string).toString(),
        filename: uniqueFilename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        uploadedAt: fileTrackingRecord.uploadedAt,
        contractMetadata: contractMetadata,
        storage
      };
    } catch (error) {
      console.error('❌ Storj upload error:', error);
      
      // Mark as failed in MongoDB if record was created
      if (fileTrackingRecord) {
        try {
          await fileTrackingRecord.markAsFailed(error instanceof Error ? error.message : 'Unknown error');
        } catch (dbError) {
          console.error('❌ Failed to update file tracking record:', dbError);
        }
      }
      
      throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  static async uploadMultipleFiles(files: Express.Multer.File[], contractMetadata?: ContractMetadata): Promise<UploadResult[]> {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, contractMetadata));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error('Multiple file upload error:', error);
      throw new Error(`Failed to upload files: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Download file from Storj by tracking ID
  static async downloadFileByTrackingId(trackingId: string): Promise<DownloadResult> {
    try {
      console.log('📥 Downloading file by tracking ID:', trackingId);
      
      // Find the file tracking record
      const fileRecord = await FileTracking.findById(trackingId);
      if (!fileRecord) {
        throw new Error('File not found in tracking system');
      }

      if (fileRecord.status !== 'completed') {
        throw new Error('File is not available for download (not completed)');
      }

      console.log('📥 Found file record:', fileRecord.storjFileName);

      // Download from Storj
      const downloadCommand = new GetObjectCommand({
        Bucket: storjConfig.bucketName,
        Key: fileRecord.storjFileName
      });

      const response = await s3Client.send(downloadCommand);
      
      if (!response.Body) {
        throw new Error('File content not available');
      }

      // Convert stream to buffer
      const chunks: Buffer[] = [];
      const stream = response.Body as any;
      
      return new Promise<{
        buffer: Buffer;
        filename: string;
        originalName: string;
        frontendName: string;
        mimeType: string;
        fileSize: number;
      }>((resolve, reject) => {
        stream.on('data', (chunk: Buffer) => chunks.push(chunk));
        stream.on('end', () => {
          const buffer = Buffer.concat(chunks);
          console.log('📥 File downloaded successfully, size:', buffer.length);
          
          resolve({
            buffer,
            filename: fileRecord.storjFileName,
            originalName: fileRecord.originalFileName,
            frontendName: fileRecord.frontendFileName,
            mimeType: fileRecord.mimeType,
            fileSize: fileRecord.fileSize
          });
        });
        stream.on('error', (error: Error) => {
          console.error('❌ Stream error:', error);
          reject(error);
        });
      });

    } catch (error) {
      console.error('❌ Download error:', error);
      throw new Error(`Failed to download file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Download file from Storj by contract ID (gets the first file associated with the contract)
  static async downloadFileByContractId(contractId: string): Promise<DownloadResult> {
    try {
      console.log('📥 Downloading file by contract ID:', contractId);

      // Find the first completed file for this contract
      const fileRecord = await FileTracking.findOne({
        contractId,
        status: 'completed'
      }).sort({ uploadedAt: -1 }); // Get the most recent one

      if (!fileRecord) {
        throw new Error('No files found for this contract');
      }

      return await this.downloadFileByTrackingId((fileRecord._id as string).toString());
    } catch (error) {
      console.error('❌ Download by contract error:', error);
      throw new Error(`Failed to download contract file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get file metadata without downloading the file
  static async getFileMetadata(trackingId: string): Promise<FileMetadata> {
    try {
      const fileRecord = await FileTracking.findById(trackingId);

      if (!fileRecord) {
        throw new Error('File not found');
      }

      const storage: StorjStorage = {
        backend: 'storj',
        storjUrl: fileRecord.storjUrl,
        storjFileName: fileRecord.storjFileName,
        storjBucket: fileRecord.storjBucket
      };

      return {
        trackingId: (fileRecord._id as string).toString(),
        originalName: fileRecord.originalFileName,
        frontendName: fileRecord.frontendFileName,
        mimeType: fileRecord.mimeType,
        fileSize: fileRecord.fileSize,
        status: fileRecord.status,
        backend: 'storj',
        storage,
        uploadedAt: fileRecord.uploadedAt,
        contractId: fileRecord.contractId,
        contractHash: fileRecord.contractHash,
        contractName: fileRecord.contractName
      };
    } catch (error) {
      console.error('❌ Get file metadata error:', error);
      throw new Error(`Failed to get file metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}