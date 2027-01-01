import { MAIL_FROM, transporter, usesSmtp } from '../config/mailer.js'
import { APP_URL } from '../config/auth.js'

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

/* sendmail: sends the verification token to the new user */
export async function sendVerificationEmail({ email, fullName, token }) {
  const link = `${APP_URL}/verify-email?token=${encodeURIComponent(token)}`
  const name = escapeHtml(fullName)

  const info = await transporter.sendMail({
    from: MAIL_FROM,
    to: email,
    subject: 'Verifikasi email akun Edu Course kamu',
    text: `Halo ${fullName},\n\nTerima kasih sudah mendaftar di Edu Course. Buka link berikut untuk memverifikasi email kamu:\n${link}\n\nToken verifikasi: ${token}\n\nAbaikan email ini jika kamu tidak merasa mendaftar.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#222">
        <h2 style="color:#3ecf4c">Edu Course</h2>
        <p>Halo <strong>${name}</strong>,</p>
        <p>Terima kasih sudah mendaftar. Klik tombol di bawah untuk memverifikasi email kamu.</p>
        <p><a href="${link}" style="display:inline-block;background:#3ecf4c;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Verifikasi Email</a></p>
        <p style="font-size:13px;color:#555">Atau buka link ini: <br><a href="${link}">${link}</a></p>
        <p style="font-size:13px;color:#555">Token verifikasi: <code>${token}</code></p>
        <p style="font-size:12px;color:#888">Abaikan email ini jika kamu tidak merasa mendaftar.</p>
      </div>`,
  })

  if (!usesSmtp) console.log(`[mail] SMTP not configured. Verification link for ${email}: ${link}`)
  return info
}
