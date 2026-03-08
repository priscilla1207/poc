import { Request, Response, NextFunction } from 'express';
import { sendResponse } from '../utils/response';
import prisma from '../config/db';
import { AppError } from '../utils/errors';
import bcrypt from 'bcrypt';

export const userController = {
    async getMe(req: Request, res: Response, next: NextFunction) {
        try {
            const user = req.user;
            sendResponse(res, 200, true, 'User fetched successfully', user);
        } catch (error) {
            next(error);
        }
    },

    async updateMe(req: Request, res: Response, next: NextFunction) {
        try {
            const { firstName, lastName, profilePicture, mobile } = req.body;
            const currentUserId = req.user?.id;

            const dataToUpdate: any = { firstName, lastName, profilePicture };

            if (mobile && mobile !== req.user?.mobile) {
                dataToUpdate.mobile = mobile;
                dataToUpdate.mobileVerified = false;
                // Optionally trigger OTP logic here
            }

            const updatedUser = await prisma.user.update({
                where: { id: currentUserId },
                data: dataToUpdate,
            });

            sendResponse(res, 200, true, 'User updated successfully', updatedUser);
        } catch (error) {
            next(error);
        }
    },

    async changePassword(req: Request, res: Response, next: NextFunction) {
        try {
            const { currentPassword, newPassword } = req.body;
            const currentUserId = req.user?.id;

            const user = await prisma.user.findUnique({ where: { id: currentUserId } });

            if (!user?.passwordHash) {
                throw new AppError('User has no password set (OAuth)', 400);
            }

            const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!isMatch) throw new AppError('Incorrect current password', 400);

            const salt = await bcrypt.genSalt(12);
            const passwordHash = await bcrypt.hash(newPassword, salt);

            await prisma.user.update({
                where: { id: currentUserId },
                data: { passwordHash }
            });

            await prisma.refreshToken.updateMany({
                where: { userId: currentUserId },
                data: { revoked: true }
            });

            sendResponse(res, 200, true, 'Password changed successfully');
        } catch (error) {
            next(error);
        }
    },

    async getSessions(req: Request, res: Response, next: NextFunction) {
        try {
            const currentUserId = req.user?.id;
            const sessions = await prisma.refreshToken.findMany({
                where: { userId: currentUserId, revoked: false }
            });

            // Filter sensitive details out
            const safeSessions = sessions.map(s => ({
                id: s.id,
                ipAddress: s.ipAddress,
                userAgent: s.userAgent,
                createdAt: s.createdAt,
                expiresAt: s.expiresAt,
            }));

            sendResponse(res, 200, true, 'Sessions fetched successfully', safeSessions);
        } catch (error) {
            next(error);
        }
    },

    async revokeSession(req: Request, res: Response, next: NextFunction) {
        try {
            const currentUserId = req.user?.id;
            const { tokenId } = req.params;

            const session = await prisma.refreshToken.findFirst({
                where: { id: tokenId, userId: currentUserId }
            });

            if (!session) throw new AppError('Session not found', 404);

            await prisma.refreshToken.update({
                where: { id: tokenId },
                data: { revoked: true }
            });

            sendResponse(res, 200, true, 'Session revoked successfully');
        } catch (error) {
            next(error);
        }
    }
};
