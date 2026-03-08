import nodemailer from 'nodemailer';
import { env } from '../config/env';
import logger from '../utils/logger';

const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
    },
});

export const emailService = {
    async sendEmail(to: string, subject: string, html: string) {
        try {
            await transporter.sendMail({
                from: `"Learning App" <${env.SMTP_USER}>`,
                to,
                subject,
                html,
            });
            logger.info(`Email sent to ${to}`);
        } catch (error) {
            logger.error(`Error sending email to ${to}:`, error);
            // We do not throw error here to not fail the main request, though we could depending on business logic
        }
    },

    async sendOTPEmail(to: string, otp: string, type: string) {
        const subject = type === 'PASSWORD_RESET' ? 'Reset Your Password' : 'Verify Your Email';
        const html = `
      <h1>Action Required</h1>
      <p>Your one-time password is: <strong>${otp}</strong></p>
      <p>This code is valid for 5 minutes.</p>
    `;
        await this.sendEmail(to, subject, html);
    },

    async sendWelcomeEmail(to: string, name: string) {
        const subject = 'Welcome to Learning App!';
        const html = `
      <h1>Welcome, ${name}!</h1>
      <p>We're excited to have you on board.</p>
    `;
        await this.sendEmail(to, subject, html);
    }
};
