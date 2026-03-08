import { tokenService } from '../../src/services/token.service';
import jwt from 'jsonwebtoken';

describe('Token Service', () => {
    const mockUserId = '1234-5678-uuid';
    const mockRole = 'STUDENT';

    it('should generate an access token safely', () => {
        const accessToken = tokenService.generateAccessToken(mockUserId, mockRole);
        expect(accessToken).toBeDefined();

        const decoded = jwt.decode(accessToken) as any;
        expect(decoded.sub).toBe(mockUserId);
        expect(decoded.role).toBe(mockRole);
    });

    it('should generate a refresh token', () => {
        const refreshToken = tokenService.generateRefreshToken(mockUserId);
        expect(refreshToken).toBeDefined();
        expect(typeof refreshToken).toBe('string');
    });

    it('should hash tokens deterministically', () => {
        const token = 'my-refresh-token';
        const hashedToken1 = tokenService.hashToken(token);
        const hashedToken2 = tokenService.hashToken(token);

        expect(hashedToken1).toBe(hashedToken2);
        expect(hashedToken1.length).toBeGreaterThan(10);
    });
});
