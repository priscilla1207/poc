import { Router } from 'express';
import { z } from 'zod';
import { authController } from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';
import { loginLimiter, forgotPasswordLimiter, otpLimiter } from '../middleware/rateLimit.middleware';
import passport from 'passport';
import { verifyAccessToken } from '../middleware/auth.middleware';

const router = Router();

const registerSchema = z.object({
    body: z.object({
        firstName: z.string().min(2),
        lastName: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        mobile: z.string().optional(),
    }),
});

const loginSchema = z.object({
    body: z.object({
        email: z.string().email(),
        password: z.string(),
    }),
});

const verifyEmailSchema = z.object({
    body: z.object({
        userId: z.string().uuid(),
        otp: z.string().length(6),
    }),
});

const refreshTokenSchema = z.object({
    body: z.object({
        refreshToken: z.string(),
    }),
});

const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.string().email(),
    }),
});

const resetPasswordSchema = z.object({
    body: z.object({
        userId: z.string().uuid(),
        otp: z.string().length(6),
        newPassword: z.string().min(6),
    }),
});

const sendOtpSchema = z.object({
    body: z.object({
        userId: z.string().uuid(),
        type: z.enum(['EMAIL_VERIFY', 'MOBILE_VERIFY', 'PASSWORD_RESET']),
    }),
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.post('/login', loginLimiter, validate(loginSchema), authController.login);
router.post('/refresh-token', validate(refreshTokenSchema), authController.refreshToken);
router.post('/logout', verifyAccessToken, authController.logout);
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/send-otp', otpLimiter, validate(sendOtpSchema), authController.sendOtp);

// OAuth
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/google/callback', passport.authenticate('google', { session: false }), authController.oauthCallback);

router.get('/microsoft', passport.authenticate('microsoft', { scope: ['user.read'] }));
router.get('/microsoft/callback', passport.authenticate('microsoft', { session: false }), authController.oauthCallback);

export default router;
