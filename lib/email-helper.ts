import nodemailer from "nodemailer";

const gmailUser = process.env.GMAIL_USER?.trim();
const gmailPassword = process.env.GMAIL_PASSWORD?.replace(/\s/g, "");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: gmailUser,
    pass: gmailPassword,
  },
});

function validateMailConfig() {
  if (!gmailUser || !gmailPassword) {
    throw new Error("GMAIL_USER and GMAIL_PASSWORD must be configured to send email.");
  }
}
//commented because I don't eant this .Stick with OTP.
// export async function sendVerificationEmail(
//   email: string,
//   url: string
// ) {
//   validateMailConfig();
//   await transporter.sendMail({
//     from: gmailUser,
//     to: email,
//     subject: "Verify your email",
//     html: `<a href="${url}">Verify Email</a>`,
//   });
// }

export async function sendVerificationOTP(
  email: string,
  otp: string,
  type: "email-verification" | "sign-in" | "forget-password" | "change-email",
) {
  validateMailConfig();
  const subject = type === "forget-password"
    ? "Your FPO password reset code"
    : "Your FPO verification code";
  const purpose = type === "forget-password" ? "reset your password" : "verify your email";
  await transporter.sendMail({
    from: gmailUser,
    to: email,
    subject,
    text: `Your code to ${purpose} is ${otp}. It expires in 5 minutes.`,
    html: `<p>Your code to ${purpose} is <strong>${otp}</strong>.</p><p>It expires in 5 minutes.</p>`,
  });
}
