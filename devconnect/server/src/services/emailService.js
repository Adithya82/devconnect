import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendVerificationEmail = async (email, name, token) => {
  const transporter = createTransporter();
  const url = `${process.env.CLIENT_URL}/verify-email?token=${token}`;

  const mailOptions = {
    from: `"DevConnect" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: 'DevConnect - Verify Your Email Address',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1F2A45; border-radius: 8px; background-color: #0B0F19; color: #F3F4F6;">
        <h2 style="color: #38BDF8; border-bottom: 1px solid #1F2A45; padding-bottom: 10px;">Welcome to DevConnect!</h2>
        <p>Hi ${name},</p>
        <p>Thank you for signing up to DevConnect, the ultimate collaboration platform for developers. Please click the button below to verify your email address and activate your account:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${url}" style="background-color: #0EA5E9; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Verify Email</a>
        </div>
        <p>If the button doesn't work, copy and paste this link in your browser:</p>
        <p style="word-break: break-all; color: #6366F1;"><a href="${url}" style="color: #6366F1;">${url}</a></p>
        <hr style="border: 0; border-top: 1px solid #1F2A45; margin: 20px 0;">
        <p style="font-size: 12px; color: #9CA3AF;">This link will expire in 24 hours. If you did not register for this account, you can ignore this email.</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

export const sendResetPasswordEmail = async (email, name, token) => {
  const transporter = createTransporter();
  const url = `${process.env.CLIENT_URL}/reset-password?token=${token}`;

  const mailOptions = {
    from: `"DevConnect" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: 'DevConnect - Reset Password Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #1F2A45; border-radius: 8px; background-color: #0B0F19; color: #F3F4F6;">
        <h2 style="color: #F43F5E; border-bottom: 1px solid #1F2A45; padding-bottom: 10px;">Reset Your Password</h2>
        <p>Hi ${name},</p>
        <p>You are receiving this email because you (or someone else) requested a password reset for your account. Please click the button below to reset your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${url}" style="background-color: #E11D48; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
        </div>
        <p>If the button doesn't work, copy and paste this link in your browser:</p>
        <p style="word-break: break-all; color: #6366F1;"><a href="${url}" style="color: #6366F1;">${url}</a></p>
        <hr style="border: 0; border-top: 1px solid #1F2A45; margin: 20px 0;">
        <p style="font-size: 12px; color: #9CA3AF;">This link is valid for 1 hour. If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};
