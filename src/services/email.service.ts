import nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private static transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  // Send email with improved error handling and logging
  static async sendEmail(options: EmailOptions): Promise<{success: boolean, messageId?: string, error?: string}> {
    try {
      console.log('📧 Attempting to send email to:', options.to);
      console.log('📧 Email subject:', options.subject);
      
      // Verify SMTP configuration
      if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        throw new Error('SMTP credentials not configured. Please check SMTP_USER and SMTP_PASS environment variables.');
      }

      const mailOptions = {
        from: `"Digital Contracts" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || options.html.replace(/<[^>]*>/g, '') // Strip HTML for text version
      };

      console.log('📧 Mail options configured, sending...');
      const info = await this.transporter.sendMail(mailOptions);
      
      console.log('✅ Email sent successfully!');
      console.log('📋 Message ID:', info.messageId);
      console.log('📋 Accepted recipients:', info.accepted);
      console.log('📋 Rejected recipients:', info.rejected);
      
      if (info.rejected && info.rejected.length > 0) {
        console.warn('⚠️ Some recipients were rejected:', info.rejected);
        return {
          success: false,
          error: `Email rejected by server for: ${info.rejected.join(', ')}`
        };
      }
      
      return {
        success: true,
        messageId: info.messageId
      };
    } catch (error: any) {
      console.error('❌ Email send error:', error);
      console.error('❌ Error code:', error.code);
      console.error('❌ Error message:', error.message);
      
      let errorMessage = 'Failed to send email';
      
      if (error.code === 'EAUTH') {
        errorMessage = 'SMTP authentication failed. Please check email credentials.';
      } else if (error.code === 'ECONNECTION') {
        errorMessage = 'Failed to connect to SMTP server. Please check SMTP settings.';
      } else if (error.code === 'ESOCKET') {
        errorMessage = 'Network connection error. Please check your internet connection.';
      } else if (error.code === 'ETIMEDOUT') {
        errorMessage = 'Email sending timed out. Please try again.';
      } else {
        errorMessage = error.message || 'Unknown email error';
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  // Send verification OTP with improved error handling
  static async sendVerificationOTP(email: string, otp: string): Promise<{success: boolean, messageId?: string, error?: string}> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .otp-code { font-size: 36px; font-weight: bold; color: #667eea; text-align: center; background: white; padding: 20px; border-radius: 10px; margin: 20px 0; letter-spacing: 5px; }
          .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; color: #6c757d; font-size: 14px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔐 Email Verification</h1>
          <p>Welcome to Digital Contracts Platform</p>
        </div>
        <div class="content">
          <p>Hello,</p>
          <p>Thank you for registering with Digital Contracts. To complete your registration, please verify your email address using the OTP code below:</p>
          
          <div class="otp-code">${otp}</div>
          
          <div class="warning">
            <strong>⚠️ Important:</strong>
            <ul>
              <li>This OTP is valid for 10 minutes only</li>
              <li>Do not share this code with anyone</li>
              <li>If you didn't request this, please ignore this email</li>
            </ul>
          </div>
          
          <p>Once verified, you'll be able to:</p>
          <ul>
            <li>✅ Create and manage digital contracts</li>
            <li>✅ Add your Polkadot wallet addresses</li>
            <li>✅ Sign contracts securely</li>
          </ul>
        </div>
        <div class="footer">
          <p>This is an automated email from Digital Contracts Platform</p>
          <p>© 2024 Digital Contracts. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    console.log('🔐 Sending verification OTP to:', email);
    console.log('🔐 Generated OTP:', otp);
    
    const result = await this.sendEmail({
      to: email,
      subject: '🔐 Verify Your Email - Digital Contracts',
      html
    });
    
    if (result.success) {
      console.log('✅ Verification OTP email sent successfully');
    } else {
      console.error('❌ Failed to send verification OTP:', result.error);
    }
    
    return result;
  }

  // Send password reset OTP with improved error handling
  static async sendPasswordResetOTP(email: string, otp: string): Promise<{success: boolean, messageId?: string, error?: string}> {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .otp-code { font-size: 36px; font-weight: bold; color: #ff6b6b; text-align: center; background: white; padding: 20px; border-radius: 10px; margin: 20px 0; letter-spacing: 5px; }
          .warning { background: #ffe6e6; border: 1px solid #ff9999; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; color: #6c757d; font-size: 14px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🔓 Password Reset</h1>
          <p>Reset Your Password</p>
        </div>
        <div class="content">
          <p>Hello,</p>
          <p>You requested to reset your password for your Digital Contracts account. Use the OTP code below to reset your password:</p>
          
          <div class="otp-code">${otp}</div>
          
          <div class="warning">
            <strong>🚨 Security Notice:</strong>
            <ul>
              <li>This OTP is valid for 10 minutes only</li>
              <li>Do not share this code with anyone</li>
              <li>If you didn't request this reset, please ignore this email and consider changing your password</li>
              <li>Make sure you're on the official Digital Contracts website</li>
            </ul>
          </div>
          
          <p><strong>What's next?</strong></p>
          <ol>
            <li>Enter this OTP code on the password reset page</li>
            <li>Create a new strong password</li>
            <li>Log in with your new credentials</li>
          </ol>
        </div>
        <div class="footer">
          <p>This is an automated email from Digital Contracts Platform</p>
          <p>© 2024 Digital Contracts. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    console.log('🔓 Sending password reset OTP to:', email);
    console.log('🔓 Generated OTP:', otp);
    
    const result = await this.sendEmail({
      to: email,
      subject: '🔓 Password Reset Request - Digital Contracts',
      html
    });
    
    if (result.success) {
      console.log('✅ Password reset OTP email sent successfully');
    } else {
      console.error('❌ Failed to send password reset OTP:', result.error);
    }
    
    return result;
  }

  // Send welcome email after successful verification
  static async sendWelcomeEmail(email: string, firstName?: string): Promise<{success: boolean, messageId?: string, error?: string}> {
    const name = firstName || 'there';
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #10ac84 0%, #1dd1a1 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .feature-list { background: white; padding: 20px; border-radius: 10px; margin: 20px 0; }
          .footer { text-align: center; color: #6c757d; font-size: 14px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎉 Welcome to Digital Contracts!</h1>
          <p>Your account is now verified and ready</p>
        </div>
        <div class="content">
          <p>Hello ${name},</p>
          <p>Congratulations! Your email has been verified successfully. You now have full access to the Digital Contracts platform.</p>
          
          <div class="feature-list">
            <h3>🚀 What you can do now:</h3>
            <ul>
              <li>📝 Create and manage digital contracts</li>
              <li>🔐 Add your Polkadot wallet addresses</li>
              <li>✍️ Sign contracts securely with blockchain technology</li>
              <li>📊 Track contract status and signatures</li>
              <li>💾 Secure file storage with Storj DCS</li>
            </ul>
          </div>
          
          <p><strong>Next Steps:</strong></p>
          <ol>
            <li>Log in to your account</li>
            <li>Add your Polkadot wallet public keys</li>
            <li>Start creating your first digital contract</li>
          </ol>
          
          <p>If you need any help, feel free to reach out to our support team.</p>
        </div>
        <div class="footer">
          <p>Thanks for choosing Digital Contracts Platform!</p>
          <p>© 2024 Digital Contracts. All rights reserved.</p>
        </div>
      </body>
      </html>
    `;

    console.log('🎉 Sending welcome email to:', email);
    
    const result = await this.sendEmail({
      to: email,
      subject: '🎉 Welcome to Digital Contracts - You\'re All Set!',
      html
    });
    
    if (result.success) {
      console.log('✅ Welcome email sent successfully');
    } else {
      console.error('❌ Failed to send welcome email:', result.error);
    }
    
    return result;
  }
}