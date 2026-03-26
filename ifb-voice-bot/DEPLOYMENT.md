# Deployment Guide

## Pre-Deployment Checklist

- [ ] All environment variables configured
- [ ] Twilio account fully set up with Voice API
- [ ] OpenAI API key obtained and verified
- [ ] Google Cloud credentials downloaded
- [ ] ElevenLabs account set up
- [ ] Phone numbers configured (Twilio)
- [ ] SSL certificates ready (if using HTTPS)
- [ ] Database/Redis connection tested
- [ ] Logging setup verified
- [ ] All tests passing

## Environment Setup

### 1. Twilio Configuration

**In Twilio Console:**
```
1. Create/Verify phone number
2. Set webhook URL: https://your-domain.com/voice/webhook
3. Configure webhook method: POST
4. Set request URL (body): Form URL-Encoded
5. Add auth token for security
6. Save and test webhook
```

**In `.env`:**
```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1234567890
```

### 2. OpenAI Setup

**In OpenAI Platform:**
```
1. Create API key
2. Set usage limits
3. Configure rate limits
4. Test with curl
```

**In `.env`:**
```
OPENAI_API_KEY=sk-xxxxxxxx
OPENAI_MODEL=gpt-4
```

### 3. Google Cloud Setup

**In Google Cloud Console:**
```
1. Create service account
2. Enable Speech-to-Text API
3. Download credentials JSON
4. Place in config/ folder
```

**In `.env`:**
```
GOOGLE_APPLICATION_CREDENTIALS=./config/google-credentials.json
```

### 4. ElevenLabs Setup

**In ElevenLabs Dashboard:**
```
1. Create account
2. Generate API key
3. Select Hindi voice ID
4. Configure voice settings
```

**In `.env`:**
```
ELEVEN_LABS_API_KEY=xxxxx
```

### 5. Redis Setup (Optional)

**Local Development:**
```bash
# Install Redis
brew install redis  # macOS
sudo apt-get install redis-server  # Linux

# Start Redis
redis-server
```

**Production (AWS ElastiCache / Redis Cloud):**
```
REDIS_HOST=your-redis-endpoint.com
REDIS_PORT=6379
REDIS_PASSWORD=your-password
```

## Deployment Options

### Option 1: Heroku

```bash
# Install Heroku CLI
npm install -g heroku

# Login to Heroku
heroku login

# Create app
heroku create your-app-name

# Set environment variables
heroku config:set TWILIO_ACCOUNT_SID=xxxxx
heroku config:set TWILIO_AUTH_TOKEN=xxxxx
heroku config:set OPENAI_API_KEY=xxxxx
# ... set all variables

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Option 2: AWS Lambda + API Gateway

```bash
# Install Serverless Framework
npm install -g serverless

# Configure AWS credentials
aws configure

# Deploy
serverless deploy

# Update Twilio webhook to Lambda URL
```

### Option 3: Docker + Kubernetes

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

```bash
# Build image
docker build -t ifb-voice-bot:latest .

# Run container
docker run -p 3000:3000 \
  -e TWILIO_ACCOUNT_SID=xxxxx \
  -e OPENAI_API_KEY=xxxxx \
  ifb-voice-bot:latest
```

**Kubernetes Deployment:**
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ifb-voice-bot
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ifb-voice-bot
  template:
    metadata:
      labels:
        app: ifb-voice-bot
    spec:
      containers:
      - name: ifb-voice-bot
        image: ifb-voice-bot:latest
        ports:
        - containerPort: 3000
        env:
        - name: TWILIO_ACCOUNT_SID
          valueFrom:
            secretKeyRef:
              name: twilio-credentials
              key: account-sid
        # ... other env vars
```

### Option 4: AWS EC2 / VPS

```bash
# SSH into server
ssh -i key.pem ec2-user@your-instance-ip

# Update system
sudo yum update -y

# Install Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# Clone repo
git clone https://github.com/your-org/ifb-voice-bot.git
cd ifb-voice-bot

# Install dependencies
npm ci

# Setup environment
cp .env.example .env
# Edit .env with actual values

# Install PM2 for process management
npm install -g pm2

# Start with PM2
pm2 start server.js --name "ifb-voice-bot"
pm2 startup
pm2 save

# Setup Nginx as reverse proxy
sudo yum install -y nginx
# Configure nginx.conf to proxy to localhost:3000
sudo systemctl start nginx
```

## Security Hardening

### 1. API Security

```javascript
// Rate limiting
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});

app.use('/voice/webhook', limiter);
```

### 2. Input Validation

```javascript
const Joi = require('joi');

const schema = Joi.object({
  From: Joi.string().required(),
  To: Joi.string().required(),
  CallSid: Joi.string().required(),
});
```

### 3. HTTPS/TLS

```nginx
# Nginx SSL configuration
server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    ssl_certificate /etc/ssl/certs/your-cert.crt;
    ssl_certificate_key /etc/ssl/private/your-key.key;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    
    # ... rest of config
}
```

### 4. CORS Configuration

```javascript
const cors = require('cors');

app.use(cors({
  origin: 'https://your-domain.com',
  credentials: true,
  methods: ['GET', 'POST'],
}));
```

### 5. Environment Variables Security

```bash
# Never commit .env file
echo ".env" >> .gitignore

# Use secrets manager for production
# AWS Secrets Manager
# Azure Key Vault
# HashiCorp Vault
```

## Monitoring & Logging

### ElasticSearch + Kibana

```javascript
// Winston ElasticSearch transport
const ElasticsearchTransport = require('winston-elasticsearch');

logger.add(new ElasticsearchTransport({
  level: 'error',
  clientOpts: { node: process.env.ELASTICSEARCH_URL },
}));
```

### Datadog Integration

```javascript
// Send custom metrics
const StatsD = require('node-statsd').StatsD;

const client = new StatsD();
client.gauge('ifb.session.count', sessionCount);
client.increment('ifb.case.created');
```

### CloudWatch Monitoring

```bash
# AWS CloudWatch Agent
wget https://s3.amazonaws.com/amazoncloudwatch-agent/amazon_linux/amd64/latest/amazon-cloudwatch-agent.rpm
sudo rpm -U ./amazon-cloudwatch-agent.rpm
```

## Performance Optimization

### Caching Strategy

```javascript
// Redis caching for LLM responses
const redis = require('redis');
const client = redis.createClient();

async function chatWithCache(message) {
  const cacheKey = `llm:${message}`;
  
  // Check cache
  const cached = await client.get(cacheKey);
  if (cached) return JSON.parse(cached);
  
  // Generate response
  const response = await llmService.chat(message);
  
  // Cache for 1 hour
  await client.setex(cacheKey, 3600, JSON.stringify(response));
  
  return response;
}
```

### Connection Pooling

```javascript
// Use connection pools
const pool = mysql.createPool({
  connectionLimit: 10,
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});
```

## Load Testing

```bash
# Install Artillery
npm install -g artillery

# Load test
artillery quick --count 10 --num 100 http://localhost:3000/health

# Full test with config
artillery run load-test.yml
```

## Backup & Recovery

```bash
# Backup Redis
redis-cli --rdb /backup/dump.rdb

# Backup database
mysqldump -u user -p database > backup.sql

# Restore
mysql -u user -p database < backup.sql
```

## Post-Deployment

- [ ] Verify all webhooks working
- [ ] Test full call flow
- [ ] Monitor error logs
- [ ] Check API quotas
- [ ] Test failover
- [ ] Verify autoscaling (if applicable)
- [ ] Set up alerts
- [ ] Create runbooks
- [ ] Document configuration
