module.exports = {
  apps: [{
    name: 'storj-backend',
    script: './dist/server.js', // Use built JavaScript
    instances: 1,
    exec_mode: 'fork',
    env: {
  	# Storj Configuration
STORJ_ACCESS_KEY=jupvkh7sfkwckodekls2lwm37wga
STORJ_SECRET_KEY=j32i42sandxichza63a2t24lhgk6w6jj6t355hcmp74n3h3kiem6g
STORJ_BUCKET_NAME=testbucket

# Server Configuration
PORT=3000
NODE_ENV=development

  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=465
  SMTP_SECURE=true
  SMTP_USER=ecomyoo2022@gmail.com
  SMTP_PASS=neqn odip kcze laul
  SMTP_FROM=ecomyoo2022@gmail.com

  MONGODB_URI=mongodb+srv://Sanjaya:<DNC@jack>@cluster0.yzzppe1.mongodb.net/digital-contracts?retryWrites=true&w=majority&appName=Cluster0

  JWT_ACCESS_SECRET=Jack
  JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
  JWT_ACCESS_EXPIRES_IN=15m
  JWT_REFRESH_EXPIRES_IN=7d

  CORS_ORIGIN=https://blockchain1.projectfreedom.online
	},
    error_file: '/var/log/pm2/storj-backend-error.log',
    out_file: '/var/log/pm2/storj-backend-out.log',
    log_file: '/var/log/pm2/storj-backend.log'
  }]
}
