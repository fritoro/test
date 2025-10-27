import type { FastifyRequest, FastifyReply } from 'fastify';
import crypto from 'crypto';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import nodemailer from 'nodemailer';
import { FindById, update2FAMethod, update2FASecret, enable2FAAuthenticator } from '../models/Users.ts';
import { createOTPSession, getOTPSession, deleteOTPSession } from '../models/OTPSessions.ts';
import { createSession } from '../models/UserSessions.ts';
import { generateAccessToken, generateRefreshToken } from '../token/generateToken.ts';

interface Update2FAMethodBody {
  method: number; // 0=off, 1=email, 2=authenticator
}

interface Setup2FAAuthenticatorBody {
  userId: number;
}

interface Verify2FAAuthenticatorBody {
  userId: number;
  token: string;
  secret: string;
}

interface VerifyLoginOTPBody {
  userId: number;
  code: string;
}

interface ResendLoginOTPBody {
  userId: number;
}

/**
 * Helper: Send OTP via email
 */
async function sendOTPEmail(email: string, code: string): Promise<void> {
  const password = process.env.EMAIL_PASSWORD || '';
  const cleanPassword = password.replace(/\s+/g, '');
  const formattedPassword = cleanPassword.match(/.{1,4}/g)?.join(' ') || cleanPassword;
  
  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: formattedPassword,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || '"Transcendence" <no-reply@myapp.com>',
    to: email,
    subject: "Your Login Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0a0a0a; color: #ffffff;">
        <div style="text-align: center; padding: 20px;">
          <h1 style="color: #fbbf24; margin-bottom: 10px;">Transcendence</h1>
          <h2 style="color: #ffffff; margin-top: 20px;">Login Verification</h2>
        </div>
        <div style="background-color: #1a1a1a; padding: 30px; border-radius: 10px; border: 1px solid #fbbf24;">
          <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
            Someone is trying to login to your account. Please use the code below to verify:
          </p>
          <div style="background-color: #0a0a0a; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; color: #fbbf24; letter-spacing: 5px;">${code}</span>
          </div>
          <p style="font-size: 14px; color: #9ca3af; margin-top: 20px;">
            This code will expire in 5 minutes.
          </p>
          <p style="font-size: 14px; color: #9ca3af; margin-top: 10px;">
            If this wasn't you, please secure your account immediately.
          </p>
        </div>
        <div style="text-align: center; margin-top: 20px; padding: 20px; color: #6b7280; font-size: 12px;">
          <p>© 2025 Transcendence. All rights reserved.</p>
        </div>
      </div>
    `,
    text: `Your login verification code is: ${code}\n\nThis code will expire in 5 minutes.`,
  });
}

/**
 * Update 2FA method (from settings)
 */
export const update2FA = async (
  req: FastifyRequest<{ Body: Update2FAMethodBody }>,
  reply: FastifyReply
) => {
  const { method } = req.body;
  const userId = req.user_infos?.id;

  if (!userId) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }

  // Validate method
  if (![0, 1, 2].includes(method)) {
    return reply.status(400).send({ error: 'Invalid 2FA method. Must be 0 (off), 1 (email), or 2 (authenticator)' });
  }

  try {
    const userIdNum = parseInt(userId);
    const user = await FindById(userId.toString());
    
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    // Don't allow turning OFF 2FA if it's already enabled
    if (method === 0 && user.twofa_method && user.twofa_method > 0) {
      return reply.status(400).send({ error: 'Cannot disable 2FA once enabled' });
    }

    // If switching to authenticator, don't enable it yet (needs setup first)
    if (method === 2) {
      return reply.status(400).send({ 
        error: 'To enable authenticator, use the setup endpoint first',
        requiresSetup: true
      });
    }

    await update2FAMethod(userIdNum, method);

    return reply.send({ 
      message: method === 0 ? '2FA disabled' : method === 1 ? 'Email 2FA enabled' : 'Authenticator 2FA enabled',
      method 
    });
  } catch (error: any) {
    console.error('Error updating 2FA method:', error);
    return reply.status(500).send({ error: 'Failed to update 2FA method' });
  }
};

/**
 * Setup authenticator (generate secret and QR code)
 */
export const setup2FAAuthenticator = async (
  req: FastifyRequest<{ Body: Setup2FAAuthenticatorBody }>,
  reply: FastifyReply
) => {
  const userId = req.user_infos?.id;

  if (!userId) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }

  try {
    const user = await FindById(userId.toString());
    
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Transcendence (${user.username})`,
      issuer: 'Transcendence'
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

    return reply.send({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      message: 'Scan this QR code with your authenticator app'
    });
  } catch (error: any) {
    console.error('Error setting up authenticator:', error);
    return reply.status(500).send({ error: 'Failed to setup authenticator' });
  }
};

/**
 * Verify authenticator setup (first token validation)
 */
export const verify2FAAuthenticator = async (
  req: FastifyRequest<{ Body: Verify2FAAuthenticatorBody }>,
  reply: FastifyReply
) => {
  const { token, secret } = req.body;
  const userId = req.user_infos?.id;

  if (!userId) {
    return reply.status(401).send({ error: 'Unauthorized' });
  }

  try {
    // Verify the token
    const verified = speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: token,
      window: 2 // Allow 2 time steps before/after
    });

    if (!verified) {
      return reply.status(400).send({ error: 'Invalid token' });
    }

    // Enable authenticator 2FA
    const userIdNum = parseInt(userId);
    await enable2FAAuthenticator(userIdNum, secret);

    return reply.send({ 
      message: 'Authenticator 2FA enabled successfully',
      enabled: true
    });
  } catch (error: any) {
    console.error('Error verifying authenticator:', error);
    return reply.status(500).send({ error: 'Failed to verify authenticator' });
  }
};

/**
 * Verify login OTP (email or authenticator)
 * Completes the login process after successful 2FA verification
 */
export const verifyLoginOTP = async (
  req: FastifyRequest<{ Body: VerifyLoginOTPBody }>,
  reply: FastifyReply
) => {
  const { userId, code } = req.body;

  try {
    const user = await FindById(userId.toString());
    
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    let isVerified = false;

    if (user.twofa_method === 1) {
      // Email OTP verification
      const otpSession = await getOTPSession(userId);

      if (!otpSession) {
        return reply.status(400).send({ error: 'No OTP session found' });
      }

      // Check if expired
      if (Date.now() > otpSession.expiry) {
        await deleteOTPSession(userId);
        return reply.status(400).send({ error: 'OTP has expired' });
      }

      // Verify code
      if (code !== otpSession.code) {
        return reply.status(400).send({ error: 'Invalid OTP code' });
      }

      // Delete OTP session after successful verification
      await deleteOTPSession(userId);
      isVerified = true;

    } else if (user.twofa_method === 2) {
      // Authenticator verification
      if (!user.twofa_secret) {
        return reply.status(400).send({ error: 'Authenticator not setup' });
      }

      const verified = speakeasy.totp.verify({
        secret: user.twofa_secret,
        encoding: 'base32',
        token: code,
        window: 2
      });

      if (!verified) {
        return reply.status(400).send({ error: 'Invalid authenticator code' });
      }

      isVerified = true;

    } else {
      return reply.status(400).send({ error: '2FA not enabled for this user' });
    }

    // 2FA verified successfully - complete the login
    if (isVerified) {
      // Generate tokens
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      // Create session
      await createSession(user.id, refreshToken);

      // Clear any old jwt cookie
      if (req.cookies['jwt']) req.cookies['jwt'] = "";

      // Set secure cookie
      reply.setCookie('jwt', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
      });

      // Remove sensitive data from user object
      const { password: _pass, refreshToken: _rt, twofa_secret: _secret, ...neat_user } = user as any;

      return reply.send({
        message: '2FA verification successful',
        user: { ...neat_user },
        accessToken,
        session: { refreshToken }
      });
    }

  } catch (error: any) {
    console.error('Error verifying login OTP:', error);
    return reply.status(500).send({ error: 'Failed to verify OTP' });
  }
};

/**
 * Resend login OTP (email only)
 */
export const resendLoginOTP = async (
  req: FastifyRequest<{ Body: ResendLoginOTPBody }>,
  reply: FastifyReply
) => {
  const { userId } = req.body;

  try {
    const user = await FindById(userId.toString());
    
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    if (user.twofa_method !== 1) {
      return reply.status(400).send({ error: 'Email 2FA not enabled' });
    }

    // Check rate limiting (60 seconds)
    const existingSession = await getOTPSession(userId);
    if (existingSession) {
      const timeSinceCreated = Date.now() - existingSession.created_at;
      const RESEND_COOLDOWN = 60 * 1000; // 60 seconds
      
      if (timeSinceCreated < RESEND_COOLDOWN) {
        const waitTime = Math.ceil((RESEND_COOLDOWN - timeSinceCreated) / 1000);
        return reply.status(400).send({ 
          error: `Please wait ${waitTime} seconds before requesting a new code` 
        });
      }
    }

    // Generate new OTP
    const code = crypto.randomInt(100000, 999999).toString();
    const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes

    // Create new OTP session (overwrites old one)
    await createOTPSession(userId, code, expiry);

    // Send OTP email
    await sendOTPEmail(user.email, code);

    return reply.send({ message: 'OTP sent to your email' });
  } catch (error: any) {
    console.error('Error resending OTP:', error);
    return reply.status(500).send({ error: 'Failed to resend OTP' });
  }
};

/**
 * Send login OTP (called after successful password verification)
 */
export const sendLoginOTP = async (userId: number, email: string): Promise<void> => {
  // Generate 6-digit code
  const code = crypto.randomInt(100000, 999999).toString();
  const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes

  // Create OTP session (deletes any existing one)
  await createOTPSession(userId, code, expiry);

  // Send email
  await sendOTPEmail(email, code);
};
