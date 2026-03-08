import app from './app';
import { connectDB } from './config/db';
import logger from './utils/logger';
import { env } from './config/env';

const startServer = async () => {
    await connectDB();

    const server = app.listen(env.PORT, () => {
        logger.info(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
        logger.info(`Swagger Docs available at http://localhost:${env.PORT}/api-docs`);
    });

    // Handle unhandled rejections
    process.on('unhandledRejection', (err: any) => {
        logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
        logger.error(err.name, err.message);
        server.close(() => {
            process.exit(1);
        });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (err: any) => {
        logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
        logger.error(err.name, err.message);
        process.exit(1);
    });
};

startServer();
