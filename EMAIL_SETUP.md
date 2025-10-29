# Email Setup Guide for SevaPortal

## 🚀 **Quick Setup to Send Real OTPs**

### **Option 1: Gmail SMTP (Recommended)**

#### **Step 1: Enable 2-Factor Authentication**
1. Go to your Google Account settings
2. Enable 2-Factor Authentication if not already enabled

#### **Step 2: Generate App Password**
1. Go to: https://myaccount.google.com/apppasswords
2. Select "Mail" and "Windows Computer" (or Other)
3. Generate password (16-character code)
4. Copy this password

#### **Step 3: Create Environment File**
Create a `.env` file in the project root with:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-character-app-password
```

### **Option 2: Use Temporary Email Service**

#### **Mailtrap (Free for Testing)**
1. Sign up at: https://mailtrap.io/
2. Get SMTP credentials from your inbox
3. Update `.env` file:
```env
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your-mailtrap-username
SMTP_PASS=your-mailtrap-password
```

### **Option 3: Use Nodemailer with Ethereal (Testing)**
For testing purposes, you can use Ethereal Email:
```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=ethereal-username
SMTP_PASS=ethereal-password
```

## 📱 **SMS Integration (Future Enhancement)**

For SMS functionality, you can integrate:
- **Twilio** - Popular SMS service
- **AWS SNS** - Amazon's SMS service  
- **MSG91** - Indian SMS service
- **TextLocal** - UK-based SMS service

## 🔧 **Current Configuration**

The system is configured to:
- ✅ Send OTP to: ``
- ✅ Send OTP to: `` (phone number)
- ✅ Display both email and phone in UI
- ✅ Log OTP in console as backup

## 🎯 **Testing Without Email Setup**

If you don't want to set up email right now:
1. The OTP will still be printed in the console
2. Use the OTP from console to login
3. The system works perfectly without email

## 🚨 **Important Notes**

- **Gmail Security**: Use App Passwords, not your regular password
- **Rate Limits**: Gmail has sending limits (500 emails/day for free accounts)
- **Production**: Use professional email service for production
- **SMS**: Currently only email is implemented, SMS requires additional service

## ✅ **Current Status**

- ✅ Email system is ready to send
- ✅ OTP generation working
- ✅ Fallback to console logging
- ✅ UI shows both email and phone
- ⏳ Waiting for SMTP credentials to send real emails
