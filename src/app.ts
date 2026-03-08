import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yamljs';
import path from 'path';

import { env } from './config/env';
import passport from './config/passport';
import { globalErrorHandler, notFoundHandler } from './utils/errors';
import logger from './utils/logger';

import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import prisma from './config/db';
import redis from './config/redis';

const app: Express = express();

// Security Middlewares
app.use(helmet());
app.use(cors({
    origin: env.FRONTEND_URL,
    credentials: true,
}));

// Parsers
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// Logging
if (env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
}

// Passport Auth
app.use(passport.initialize());

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);

// Health Check
app.get('/health', async (req: Request, res: Response) => {
    try {
        // Check DB
        await prisma.$queryRaw`SELECT 1`;
        // Check Redis
        await redis.ping();

        res.status(200).json({
            status: 'success',
            message: 'Server is healthy, DB and Redis are connected.',
        });
    } catch (error) {
        logger.error('Health check failed', error);
        res.status(503).json({
            status: 'error',
            message: 'Service Unavailable',
        });
    }
});

// Swagger Docs (optional logic)
try {
    const swaggerDocument = YAML.load(path.join(__dirname, '../swagger.yaml'));
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
} catch (error) {
    logger.warn('Swagger documentation not found or failed to load.');
}

// Global Handlers
app.all('*', notFoundHandler);
app.use(globalErrorHandler);

export default app;
