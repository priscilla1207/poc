import { PrismaClient } from '@prisma/client';
import logger from '../utils/logger';

const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
});

export const connectDB = async () => {
    try {
        await prisma.$connect();
        logger.info('PostgreSQL connected via Prisma');
    } catch (error) {
        logger.error('Failed to connect to PostgreSQL', error);
        process.exit(1);
    }
};

export default prisma;
