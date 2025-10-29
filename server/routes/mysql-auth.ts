import express from 'express';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import { storage } from '../mysql-storage';
import { aadhaarLoginSchema, verifyOtpSchema } from '../../shared/mysql-schema';

const router = express.Router();

// In-memory storage for OTPs (use Redis or database in production)
const otpStorage = new Map<string, {
  otp: string;
  email: string;
  phone: string;
  userType: 'citizen' | 'government';
  expiresAt: number;
  attempts: number;
}>();

// Email transporter setup
let transporter: nodemailer.Transporter;

// Function to initialize email transporter
export function initializeEmailTransporter() {
  try {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    console.log('Email transporter initialized with Gmail SMTP');
  } catch (error) {
    console.error('Failed to initialize email transporter:', error);
    throw error;
  }
}

// Function to generate 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Function to send HTML email with OTP
async function sendOTPEmail(email: string, phone: string, otp: string, userType: string) {
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            .email-container {
                font-family: Arial, sans-serif;
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
                background-color: #f9f9f9;
            }
            .header {
                background-color: #2563eb;
                color: white;
                text-align: center;
                padding: 20px;
                border-radius: 8px 8px 0 0;
            }
            .content {
                background-color: white;
                padding: 30px;
                border-radius: 0 0 8px 8px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .otp-box {
                background-color: #f3f4f6;
                border: 2px dashed #2563eb;
                padding: 20px;
                text-align: center;
                margin: 20px 0;
                border-radius: 8px;
            }
            .otp-code {
                font-size: 32px;
                font-weight: bold;
                color: #2563eb;
                letter-spacing: 8px;
                margin: 10px 0;
            }
            .warning {
                color: #dc2626;
                font-size: 14px;
                margin-top: 20px;
            }
        </style>
    </head>
    <body>
        <div class="email-container">
            <div class="header">
                <h1>🏛️ SevaPortal</h1>
                <p>Government Document Management System</p>
            </div>
            <div class="content">
                <h2>Your Login OTP</h2>
                <p>Hello,</p>
                <p>You have requested to login to SevaPortal as a <strong>${userType}</strong>. Please use the following OTP to complete your login:</p>
                
                <div class="otp-box">
                    <p>Your OTP Code:</p>
                    <div class="otp-code">${otp}</div>
                    <p><strong>Valid for 5 minutes</strong></p>
                </div>
                
                <div style="background-color: #f8f9fa; padding: 15px; border-radius: 8px; margin: 15px 0;">
                  <p style="margin: 5px 0;"><strong>📧 Email:</strong> ${email}</p>
                  <p style="margin: 5px 0;"><strong>📱 Phone:</strong> +91-${phone}</p>
                  <p style="margin: 5px 0;"><strong>👤 User Type:</strong> ${userType.charAt(0).toUpperCase() + userType.slice(1)}</p>
                </div>
                
                <p>If you didn't request this OTP, please ignore this email or contact support.</p>
                
                <div class="warning">
                    <strong>Security Notice:</strong>
                    <ul>
                        <li>Never share this OTP with anyone</li>
                        <li>Government officials will never ask for your OTP</li>
                        <li>This OTP expires in 5 minutes</li>
                    </ul>
                </div>
                
                <p>Best regards,<br>SevaPortal Team</p>
            </div>
        </div>
    </body>
    </html>
  `;

  if (!transporter) {
    throw new Error('Email transporter not initialized');
  }

  const mailOptions = {
    from: `"SevaPortal" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `SevaPortal - ${userType} Login OTP`,
    html: htmlContent
  };

  return transporter.sendMail(mailOptions);
}


// Route 1: Send OTP (Unified for both citizens and government employees)
router.post('/send-otp', async (req, res) => {
  try {
    const { aadhaarNumber } = aadhaarLoginSchema.parse(req.body);
    
    // Step 1: Fetch user by Aadhaar number
    const user = await storage.getUserByAadhaar(aadhaarNumber);
    if (!user) {
      return res.status(404).json({ 
        error: 'No account found with this Aadhaar number',
        message: 'Please try one of these sample Aadhaar numbers:',
        sampleNumbers: {
          citizen: ['123456789012', '234567890123', '345678901234'],
          government: ['111222333444', '222333444555', '333444555666']
        }
      });
    }

    // Step 2: Check if user is government employee
    let userType: 'citizen' | 'government' = user.userType;
    let designation = '';
    
    if (userType === 'government') {
      const govEmployee = await storage.getGovernmentEmployeeByUserId(user.id);
      if (govEmployee) {
        designation = govEmployee.designation;
      }
    }
    
    // Step 3: Generate 6-digit OTP
    const otp = generateOTP();
    
    // Step 4: Use actual user email and phone
    const email = user.email;
    const phone = user.phone;
    
    // Step 5: Store OTP with expiration (5 minutes)
    const otpData = {
      otp,
      email,
      phone,
      userType,
      expiresAt: Date.now() + (5 * 60 * 1000), // 5 minutes
      attempts: 0
    };
    otpStorage.set(aadhaarNumber, otpData);
    
    // Step 6: Log OTP in database
    await storage.createOtpLog({
      aadhaarNumber,
      otpCode: otp,
      phoneNumber: phone,
      email,
      purpose: "login",
      status: "sent",
      expiresAt: new Date(otpData.expiresAt),
    });
    
    // Step 7: Send OTP via email only
    let emailSent = false;
    
    // Send Email OTP
    try {
      await sendOTPEmail(email, phone, otp, userType);
      emailSent = true;
      console.log(`Email OTP sent successfully to ${email}`);
    } catch (emailError: any) {
      console.log(`Email sending failed: ${emailError?.message || emailError}`);
    }
    
    // Log OTP for debugging if email fails
    if (!emailSent) {
      console.log(`IMPORTANT - Email failed. OTP for ${aadhaarNumber}: ${otp}`);
    }
    
    console.log(`OTP for ${aadhaarNumber} (${userType}): ${otp}`); // For debugging - remove in production
    
    res.json({
      message: 'OTP sent successfully to your email',
      email: email,
      userType: userType,
      userName: user.name,
      ...(designation && { designation })
    });
    
  } catch (error) {
    console.error('Send OTP Error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Please provide a valid 12-digit Aadhaar number' 
      });
    }
    res.status(500).json({ 
      error: 'Failed to send OTP. Please try again.' 
    });
  }
});

// Route 2: Verify OTP and Login (Unified for both citizens and government employees)
router.post('/verify-otp', async (req, res) => {
  try {
    const { aadhaarNumber, otp } = verifyOtpSchema.parse(req.body);
    
    // Get stored OTP data
    const storedOtpData = otpStorage.get(aadhaarNumber);
    if (!storedOtpData) {
      return res.status(400).json({ 
        error: 'No OTP found. Please request a new OTP.' 
      });
    }
    
    // Check if OTP is expired
    if (Date.now() > storedOtpData.expiresAt) {
      otpStorage.delete(aadhaarNumber);
      return res.status(400).json({ 
        error: 'OTP has expired. Please request a new OTP.' 
      });
    }
    
    // Check attempts (prevent brute force)
    if (storedOtpData.attempts >= 3) {
      otpStorage.delete(aadhaarNumber);
      return res.status(400).json({ 
        error: 'Too many invalid attempts. Please request a new OTP.' 
      });
    }
    
    // Verify OTP
    if (storedOtpData.otp !== otp) {
      storedOtpData.attempts++;
      otpStorage.set(aadhaarNumber, storedOtpData);
      return res.status(400).json({ 
        error: `Invalid OTP. ${3 - storedOtpData.attempts} attempts remaining.` 
      });
    }
    
    // OTP is correct - grant access
    otpStorage.delete(aadhaarNumber); // Remove used OTP
    
    // Fetch actual user from database
    const user = await storage.getUserByAadhaar(aadhaarNumber);
    if (!user) {
      return res.status(404).json({ 
        error: 'User not found' 
      });
    }

    // Set up session based on user type
    if (user.userType === 'government') {
      const govEmployee = await storage.getGovernmentEmployeeByUserId(user.id);
      (req as any).session.adminId = govEmployee?.id;
      (req as any).session.userId = user.id;
      
      res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          aadhaarNumber: user.aadhaarNumber,
          type: 'admin',
          userType: 'government',
          employeeId: govEmployee?.employeeId,
          designation: govEmployee?.designation,
        }
      });
    } else {
      (req as any).session.userId = user.id;
      
      res.json({
        message: 'Login successful',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          aadhaarNumber: user.aadhaarNumber,
          type: 'user',
          userType: 'citizen',
        }
      });
    }
    
  } catch (error) {
    console.error('Verify OTP Error:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        error: 'Please provide both valid Aadhaar number and OTP' 
      });
    }
    res.status(500).json({ 
      error: 'Failed to verify OTP. Please try again.' 
    });
  }
});

// Route 3: Get current user info
router.get('/me', async (req, res) => {
  try {
    const userId = (req as any).session?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.userType === 'government') {
      const govEmployee = await storage.getGovernmentEmployeeByUserId(user.id);
      res.json({
        type: 'admin',
        admin: {
          id: user.id,
          name: user.name,
          email: user.email,
          aadhaarNumber: user.aadhaarNumber,
          userType: 'government',
          employeeId: govEmployee?.employeeId,
          designation: govEmployee?.designation,
        }
      });
    } else {
      res.json({
        type: 'user',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          aadhaarNumber: user.aadhaarNumber,
          userType: 'citizen',
        }
      });
    }
  } catch (error) {
    console.error('Get user info error:', error);
    res.status(500).json({ error: 'Failed to get user information' });
  }
});

// Route 4: Logout
router.post('/logout', (req, res) => {
  (req as any).session.destroy((err: any) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

export default router;
