import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

// Generate keys if they are not valid PEM keys (for POC purposes)
let privateKey = env.JWT_ACCESS_SECRET;
let publicKey = env.JWT_ACCESS_SECRET;

// Helper to check if string is PEM
const isPem = (key: string) => key.includes('-----BEGIN');

if (!isPem(privateKey)) {
    const { privateKey: pvtKey, publicKey: pubKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });
    privateKey = pvtKey;
    publicKey = pubKey;
    console.warn('⚠️ Generated temporary RS256 keys in memory. Set JWT_ACCESS_SECRET to a valid PEM private key for production.');
}

let refreshPrivateKey = env.JWT_REFRESH_SECRET;
let refreshPublicKey = env.JWT_REFRESH_SECRET;

if (!isPem(refreshPrivateKey)) {
    refreshPrivateKey = privateKey;
    refreshPublicKey = publicKey;
}

export const tokenService = {
    generateAccessToken(userId: string, role: string) {
        return jwt.sign({ sub: userId, role }, privateKey, {
            algorithm: 'RS256',
            expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
        });
    },

    generateRefreshToken(userId: string) {
        const rawToken = crypto.randomBytes(40).toString('hex');
        // Alternatively, use JWT:
        const token = jwt.sign({ sub: userId }, refreshPrivateKey, {
            algorithm: 'RS256',
            expiresIn: env.JWT_REFRESH_EXPIRY as jwt.SignOptions['expiresIn'],
        });
        return token;
    },

    verifyAccessToken(token: string) {
        try {
            const decoded = jwt.verify(token, publicKey, { algorithms: ['RS256'] });
            return decoded as jwt.JwtPayload;
        } catch (error) {
            throw new AppError('Invalid or expired token', 401);
        }
    },

    verifyRefreshToken(token: string) {
        try {
            const decoded = jwt.verify(token, refreshPublicKey, { algorithms: ['RS256'] });
            return decoded as jwt.JwtPayload;
        } catch (error) {
            throw new AppError('Invalid or expired refresh token', 401);
        }
    },

    hashToken(token: string) {
        return crypto.createHash('sha256').update(token).digest('hex');
    }
};
