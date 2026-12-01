import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { prisma } from "@/lib/prisma";

const secret = process.env.SESSION_SECRET;

if (!secret) {
  throw new Error("SESSION_SECRET must be set before using staff authentication.");
}

export const staffAuth = betterAuth({
  appName: "PS Aura",
  basePath: "/api/staff/auth",
  baseURL: process.env.BETTER_AUTH_URL,
  secret,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
  },
  advanced: {
    cookiePrefix: "ps-aura-staff",
    database: {
      generateId: "uuid",
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 10,
    max: 100,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
    },
  },
  plugins: [
    twoFactor({
      issuer: "PS Aura",
    }),
    nextCookies(),
  ],
});
