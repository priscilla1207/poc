# Learning App Authentication API (POC)

A complete Node.js/Express backend POC for an Authentication & User Management system. This backend ensures clean architecture, scalability, and robust security, ideal for production environments.

## Features

- **Runtime**: Node.js (v18+) with Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis for OTPs and performance
- **Authentication**: JWT with access (RS256) and refresh token rotation, stored securely as hashes.
- **Social Login**: Google and Microsoft OAuth2 via Passport.js
- **Mailing**: Nodemailer setup for Welcome and OTP emails
- **Validation & Security**: Built-in Zod validation, Helmet security headers, rate limiting
- **API Documentation**: Swagger (OpenAPI 3.0) included
- **Testing**: Ready for Jest and Supertest

## Getting Started

1. **Clone & Install**
   ```bash
   npm install
   ```

2. **Environment Variables**
   Rename `.env.example` to `.env` and fill in the required variables, particularly `DATABASE_URL` and `REDIS_URL`.

3. **Database Migration**
   ```bash
   npx prisma generate
   npx prisma db push
   # or npx prisma migrate dev
   ```

4. **Start Application**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`. Swagger documentation is available at `http://localhost:3000/api-docs`.

## Cost Analysis

| Feature | Firebase Auth | AWS Cognito | Auth0 | Custom (this build) |
| --- | --- | --- | --- | --- |
| **Free tier** | 50k MAU | 50k MAU | 7k MAU | Open source (Hosting costs only) |
| **Cost at 10k MAU** | $0 | $0 | ~$115+ / mo | Infra cost (~$20/mo) |
| **Cost at 100k MAU** | ~$275/mo | ~$275/mo | ~$800+ / mo | Infra cost (~$50-$100/mo) |
| **Social login support**| Yes, built-in | Yes, but complex setup | Yes, extensive | Yes, Passport.js (Google/MS) |
| **OTP/SMS cost** | $0.01 - $0.06 / SMS | Separate SNS pricing | High add-on price | Direct Twilio cost (~$0.01/SMS) |
| **JWT control** | Limited | Limited | High | Complete (RS256, specific claims) |
| **Data ownership** | Google owns data | AWS owns data | Auth0 owns data | 100% Owned |
| **GDPR control** | Moderate | High | High | Complete control |
| **Vendor lock-in** | High | High | High | None |
| **Setup complexity** | Low | High | Medium | Medium-High (Custom) |

## Development Workflows

- **Controllers** are kept thin to route requests and send responses.
- **Services** contain all complex business logic, allowing reusability and isolation for unit tests.
- **Middlewares** handle universal concerns like authentication, error trapping, rate limiting, and Zod verification prior to route access.
