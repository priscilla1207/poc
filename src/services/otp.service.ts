import crypto from 'crypto';
import redis from '../config/redis';

export const otpService = {
    generateOTP(length = 6): string {
        const digits = '0123456789';
        let otp = '';
        for (let i = 0; i < length; i++) {
            otp += digits[crypto.randomInt(0, 10)];
        }
        return otp;
    },

    async storeOTP(key: string, otp: string, ttlSeconds: number = 300): Promise<void> {
        await redis.set(`otp:${key}`, otp, 'EX', ttlSeconds);
    },

    async verifyOTP(key: string, otp: string): Promise<boolean> {
        const storedOtp = await redis.get(`otp:${key}`);

        if (!storedOtp || storedOtp !== otp) {
            return false;
        }

        // Delete OTP after successful verification
        await redis.del(`otp:${key}`);
        return true;
    }
};
