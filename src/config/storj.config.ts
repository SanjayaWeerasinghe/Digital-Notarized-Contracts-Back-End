import { S3Client } from '@aws-sdk/client-s3';
import { config } from 'dotenv';

config();

export const storjConfig = {
  endpoint: 'https://gateway.storjshare.io',
  region: 'us-east-1',
  credentials: {
    accessKeyId: process.env.STORJ_ACCESS_KEY!,
    secretAccessKey: process.env.STORJ_SECRET_KEY!
  },
  bucketName: process.env.STORJ_BUCKET_NAME!
};

export const s3Client = new S3Client({
  endpoint: storjConfig.endpoint,
  region: storjConfig.region,
  credentials: storjConfig.credentials
});