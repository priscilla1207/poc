import { Router } from 'express';
import { z } from 'zod';
import { userController } from '../controllers/user.controller';
import { validate } from '../middleware/validate.middleware';
import { verifyAccessToken } from '../middleware/auth.middleware';

const router = Router();

const updateMeSchema = z.object({
    body: z.object({
        firstName: z.string().min(2).optional(),
        lastName: z.string().min(2).optional(),
        profilePicture: z.string().url().optional(),
        mobile: z.string().optional(),
    }),
});

const changePasswordSchema = z.object({
    body: z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(6),
    }),
});

router.use(verifyAccessToken);

router.get('/me', userController.getMe);
router.patch('/me', validate(updateMeSchema), userController.updateMe);
router.patch('/me/change-password', validate(changePasswordSchema), userController.changePassword);
router.get('/me/sessions', userController.getSessions);
router.delete('/me/sessions/:tokenId', userController.revokeSession);

export default router;
