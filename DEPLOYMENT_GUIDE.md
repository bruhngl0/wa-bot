# 🚀 WhatsApp Bot Deployment Guide

## Deploy to Render (Recommended)

### Step 1: Prepare Your Repository
1. Push your code to GitHub:
   ```bash
   git add .
   git commit -m "Ready for deployment"
   git push origin main
   ```

### Step 2: Deploy to Render
1. Go to [render.com](https://render.com) and sign up/login
2. Click "New +" → "Web Service"
3. Connect your GitHub repository
4. Configure the service:
   - **Name**: `wa-bot`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

### Step 3: Set Environment Variables
In Render dashboard, go to Environment tab and add:

```
NODE_ENV=production
MONGODB_URI=your_mongodb_atlas_connection_string
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_whatsapp_number
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
NOCODB_API_URL=your_nocodb_url
NOCODB_API_TOKEN=your_nocodb_token
```

### Step 4: Update Twilio Webhook
1. Go to Twilio Console → Phone Numbers → Manage → Active Numbers
2. Click on your WhatsApp number
3. Update Webhook URL to: `https://your-app-name.onrender.com/webhook`
4. Set HTTP method to POST
5. Save configuration

### Step 5: Test Deployment
1. Send a message to your WhatsApp bot
2. Check Render logs for any errors
3. Verify the bot responds correctly

## Alternative: Deploy to Railway

### Step 1: Deploy to Railway
1. Go to [railway.app](https://railway.app) and sign up
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Railway will auto-detect Node.js and deploy

### Step 2: Set Environment Variables
In Railway dashboard, go to Variables tab and add all the same environment variables as above.

### Step 3: Update Twilio Webhook
Update webhook URL to: `https://your-app-name.railway.app/webhook`

## Alternative: Deploy to Heroku

### Step 1: Install Heroku CLI
```bash
npm install -g heroku
```

### Step 2: Deploy to Heroku
```bash
heroku create your-app-name
git push heroku main
```

### Step 3: Set Environment Variables
```bash
heroku config:set NODE_ENV=production
heroku config:set MONGODB_URI=your_mongodb_uri
heroku config:set TWILIO_ACCOUNT_SID=your_twilio_sid
heroku config:set TWILIO_AUTH_TOKEN=your_twilio_token
heroku config:set TWILIO_PHONE_NUMBER=your_twilio_number
heroku config:set RAZORPAY_KEY_ID=your_razorpay_key
heroku config:set RAZORPAY_KEY_SECRET=your_razorpay_secret
heroku config:set NOCODB_API_URL=your_nocodb_url
heroku config:set NOCODB_API_TOKEN=your_nocodb_token
```

### Step 4: Update Twilio Webhook
Update webhook URL to: `https://your-app-name.herokuapp.com/webhook`

## Post-Deployment Checklist

- [ ] Bot responds to "hi" or "hey"
- [ ] Booking flow works end-to-end
- [ ] Payment integration works
- [ ] Database connections are stable
- [ ] Webhook receives messages correctly
- [ ] Error handling works properly

## Monitoring

- Check Render/Railway/Heroku logs regularly
- Monitor MongoDB Atlas for connection issues
- Test webhook with Twilio's webhook testing tool
- Set up uptime monitoring (UptimeRobot, Pingdom)

## Troubleshooting

### Common Issues:
1. **Webhook not receiving messages**: Check URL and Twilio configuration
2. **Database connection errors**: Verify MongoDB URI and network access
3. **Payment failures**: Check Razorpay credentials and webhook URLs
4. **Memory issues**: Upgrade to paid plan if needed

### Debug Commands:
```bash
# Check logs
heroku logs --tail

# Test webhook locally
curl -X POST "https://your-app.onrender.com/webhook" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "Body=test&From=whatsapp:+1234567890"
```

## Security Notes

- Never commit `.env` files to Git
- Use environment variables for all secrets
- Enable HTTPS (automatic on most platforms)
- Set up proper CORS policies
- Use rate limiting (already implemented)
- Monitor for suspicious activity

Your bot is now ready for production! 🎉
