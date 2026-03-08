import { Request, Response, NextFunction } from 'express';
import { sendResponse } from '../utils/response';
import { authService } from '../services/auth.service';
import { tokenService } from '../services/token.service';
import { otpService } from '../services/otp.service';
import { emailService } from '../services/email.service';
import { AppError } from '../utils/errors';
import prisma from '../config/db';
import bcrypt from 'bcrypt';

export const authController = {
    async register(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await authService.registerUser(req.body);
            sendResponse(res, 201, true, 'User registered successfully', result);
        } catch (error) {
            next(error);
        }
    },

    async verifyEmail(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, otp } = req.body;

            const isValid = await otpService.verifyOTP(`email:${userId}`, otp);
            if (!isValid) {
                throw new AppError('Invalid or expired OTP', 400);
            }

            const user = await prisma.user.update({
                where: { id: userId },
                data: { emailVerified: true, status: 'ACTIVE' as any }
            });

            const accessToken = tokenService.generateAccessToken(user.id, user.role);
            const refreshToken = tokenService.generateRefreshToken(user.id);

            await prisma.refreshToken.create({
                data: {
                    userId: user.id,
                    token: tokenService.hashToken(refreshToken),
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
                    ipAddress: req.ip
                }
            });

            sendResponse(res, 200, true, 'Email verified successfully', { accessToken, refreshToken });
        } catch (error) {
            next(error);
        }
    },

    async login(req: Request, res: Response, next: NextFunction) {
        try {
            const { email, password } = req.body;
            const result = await authService.loginUser(email, password, req.ip || '0.0.0.0');

            sendResponse(res, 200, true, 'Login successful', result);
        } catch (error) {
            next(error);
        }
    },

    async refreshToken(req: Request, res: Response, next: NextFunction) {
        try {
            const { refreshToken } = req.body;

            const decoded = tokenService.verifyRefreshToken(refreshToken);
            const hashedToken = tokenService.hashToken(refreshToken);

            const savedToken = await prisma.refreshToken.findUnique({
                where: { token: hashedToken }
            });

            if (!savedToken || savedToken.revoked) {
                throw new AppError('Invalid or revoked refresh token', 401);
            }

            // Revoke old token
            await prisma.refreshToken.update({
                where: { id: savedToken.id },
                data: { revoked: true }
            });

            const user = await prisma.user.findUnique({ where: { id: decoded.sub as string } });
            if (!user) throw new AppError('User not found', 404);

            const newAccessToken = tokenService.generateAccessToken(user.id, user.role);
            const newRefreshToken = tokenService.generateRefreshToken(user.id);

            await prisma.refreshToken.create({
                data: {
                    userId: user.id,
                    token: tokenService.hashToken(newRefreshToken),
                    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
                    ipAddress: req.ip
                }
            });

            sendResponse(res, 200, true, 'Token refreshed successfully', {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken
            });
        } catch (error) {
            next(error);
        }
    },

    async logout(req: Request, res: Response, next: NextFunction) {
        try {
            // Typically the client passes refresh token in body to revoke
            const { refreshToken } = req.body;

            if (refreshToken) {
                const hashedToken = tokenService.hashToken(refreshToken);
                await prisma.refreshToken.updateMany({
                    where: { token: hashedToken },
                    data: { revoked: true }
                });
            }

            sendResponse(res, 200, true, 'Logged out successfully');
        } catch (error) {
            next(error);
        }
    },

    async forgotPassword(req: Request, res: Response, next: NextFunction) {
        try {
            const { email } = req.body;
            const user = await prisma.user.findUnique({ where: { email } });

            // Prevent enumeration: always return 200
            if (!user) return sendResponse(res, 200, true, 'If the email exists, a reset link/OTP has been sent.');

            const otp = otpService.generateOTP();
            await otpService.storeOTP(`reset:${user.id}`, otp, 300);

            emailService.sendOTPEmail(email, otp, 'PASSWORD_RESET').catch(console.error);

            sendResponse(res, 200, true, 'If the email exists, a reset link/OTP has been sent.');
        } catch (error) {
            next(error);
        }
    },

    async resetPassword(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, otp, newPassword } = req.body;

            const isValid = await otpService.verifyOTP(`reset:${userId}`, otp);
            if (!isValid) throw new AppError('Invalid or expired OTP', 400);

            const salt = await bcrypt.genSalt(12);
            const passwordHash = await bcrypt.hash(newPassword, salt);

            await prisma.user.update({
                where: { id: userId },
                data: { passwordHash }
            });

            // Revoke all refresh tokens
            await prisma.refreshToken.updateMany({
                where: { userId },
                data: { revoked: true }
            });

            sendResponse(res, 200, true, 'Password reset successfully');
        } catch (error) {
            next(error);
        }
    },

    async sendOtp(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, type } = req.body;
            const user = await prisma.user.findUnique({ where: { id: userId } });

            if (!user) throw new AppError('User not found', 404);

            const otp = otpService.generateOTP();
            const prefix = type === 'MOBILE_VERIFY' ? 'mobile' : 'email';

            await otpService.storeOTP(`${prefix}:${userId}`, otp, 300);

            if (type === 'EMAIL_VERIFY') {
                emailService.sendOTPEmail(user.email!, otp, 'EMAIL_VERIFY').catch(console.error);
            } else {
                // Mock SMS
                console.log(`Sending SMS to ${user.mobile} with OTP ${otp}`);
            }

            sendResponse(res, 200, true, 'OTP sent successfully');
        } catch (error) {
            next(error);
        }
    },

    // OAuth Callbacks handled here usually redirect via a service, but for POC we just send tokens
    async oauthCallback(req: Request, res: Response) {
        const user = req.user as any;

        // In a real app we would redirect to FRONTEND_URL with tokens, e.g. /auth-success?accessToken=...
        res.redirect(`${process.env.FRONTEND_URL}/auth-success?accessToken=${user.accessToken}&refreshToken=${user.refreshToken}`);
    }
};
