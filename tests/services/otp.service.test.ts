import { otpService } from '../../src/services/otp.service';
import redis from '../../src/config/redis';

jest.mock('../../src/config/redis', () => ({
    set: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
}));

describe('OTP Service', () => {
    it('should generate a 6-digit OTP', () => {
        const otp = otpService.generateOTP();
        expect(otp).toBeDefined();
        expect(otp.length).toBe(6);
        expect(/^\d+$/.test(otp)).toBeTruthy();
    });

    it('should store OTP in redis safely', async () => {
        const key = 'testkey';
        const otp = '123456';

        await otpService.storeOTP(key, otp, 300);

        expect(redis.set).toHaveBeenCalledWith(`otp:${key}`, otp, 'EX', 300);
    });

    it('should verify OTP and delete from redis on success', async () => {
        const key = 'testkey';
        const otp = '123456';

        (redis.get as jest.Mock).mockResolvedValueOnce(otp);

        const isValid = await otpService.verifyOTP(key, otp);

        expect(isValid).toBeTruthy();
        expect(redis.del).toHaveBeenCalledWith(`otp:${key}`);
    });

    it('should return false when OTP does not match', async () => {
        const key = 'testkey';
        const otp = '123456';

        (redis.get as jest.Mock).mockResolvedValueOnce('654321');

        const isValid = await otpService.verifyOTP(key, otp);

        expect(isValid).toBeFalsy();
        expect(redis.del).not.toHaveBeenCalled();
    });
});
