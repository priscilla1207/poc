import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import prisma from '../config/db';
import { tokenService } from '../services/token.service';

export const verifyAccessToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return next(new AppError('You are not logged in! Please log in to get access.', 401));
        }

        const decoded = tokenService.verifyAccessToken(token);

        const currentUser = await prisma.user.findUnique({
            where: { id: decoded.sub as string },
        });

        if (!currentUser) {
            return next(new AppError('The user belonging to this token does no longer exist.', 401));
        }

        // Attach user to request
        req.user = currentUser;
        next();
    } catch (error) {
        next(error);
    }
};

export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes((req.user as any).role)) {
            return next(new AppError('You do not have permission to perform this action', 403));
        }
        next();
    };
};
