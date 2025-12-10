import app from './app';

const port = process.env.PORT || 3000;

// Add debugging logs
console.log('STORJ_ACCESS_KEY:', process.env.STORJ_ACCESS_KEY);
console.log('STORJ_SECRET_KEY:', process.env.STORJ_SECRET_KEY ? 'SET' : 'NOT SET');
console.log('STORJ_BUCKET_NAME:', process.env.STORJ_BUCKET_NAME);

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
  console.log(`📡 Upload endpoint: http://localhost:${port}/api/upload`);
  console.log(`📡 Multiple upload endpoint: http://localhost:${port}/api/upload-multiple`);
  console.log(`🔍 Health check: http://localhost:${port}/api/health`);
});