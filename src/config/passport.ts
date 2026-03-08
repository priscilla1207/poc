import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as MicrosoftStrategy } from 'passport-microsoft';
import { env } from './env';
import prisma from './db';

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: env.GOOGLE_CLIENT_ID,
                clientSecret: env.GOOGLE_CLIENT_SECRET,
                callbackURL: env.GOOGLE_CALLBACK_URL,
            },
            async (accessToken: string, refreshToken: string, profile: any, done: Function) => {
                try {
                    // Pass profile to handle in the auth.controller.ts / auth.service.ts
                    done(null, { ...profile, provider: 'GOOGLE' } as any);
                } catch (error) {
                    done(error, false);
                }
            }
        )
    );
}

if (env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET) {
    passport.use(
        new MicrosoftStrategy(
            {
                clientID: env.MICROSOFT_CLIENT_ID,
                clientSecret: env.MICROSOFT_CLIENT_SECRET,
                callbackURL: env.MICROSOFT_CALLBACK_URL,
                scope: ['user.read'],
            },
            async (accessToken: string, refreshToken: string, profile: any, done: Function) => {
                try {
                    done(null, { ...profile, provider: 'MICROSOFT' } as any);
                } catch (error) {
                    done(error, false);
                }
            }
        )
    );
}

export default passport;
