/**
 * Storage Configuration
 * Validates environment variables based on the selected storage backend
 */

export const storageConfig = {
  /**
   * Determine if IPFS should be used based on environment variable
   */
  useIpfs: process.env.USE_IPFS === 'true',

  /**
   * Validate that required environment variables are present
   * Throws an error if configuration is incomplete
   */
  validateConfig(): void {
    console.log('🔍 Validating storage configuration...');

    if (this.useIpfs) {
      console.log('📦 Storage backend: IPFS');

      // Validate IPFS configuration
      if (!process.env.IPFS_NODE_URL) {
        throw new Error(
          'IPFS_NODE_URL is required when USE_IPFS=true. Please set it in your .env file.'
        );
      }

      if (!process.env.IPFS_GATEWAY_URL) {
        console.warn(
          '⚠️  IPFS_GATEWAY_URL not set. Using default: https://ipfs.io/ipfs'
        );
      }

      console.log(`✅ IPFS configuration valid`);
      console.log(`   Node URL: ${process.env.IPFS_NODE_URL}`);
      console.log(`   Gateway URL: ${process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs'}`);
    } else {
      console.log('📦 Storage backend: Storj');

      // Validate Storj configuration
      if (!process.env.STORJ_ACCESS_KEY) {
        throw new Error(
          'STORJ_ACCESS_KEY is required when USE_IPFS=false. Please set it in your .env file.'
        );
      }

      if (!process.env.STORJ_SECRET_KEY) {
        throw new Error(
          'STORJ_SECRET_KEY is required when USE_IPFS=false. Please set it in your .env file.'
        );
      }

      if (!process.env.STORJ_BUCKET_NAME) {
        throw new Error(
          'STORJ_BUCKET_NAME is required when USE_IPFS=false. Please set it in your .env file.'
        );
      }

      console.log(`✅ Storj configuration valid`);
      console.log(`   Bucket: ${process.env.STORJ_BUCKET_NAME}`);
    }
  },

  /**
   * Get the current backend type
   */
  getBackend(): 'storj' | 'ipfs' {
    return this.useIpfs ? 'ipfs' : 'storj';
  },

  /**
   * Get backend-specific configuration
   */
  getConfig(): Record<string, any> {
    if (this.useIpfs) {
      return {
        backend: 'ipfs',
        nodeUrl: process.env.IPFS_NODE_URL,
        gatewayUrl: process.env.IPFS_GATEWAY_URL || 'https://ipfs.io/ipfs'
      };
    } else {
      return {
        backend: 'storj',
        accessKey: process.env.STORJ_ACCESS_KEY,
        bucketName: process.env.STORJ_BUCKET_NAME,
        endpoint: process.env.STORJ_ENDPOINT || 'https://gateway.storjshare.io'
      };
    }
  }
};

// Validate configuration on module load
try {
  storageConfig.validateConfig();
} catch (error) {
  console.error('❌ Storage configuration validation failed:', error);
  console.error('⚠️  Application may not function correctly. Please check your .env file.');
  // Don't throw here to allow the app to start, but log the error
  // The middleware will handle fallback logic
}

export default storageConfig;
