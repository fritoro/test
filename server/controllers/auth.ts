import type { FastifyRequest, FastifyReply } from 'fastify';
import bcrypt from 'bcrypt';
import  {findByEmailOrUsername, createUser, FindByUser}  from '../models/Users.ts';
import { createPendingSignup, getPendingSignup, deletePendingSignup } from '../models/EmailVerifications.ts';
import { createSession, deleteSessionByToken, findSessionByToken } from '../models/UserSessions.ts';
import { db } from '../db/db.ts';
import { generateAccessToken, generateRefreshToken } from '../token/generateToken.ts';
import {User} from '../models/Users';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
// import {InsertTotp, VerifyTotp, UpdateStateTotp} from '../models/Users.ts';
import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { sendLoginOTP } from './twofa.ts';

interface LoginBody {
  username: string;
  password: string;
}

interface SignUpBody {
  username: string;
  password: string;
  email: string;
}

interface SetupBody {
  email: string;
}

interface VerifyBody {
  email: string;
  token: string;
}


export const Login = async (req: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) => {
	const { username, password } = req.body;

	if (!username || !password) {
		return reply.status(400).send({ error: 'Username and password are required.' });
	}

	// Find user by username (convert to lowercase for case-insensitive search)
	try {
		const findUser:User | null = await FindByUser(username.toLowerCase())
		if (!findUser)  return reply.status(401).send({message:'user not exist'})
		
		// Compare password
		const match = await bcrypt.compare(password, findUser.password);
		if (!match) return reply.status(401).send({message:'incorrect password'});

		// Check if 2FA is enabled
		if (findUser.twofa_method && findUser.twofa_method > 0) {
			// 2FA is enabled - send OTP for email or return requires2FA for authenticator
			if (findUser.twofa_method === 1) {
				// Email 2FA - send OTP
				try {
					await sendLoginOTP(findUser.id, findUser.email);
					return reply.status(200).send({
						requires2FA: true,
						method: 1,
						userId: findUser.id,
						message: 'OTP sent to your email'
					});
				} catch (otpError: any) {
					console.error('Failed to send OTP:', otpError);
					return reply.status(500).send({ error: 'Failed to send OTP' });
				}
			} else if (findUser.twofa_method === 2) {
				// Authenticator 2FA - return requires2FA
				return reply.status(200).send({
					requires2FA: true,
					method: 2,
					userId: findUser.id,
					message: 'Enter code from your authenticator app'
				});
			}
		}

		// No 2FA - proceed with normal login
		const accessToken = generateAccessToken(findUser);
		const refreshToken = generateRefreshToken(findUser);

    await createSession(findUser.id, refreshToken);

    if (req.cookies["jwt"]) req.cookies["jwt"] = ""; // replace older cookie if any

		// Set secure cookie configuration
		reply.setCookie('jwt', refreshToken, {
			httpOnly: true,
			secure: process.env.NODE_ENV === 'production', // Use HTTPS in production
			sameSite: 'strict', // Prevent CSRF attacks
			path: '/',
			maxAge: 24 * 60 * 60 * 1000 // 24 hours
		});

		const { password:_pass, refreshToken: _rt, ...neat_user } = findUser as any;
		return reply.status(200).send({ user: {...neat_user}, accessToken, session: { refreshToken }});

	} catch(err:any)
	{
		console.error("SignIn error:", err.message);
		return reply.status(500).send({ error: 'Internal server error' });
	}

};



// SignUp - Store pending signup and send verification email
export const SignUp = async (req: FastifyRequest<{ Body: SignUpBody }>, reply: FastifyReply) => {
	const { username, password, email } = req.body;

	if (!username || !password || !email) {
		return reply.status(400).send({ error: 'Missing required fields' });
	}

	// Username validation: must not contain spaces
	if (/\s/.test(username)) {
		return reply.status(400).send({ message: 'Username cannot contain spaces' });
	}

	// Password validation: must contain both letters and numbers
	const hasNumber = /\d/.test(password);
	const hasLetter = /[a-zA-Z]/.test(password);
	if (!hasNumber || !hasLetter) {
		return reply.status(400).send({ message: 'Password must contain both letters and numbers' });
	}

	// Convert username to lowercase before saving
	const lowercaseUsername = username.toLowerCase();

	try {
		// Check if username or email already exists in users table
		const existingUser = await findByEmailOrUsername(email, lowercaseUsername);
	
		if (existingUser) {
			return reply.status(409).send({ error: 'User already exists' });
		}
	
		const salt = await bcrypt.genSalt(10);
		const hashedPass = await bcrypt.hash(password, salt);
		
		// Generate 6-digit code
		const code = crypto.randomInt(100000, 999999).toString();
		const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes

		// Store pending signup (overwrites if email exists)
		await createPendingSignup(lowercaseUsername, email, hashedPass, code, expiry);

		// Send verification email
		try {
			await sendVerificationEmail(email, code);
			
			return reply.status(201).send({ 
				message: 'Verification code sent to your email',
				emailSent: true
			});
		} catch (emailError: any) {
			console.error("Failed to send verification email:", emailError);
			
			return reply.status(500).send({ 
				error: 'Failed to send verification email. Please try again.',
				emailSent: false
			});
		}

	} catch (err: any) {
		console.error("Signup error:", err.message);
		return reply.status(500).send({ error: 'Internal server error' });
	}

};

// Helper: Send verification email
async function sendVerificationEmail(email: string, code: string): Promise<void> {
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
		subject: "Your Email Verification Code",
		html: `
			<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0a0a0a; color: #ffffff;">
				<div style="text-align: center; padding: 20px;">
					<h1 style="color: #fbbf24; margin-bottom: 10px;">Transcendence</h1>
					<h2 style="color: #ffffff; margin-top: 20px;">Email Verification</h2>
				</div>
				<div style="background-color: #1a1a1a; padding: 30px; border-radius: 10px; border: 1px solid #fbbf24;">
					<p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
						Thank you for signing up! Please use the verification code below to activate your account:
					</p>
					<div style="background-color: #0a0a0a; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
						<span style="font-size: 32px; font-weight: bold; color: #fbbf24; letter-spacing: 5px;">${code}</span>
					</div>
					<p style="font-size: 14px; color: #9ca3af; margin-top: 20px;">
						This code will expire in 5 minutes.
					</p>
					<p style="font-size: 14px; color: #9ca3af; margin-top: 10px;">
						If you didn't request this code, please ignore this email.
					</p>
				</div>
				<div style="text-align: center; margin-top: 20px; padding: 20px; color: #6b7280; font-size: 12px;">
					<p>© 2025 Transcendence. All rights reserved.</p>
				</div>
			</div>
		`,
		text: `Your email verification code is: ${code}\n\nThis code will expire in 5 minutes.`,
	});
}

// Verify Email
export const VerifyEmail = async (req: FastifyRequest<{ Body: { email: string; code: string } }>, reply: FastifyReply) => {
	const { email, code } = req.body;

	try {
		const pending = await getPendingSignup(email);

		if (!pending) {
			return reply.status(404).send({ message: "No pending signup found for this email" });
		}

		// Check if code expired
		if (Date.now() > pending.expiry) {
			return reply.status(400).send({ message: "Verification code has expired" });
		}

		// Verify code
		if (code !== pending.code) {
			return reply.status(400).send({ message: "Invalid verification code" });
		}

		// Create the actual user account
		await createUser(pending.username, pending.email, pending.password);

		// Delete pending signup
		await deletePendingSignup(email);

		return reply.status(200).send({ message: "Email verified successfully! You can now login." });
	} catch (error: any) {
		console.error("Error verifying email code:", error);
		return reply.status(500).send({ message: "Failed to verify email" });
	}
};

// Resend Verification Email
export const ResendVerificationEmail = async (req: FastifyRequest<{ Body: { email: string } }>, reply: FastifyReply) => {
	const { email } = req.body;

	try {
		const pending = await getPendingSignup(email);

		if (!pending) {
			return reply.status(404).send({ message: "No pending signup found for this email" });
		}

		// Check rate limiting (60 seconds between resends)
		const timeSinceCreated = Date.now() - pending.created_at;
		const RESEND_COOLDOWN = 60 * 1000; // 60 seconds
		
		if (timeSinceCreated < RESEND_COOLDOWN) {
			const waitTime = Math.ceil((RESEND_COOLDOWN - timeSinceCreated) / 1000);
			return reply.status(400).send({ 
				message: `Please wait ${waitTime} seconds before requesting a new code` 
			});
		}

		// Generate new code
		const code = crypto.randomInt(100000, 999999).toString();
		const expiry = Date.now() + 5 * 60 * 1000; // 5 minutes

		// Update pending signup with new code (overwrites old one)
		await createPendingSignup(pending.username, pending.email, pending.password, code, expiry);

		// Send new verification email
		await sendVerificationEmail(email, code);

		return reply.send({ message: "Verification code sent to your email" });
	} catch (error: any) {
		console.error("Error resending verification email:", error);
		return reply.status(500).send({ message: "Failed to resend verification email" });
	}
};


export const Logout = async (req: FastifyRequest, res:FastifyReply) => {
	const cookies = req.cookies;
	if (!cookies?.jwt) return res.send(203);
	const refreshToken = cookies.jwt;
	try {
		await deleteSessionByToken(refreshToken); // delete only this session
		res.clearCookie('jwt', { 
			httpOnly: true, 
			secure: process.env.NODE_ENV === 'production', 
			sameSite: 'strict', 
			path: '/' 
		});
		res.send(204);
	} catch (err:any) {
		console.error('Logout error:', err.message);
		return res.status(500).send({ error: 'Internal server error' });
	}
}

// export const totp = async (req: FastifyRequest<{ Body: SetupBody }>, res:FastifyReply) => {
// 	const { email } = req.body;
  
// 	const secret = speakeasy.generateSecret({
// 	  name: `Transcedence (${email})`,
// 	  length: 20,
// 	});
// 	try {
// 		const user = await InsertTotp(email, secret);
// 	}catch (e:any)
// 	{
// 		console.error('Logout error:', e.message);
// 		return res.status(500).send({ error: 'Internal server error' });
// 	}

// 	const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url!);
  
// 	return res.send({
// 	  secret: secret.base32,
// 	  qrCodeDataUrl,
// 	});
//   };
  
// export const verify_top = async (req:FastifyRequest<{ Body: VerifyBody }>, res: FastifyReply) => {
// 	const { email, token } = req.body;
  
// 	try {
// 		const userSecret = await VerifyTotp(email);
// 		const verified = speakeasy.totp.verify({
// 		  secret: userSecret,
// 		  encoding: 'base32',
// 		  token,
// 		  window: 1,
// 		});
	  
// 		if (verified) {
// 			await UpdateStateTotp(email);
// 		  return res.send({ success: true, message: 'TOTP token valid' });
// 		} else {
// 		  return res.status(400).send({ success: false, message: 'Invalid TOTP token' });
// 		}
// 	}catch(e: any)
// 	{
// 		console.error('Logout error:', e.message);
// 		return res.status(500).send({ error: 'Internal server error' });
// 	}
// };
