import bcrypt from 'bcrypt';
import prisma from '../config/db';
import { tokenService } from './token.service';
import { otpService } from './otp.service';
import { emailService } from './email.service';
import { AppError } from '../utils/errors';

export const authService = {
    async registerUser(data: any): Promise<{ message: string; userId: string }> {
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ email: data.email }, { mobile: data.mobile && { equals: data.mobile } }]
            }
        });

        if (existingUser) {
            throw new AppError('User with this email or mobile already exists', 409);
        }

        const salt = await bcrypt.genSalt(12);
        const passwordHash = await bcrypt.hash(data.password, salt);

        const user = await prisma.user.create({
            data: {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                mobile: data.mobile,
                passwordHash,
                status: 'PENDING' as any,
                provider: 'LOCAL' as any,
            }
        });

        const otp = otpService.generateOTP();
        await otpService.storeOTP(`email:${user.id}`, otp, 300);

        // Fire and forget email logic
        emailService.sendOTPEmail(user.email!, otp, 'EMAIL_VERIFY').catch(console.error);

        return {
            message: 'Registration successful. Please verify your email.',
            userId: user.id
        };
    },

    async loginUser(email: string, password: string, ipAddress: string): Promise<any> {
        const user = await prisma.user.findUnique({ where: { email } });

        if (!user || user.provider !== 'LOCAL') {
            await prisma.loginAttempt.create({ data: { email, ipAddress, success: false } });
            throw new AppError('Invalid email or password', 401); // Avoid enumeration
        }

        // if (user.status !== 'ACTIVE') {
        //     await prisma.loginAttempt.create({ data: { email, ipAddress, success: false } });
        //     throw new AppError('Account is not active', 403);
        // }

        const isMatch = await bcrypt.compare(password, user.passwordHash || '');
        if (!isMatch) {
            await prisma.loginAttempt.create({ data: { email, ipAddress, success: false } });
            throw new AppError('Invalid email or password', 401); // Avoid enumeration
        }

        await prisma.loginAttempt.create({ data: { email, ipAddress, success: true } });

        const accessToken = tokenService.generateAccessToken(user.id, user.role);
        const refreshToken = tokenService.generateRefreshToken(user.id);

        await prisma.refreshToken.create({
            data: {
                userId: user.id,
                token: tokenService.hashToken(refreshToken),
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
                ipAddress
            }
        });

        return { accessToken, refreshToken, user };
    },

    async handleSocialLogin(profile: any, provider: any) {
        let email = profile.emails && profile.emails[0]?.value;

        if (!email) {
            throw new AppError('Email is required from OAuth provider', 400);
        }

        let user = await prisma.user.findFirst({
            where: {
                OR: [
                    { providerId: profile.id, provider },
                    { email }
                ]
            }
        });

        if (user && user.provider !== provider) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: { provider, providerId: profile.id, emailVerified: true }
            });
        }

        if (!user) {
            user = await prisma.user.create({
                data: {
                    firstName: profile.name?.givenName || profile.displayName || 'User',
                    lastName: profile.name?.familyName || '',
                    email,
                    providerId: profile.id,
                    provider,
                    emailVerified: true,
                    status: 'ACTIVE' as any,
                }
            });
        }

        const accessToken = tokenService.generateAccessToken(user.id, user.role);
        const refreshToken = tokenService.generateRefreshToken(user.id);

        await prisma.refreshToken.create({
            data: {
                userId: user.id,
                token: tokenService.hashToken(refreshToken),
                expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            }
        });

        return { accessToken, refreshToken, user };
    }
};
