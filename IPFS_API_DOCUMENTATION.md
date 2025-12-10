# IPFS API Documentation

## Overview
A new set of APIs has been created to store files on IPFS (InterPlanetary File System) instead of Storj. Files are tracked in a separate MongoDB collection called `ipfsfiletrackings`.

## What Was Created

### 1. Configuration
- **File**: `src/config/ipfs.config.ts`
- Connects to your remote IPFS node
- Configurable via environment variables

### 2. Database Model
- **File**: `src/models/IpfsFileTracking.model.ts`
- **Collection Name**: `ipfsfiletrackings` (MongoDB will automatically create this)
- Stores metadata about files uploaded to IPFS including:
  - IPFS hash (CID)
  - File metadata (name, size, mime type)
  - Contract information
  - Pin status
  - Upload tracking

### 3. Controllers
- **Upload Controller**: `src/controllers/ipfsUpload.controller.ts`
  - Handles file uploads to IPFS
  - Supports single and multiple file uploads
  - Pin/unpin functionality

- **Download Controller**: `src/controllers/ipfsDownload.controller.ts`
  - Download files from IPFS
  - Multiple download methods (by tracking ID, contract ID, IPFS hash)

- **File Tracking Controller**: `src/controllers/ipfsFileTracking.controller.ts`
  - CRUD operations for file records
  - Search, filter, pagination
  - Statistics and analytics

### 4. Routes
All IPFS routes are prefixed with `/api/ipfs`

## Environment Variables

Add these to your `.env` file (already added):

```bash
# IPFS Configuration
IPFS_NODE_URL=http://YOUR_IPFS_NODE_IP:5001
IPFS_GATEWAY_URL=https://ipfs.io/ipfs
```

**Important**: Update `IPFS_NODE_URL` with your actual IPFS node URL!

## API Endpoints

### Upload Endpoints

#### 1. Health Check
```http
GET /api/ipfs/health
```
Response:
```json
{
  "status": "OK",
  "service": "IPFS Upload API",
  "ipfsVersion": "0.x.x",
  "timestamp": "2024-xx-xx..."
}
```

#### 2. Upload Single File
```http
POST /api/ipfs/upload
Content-Type: multipart/form-data
```

**Form Data:**
- `file`: File to upload (required)
- `frontendFileName`: Display name (optional)
- `contractId`: Associated contract ID (optional)
- `contractHash`: Contract hash (optional)
- `contractName`: Contract name (optional)
- `signatureHash`: Signature hash (optional)
- `uploadedBy`: User identifier (optional)

**Response:**
```json
{
  "success": true,
  "message": "File uploaded to IPFS successfully",
  "data": {
    "trackingId": "507f1f77bcf86cd799439011",
    "filename": "contract.pdf",
    "originalName": "original.pdf",
    "size": 102400,
    "mimeType": "application/pdf",
    "ipfsHash": "QmXxx...",
    "ipfsUrl": "https://ipfs.io/ipfs/QmXxx...",
    "uploadedAt": "2024-xx-xx...",
    "contractId": "123",
    "pinned": true
  }
}
```

#### 3. Upload Multiple Files
```http
POST /api/ipfs/upload-multiple
Content-Type: multipart/form-data
```

**Form Data:**
- `files`: Multiple files (up to 10)
- `contractId`: Associated contract ID (optional)
- Other metadata fields (same as single upload)

**Response:**
```json
{
  "success": true,
  "message": "3 files uploaded to IPFS successfully",
  "data": [...]
}
```

#### 4. Pin File
```http
POST /api/ipfs/pin/:ipfsHash
```
Pins an existing IPFS file to prevent garbage collection.

#### 5. Unpin File
```http
DELETE /api/ipfs/pin/:ipfsHash
```
Unpins a file from IPFS.

### Download Endpoints

#### 1. Get Download Info
```http
GET /api/ipfs/download/info/:trackingId
```
Returns file metadata without downloading.

#### 2. Download by Tracking ID
```http
GET /api/ipfs/download/:trackingId
```
Downloads the file with proper filename and content type.

#### 3. Download by Contract ID
```http
GET /api/ipfs/download/contract/:contractId
```
Downloads the most recent file for a contract.

#### 4. Download by IPFS Hash
```http
GET /api/ipfs/download/hash/:ipfsHash
```
Downloads directly using IPFS hash.

#### 5. Get Files by Contract (Metadata)
```http
GET /api/ipfs/download/contract/:contractId/files
```
Returns all files associated with a contract (metadata only).

### File Tracking Endpoints

#### 1. Get All Files (with Pagination & Filters)
```http
GET /api/ipfs/files?page=1&limit=20&status=completed&contractId=123&pinned=true&search=contract
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `status`: Filter by status (uploading, completed, failed, deleted, pinned, unpinned)
- `contractId`: Filter by contract ID
- `pinned`: Filter by pin status (true/false)
- `search`: Full-text search

**Response:**
```json
{
  "success": true,
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 100,
    "limit": 20,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "data": [...]
}
```

#### 2. Get File by ID
```http
GET /api/ipfs/files/:id
```

#### 3. Get Files by Contract
```http
GET /api/ipfs/files/contract/:contractId
```

#### 4. Get File by IPFS Hash
```http
GET /api/ipfs/files/hash/:ipfsHash
```

#### 5. Search Files
```http
GET /api/ipfs/files/search?query=contract
```

#### 6. Get Upload Statistics
```http
GET /api/ipfs/files/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "totalFiles": 150,
    "completedFiles": 145,
    "failedFiles": 3,
    "pinnedFiles": 142,
    "totalStorageBytes": 15728640,
    "totalStorageFormatted": "15.00 MB",
    "filesByContract": [
      { "contractId": "123", "fileCount": 5 },
      ...
    ]
  }
}
```

#### 7. Delete File (Soft Delete)
```http
DELETE /api/ipfs/files/:id
```
Marks file as deleted (doesn't remove from database).

## Database Schema

### IpfsFileTracking Collection

```javascript
{
  _id: ObjectId,
  originalFileName: String,        // Original upload filename
  frontendFileName: String,         // Display name
  fileSize: Number,                 // Size in bytes
  mimeType: String,                 // File MIME type
  ipfsHash: String,                 // IPFS CID (unique)
  ipfsUrl: String,                  // Full IPFS gateway URL
  pinned: Boolean,                  // Pin status
  contractId: String,               // Optional contract ID
  contractHash: String,             // Optional contract hash
  contractName: String,             // Optional contract name
  signatureHash: String,            // Optional signature
  uploadedAt: Date,                 // Upload timestamp
  uploadedBy: String,               // Uploader identifier
  status: String,                   // Status enum
  errorMessage: String,             // Error if failed
  ipfsNodeUrl: String,              // IPFS node used
  metadata: Object,                 // Additional metadata
  createdAt: Date,                  // Auto-generated
  updatedAt: Date                   // Auto-generated
}
```

## How to Use

### 1. Configure IPFS Node
Update `.env` with your IPFS node URL:
```bash
IPFS_NODE_URL=http://YOUR_IPFS_NODE_IP:5001
```

### 2. Build the Project
```bash
cd /root/Storj-test
npm run build
```

### 3. Start the Server
```bash
npm run dev    # Development mode
# or
npm start      # Production mode
```

### 4. Test IPFS Connection
```bash
curl http://localhost:3000/api/ipfs/health
```

### 5. Upload a File
```bash
curl -X POST http://localhost:3000/api/ipfs/upload \
  -F "file=@/path/to/file.pdf" \
  -F "contractId=123" \
  -F "contractName=Test Contract"
```

## Differences from Storj API

| Feature | Storj API | IPFS API |
|---------|-----------|----------|
| Base Path | `/api` | `/api/ipfs` |
| Collection | `filetrackings` | `ipfsfiletrackings` |
| Storage | Storj S3 | IPFS |
| File ID | Storj filename | IPFS hash (CID) |
| Pin/Unpin | N/A | ✅ Available |
| Gateway URL | Storj gateway | Configurable IPFS gateway |

## Example: Frontend Integration

```javascript
// Upload file to IPFS
const uploadToIpfs = async (file, contractId) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('contractId', contractId);
  formData.append('frontendFileName', file.name);

  const response = await fetch('http://localhost:3000/api/ipfs/upload', {
    method: 'POST',
    body: formData
  });

  const result = await response.json();
  console.log('IPFS Hash:', result.data.ipfsHash);
  console.log('IPFS URL:', result.data.ipfsUrl);
  return result;
};

// Download file from IPFS
const downloadFromIpfs = async (trackingId) => {
  const url = `http://localhost:3000/api/ipfs/download/${trackingId}`;
  window.open(url, '_blank');
};

// Get files by contract
const getContractFiles = async (contractId) => {
  const response = await fetch(
    `http://localhost:3000/api/ipfs/files/contract/${contractId}`
  );
  return await response.json();
};
```

## Notes

1. **IPFS Node Required**: You must have access to an IPFS node (Kubo) running with API access
2. **Separate Collection**: IPFS files are stored in a completely separate MongoDB collection
3. **Pin by Default**: Files are automatically pinned when uploaded
4. **Gateway Configurable**: You can use any IPFS gateway for public access
5. **Backward Compatible**: Original Storj APIs remain unchanged

## Troubleshooting

### IPFS Connection Failed
- Verify IPFS node is running
- Check `IPFS_NODE_URL` in `.env`
- Ensure firewall allows connections to IPFS node

### Files Not Pinning
- Check IPFS node storage capacity
- Verify pin permissions on IPFS node

### Downloads Failing
- Ensure file is pinned on at least one IPFS node
- Try different IPFS gateway if using public gateway
- Check IPFS node connectivity

## Support

For issues or questions:
1. Check IPFS node logs
2. Check application logs
3. Verify MongoDB connection
4. Test IPFS health endpoint
