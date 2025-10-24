# Deployment Guide

This guide will help you deploy your WhatsApp Sports Booking Bot to production.

## Prerequisites

Before deploying, ensure you have:

1. ✅ All environment variables configured
2. ✅ Twilio WhatsApp Business API setup
3. ✅ MongoDB Atlas database created
4. ✅ Razorpay account configured
5. ✅ NocoDB account (optional but recommended)

## Deployment Options

### Option 1: Render (Recommended - Free Tier Available)

1. **Create Render Account**
   - Go to [render.com](https://render.com)
   - Sign up with GitHub

2. **Connect Repository**
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the repository containing your bot

3. **Configure Service**
   ```
   Name: wa-bot
   Environment: Node
   Build Command: npm install
   Start Command: npm start
   ```

4. **Set Environment Variables**
   Add all variables from your `.env` file:
   ```
   TWILIO_ACCOUNT_SID=your_twilio_account_sid
   TWILIO_AUTH_TOKEN=your_twilio_auth_token
   TWILIO_PHONE_NUMBER=whatsapp:+14155238886
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/wa-bot
   RAZORPAY_KEY_ID=your_razorpay_key_id
   RAZORPAY_KEY_SECRET=your_razorpay_key_secret
   PORT=3000
   NODE_ENV=production
   BASE_URL=https://your-app-name.onrender.com
   ADMIN_API_KEY=your_secure_admin_key
   NOCODB_URL=your_nocodb_url
   NOCODB_API_KEY=your_nocodb_api_key
   NOCODB_PROJECT_ID=your_project_id
   ```

5. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment to complete
   - Note your app URL (e.g., `https://your-app-name.onrender.com`)

### Option 2: Railway

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub

2. **Deploy from GitHub**
   - Click "New Project" → "Deploy from GitHub repo"
   - Select your repository

3. **Configure Environment**
   - Go to "Variables" tab
   - Add all environment variables from your `.env` file

4. **Deploy**
   - Railway will automatically detect Node.js
   - Deploy and get your app URL

### Option 3: Heroku

1. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   ```

2. **Create Heroku App**
   ```bash
   heroku create your-app-name
   ```

3. **Set Environment Variables**
   ```bash
   heroku config:set TWILIO_ACCOUNT_SID=your_twilio_account_sid
   heroku config:set TWILIO_AUTH_TOKEN=your_twilio_auth_token
   # ... add all other variables
   ```

4. **Deploy**
   ```bash
   git push heroku main
   ```

## Post-Deployment Setup

### 1. Configure Twilio Webhook

1. Go to your Twilio Console
2. Navigate to WhatsApp → Sandbox Settings
3. Set webhook URL to: `https://your-app-url.com/webhook`
4. Save configuration

### 2. Test the Bot

1. Send a WhatsApp message to your Twilio number
2. Follow the conversation flow
3. Test payment integration (use Razorpay test mode)

### 3. Set Up NocoDB Admin Dashboard

1. Go to [nocodb.com](https://nocodb.com)
2. Create a new project
3. Connect to your MongoDB Atlas database
4. Select the `bookings` collection
5. Configure views and permissions

### 4. Monitor Your Application

- Check application logs regularly
- Monitor payment success rates
- Track booking statistics
- Set up error alerts

## Environment Variables Reference

| Variable | Description | Required |
|----------|-------------|----------|
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | ✅ |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | ✅ |
| `TWILIO_PHONE_NUMBER` | Twilio WhatsApp Number | ✅ |
| `MONGODB_URI` | MongoDB Connection String | ✅ |
| `RAZORPAY_KEY_ID` | Razorpay Key ID | ✅ |
| `RAZORPAY_KEY_SECRET` | Razorpay Key Secret | ✅ |
| `PORT` | Server Port (default: 3000) | ❌ |
| `NODE_ENV` | Environment (production/development) | ❌ |
| `BASE_URL` | Your app's base URL | ✅ |
| `ADMIN_API_KEY` | Admin API authentication key | ✅ |
| `NOCODB_URL` | NocoDB instance URL | ❌ |
| `NOCODB_API_KEY` | NocoDB API Key | ❌ |
| `NOCODB_PROJECT_ID` | NocoDB Project ID | ❌ |

## Security Checklist

- [ ] Use strong, unique API keys
- [ ] Enable HTTPS (automatic on Render/Railway)
- [ ] Set up rate limiting
- [ ] Validate all webhook signatures
- [ ] Use environment variables for secrets
- [ ] Enable MongoDB Atlas IP whitelist
- [ ] Set up monitoring and alerts

## Scaling Considerations

### Free Tier Limits

**Render Free Tier:**
- 750 hours/month
- Sleeps after 15 minutes of inactivity
- 512MB RAM

**Railway Free Tier:**
- $5 credit monthly
- 512MB RAM
- No sleep

### Upgrade Options

When you need more resources:

1. **Render Paid Plans**: $7/month for always-on service
2. **Railway Paid Plans**: Pay-as-you-use pricing
3. **Heroku**: $7/month for basic dyno

### Performance Optimization

1. **Database Indexing**: Ensure proper MongoDB indexes
2. **Caching**: Implement Redis for session caching
3. **CDN**: Use CloudFlare for static assets
4. **Monitoring**: Set up application monitoring

## Troubleshooting

### Common Issues

1. **Webhook Not Receiving Messages**
   - Check Twilio webhook URL configuration
   - Verify HTTPS certificate
   - Check application logs

2. **Database Connection Issues**
   - Verify MongoDB URI
   - Check IP whitelist in MongoDB Atlas
   - Ensure database user permissions

3. **Payment Failures**
   - Verify Razorpay credentials
   - Check webhook URL configuration
   - Test with Razorpay test mode

4. **Application Crashes**
   - Check environment variables
   - Review application logs
   - Verify all dependencies are installed

### Getting Help

1. Check application logs in your hosting platform
2. Test endpoints using curl or Postman
3. Verify all environment variables are set
4. Check Twilio and Razorpay dashboards for errors

## Maintenance

### Regular Tasks

1. **Monitor Logs**: Check for errors daily
2. **Update Dependencies**: Keep packages updated
3. **Backup Database**: Regular MongoDB backups
4. **Review Analytics**: Check booking trends
5. **Test Payments**: Verify payment flow works

### Updates

1. **Code Updates**: Deploy through your hosting platform
2. **Database Migrations**: Update schemas carefully
3. **Environment Changes**: Update variables in hosting platform
4. **Dependencies**: Update package.json and redeploy

## Support

For deployment issues:
1. Check hosting platform documentation
2. Review application logs
3. Test locally first
4. Contact platform support if needed

Your WhatsApp Sports Booking Bot is now ready for production! 🚀
