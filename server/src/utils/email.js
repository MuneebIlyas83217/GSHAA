import nodemailer from 'nodemailer';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }
  return transporter;
}

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Sends a transactional email (PL-INT-01).
 * Falls back to structured console logging in development when SMTP is not configured.
 */
export async function sendEmail({ to, subject, html, text }) {
  const from = process.env.SMTP_FROM || 'GSHA Directory <noreply@gsha.pk>';
  const mail = getTransporter();
  if (!mail) {
    console.log(`\n[EMAIL-DEV] To: ${to} | Subject: ${subject}\n${text || html}\n`);
    return { delivered: true, devMode: true };
  }
  const info = await mail.sendMail({ from, to, subject, html, text });
  return { delivered: true, devMode: false, messageId: info.messageId };
}
