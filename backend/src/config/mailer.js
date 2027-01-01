import nodemailer from 'nodemailer'

// With SMTP_HOST set, mail goes out through that SMTP server (Gmail, Mailtrap, Brevo, ...).
// Without it, nodemailer only builds the message and the verification link is printed to the console.
export const usesSmtp = Boolean(process.env.SMTP_HOST)

export const transporter = usesSmtp
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true })

export const MAIL_FROM = process.env.MAIL_FROM ?? 'Edu Course <no-reply@educourse.local>'
