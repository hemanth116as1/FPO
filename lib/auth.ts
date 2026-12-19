import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import {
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
  },

  emailVerification: {
    sendOnSignUp: false,
    autoSignInAfterVerification: false,
  },

  plugins: [
    emailOTP({
      expiresIn: 300,
      otpLength: 6,
      overrideDefaultEmailVerification: true,
      sendVerificationOTP: async ({ email, otp, type }) => {
        await sendVerificationOTP(email, otp, type);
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