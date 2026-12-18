import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import {
  sendVerificationEmail,
  sendVerificationOTP,
} from "@/lib/email-helper";
import {
  username,
  admin,
  emailOTP,
} from "better-auth/plugins";

import prisma from "@/lib/prisma";

import {
  ac,
  basicUser,
  adminRole,
  superAdmin,
} from "@/app/api/auth/permissions";


export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendVerificationEmail(user.email, url);
    },
  },

  plugins: [
    emailOTP({
      expiresIn: 300,
      otpLength: 6,
      overrideDefaultEmailVerification: true,
      sendVerificationOnSignUp: true,
      sendVerificationOTP: async ({ email, otp }) => {
        console.log(`Sent verification OTP to ${email}: ${otp}`);
        await sendVerificationOTP(email, otp);
        console.log(`Sent verification OTP to ${email}: ${otp}`);
      },
    }),

    username({
      immutableUsername: false,
    }),

    admin({
      ac,
      roles: {
        BASIC_USER: basicUser,
        ADMIN: adminRole,
        SUPER_ADMIN: superAdmin,
      },
      defaultRole: "BASIC_USER",
    }),

  ],
});