import { create } from 'ipfs-http-client';

// Create IPFS client instance connected to remote IPFS node
export const createIpfsClient = () => {
  const ipfsUrl = process.env.IPFS_NODE_URL || 'http://localhost:5001';

  console.log(`Connecting to IPFS node at: ${ipfsUrl}`);

  const client = create({
    url: ipfsUrl,
    timeout: 60000, // 60 seconds timeout
  });

  return client;
};

// Initialize IPFS client
export const ipfsClient = createIpfsClient();

// Test IPFS connection
export const testIpfsConnection = async () => {
  try {
    const version = await ipfsClient.version();
    console.log('✅ IPFS connection successful');
    console.log('IPFS Version:', version.version);
    return true;
  } catch (error) {
    console.error('❌ IPFS connection failed:', error);
    return false;
  }
};
