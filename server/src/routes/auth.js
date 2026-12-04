import express from 'express';
import crypto from 'crypto';
import slugify from 'slugify';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import User from '../models/User.js';
import Company from '../models/Company.js';
import { authenticate, signToken } from '../middleware/auth.js';
import { sendEmail, isSmtpConfigured } from '../utils/email.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

async function sendOtpEmail(user, otp, accountLabel = 'GSHA Directory') {
  const subject = `Your ${accountLabel} Email Verification OTP: ${otp}`;
  const text = `Hello ${user.name},\n\nYour 6-digit verification code for ${accountLabel} is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you did not create this account, please ignore this email.`;
  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #fdfaf5; border: 1px solid #eadec9; border-radius: 16px;">
      <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #4b2273; margin-bottom: 8px;">GSHA Directory</div>
      <h2 style="margin: 0 0 12px; color: #170a24; font-size: 20px;">Verify your email address</h2>
      <p style="color: #49386b; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
        Hello ${user.name}, enter this 6-digit verification code to confirm your ${accountLabel} account:
      </p>
      <div style="background: #231036; color: #fdfaf5; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; border-radius: 12px; margin-bottom: 20px;">
        ${otp}
      </div>
      <p style="color: #5f4b8b; font-size: 12px; margin: 0;">This code expires in 10 minutes.</p>
    </div>
  `;
  return sendEmail({ to: user.email, subject, text, html });
}

// PL-ACC-01: Register a software house + company user
router.post('/register-company', async (req, res) => {
  try {
    const { name, email, password, companyName, city, website, phone, tagline, consentGiven } = req.body;
    if (!email || !companyName) {
      return res.status(400).json({ error: 'Company name and business email are required.' });
    }
    if (!consentGiven) {
      return res.status(400).json({ error: 'You must consent to the GSHA Terms and Privacy Policy.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const baseSlug = slugify(companyName, { lower: true, strict: true }) || 'company';
    let slug = baseSlug;
    let counter = 1;
    while (await Company.findOne({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const verificationToken = crypto.randomBytes(20).toString('hex');
    const otp = generateOtp();
    const passwordHash = await User.hashPassword(password || crypto.randomBytes(24).toString('hex'));

    const company = await Company.create({
      name: companyName,
      slug,
      city: city || 'Gujranwala',
      website: website || '',
      email: email.toLowerCase(),
      phone: phone || '',
      tagline: tagline || '',
      listingStatus: 'pending_review', // PL-ACC-03
      verificationLevel: 'unverified',
      membershipStatus: 'non_member',
      consentGiven: true,
      consentAt: new Date()
    });

    const user = await User.create({
      name: name || companyName,
      email: email.toLowerCase(),
      passwordHash,
      role: 'company_user',
      companyId: company._id,
      affiliatedCompanyIds: [company._id],
      emailVerified: false,
      emailVerificationToken: verificationToken,
      emailOtp: otp,
      emailOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      consentGiven: true,
      consentAt: new Date()
    });

    company.ownerUserId = user._id;
    await company.save();

    await sendOtpEmail(user, otp, 'GSHA Company');

    await recordAudit({
      actor: user,
      action: 'COMPANY_REGISTERED',
      targetType: 'Company',
      targetId: company._id,
      reason: 'New company registration submitted for moderation.'
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      requiresOtpVerification: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, companyId: company._id, emailVerified: false },
      company,
      devOtp: process.env.NODE_ENV !== 'production' && !isSmtpConfigured() ? otp : undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ACC-02: Optional buyer registration
router.post('/register-buyer', async (req, res) => {
  try {
    const { name, email, password, consentGiven } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (!consentGiven) {
      return res.status(400).json({ error: 'Privacy consent is required.' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered.' });

    const passwordHash = await User.hashPassword(password);
    const verificationToken = crypto.randomBytes(20).toString('hex');
    const otp = generateOtp();
    const user = await User.create({
      name: name || companyName,
      email: email.toLowerCase(),
      passwordHash,
      role: 'buyer',
      emailVerified: false,
      emailVerificationToken: verificationToken,
      emailOtp: otp,
      emailOtpExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
      consentGiven: true,
      consentAt: new Date()
    });

    await sendOtpEmail(user, otp, 'GSHA Buyer');

    const token = signToken(user);
    res.status(201).json({
      token,
      requiresOtpVerification: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, emailVerified: false, shortlist: [] },
      devOtp: process.env.NODE_ENV !== 'production' && !isSmtpConfigured() ? otp : undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify email token
router.post('/verify-email', async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Verification token is required.' });
    const user = await User.findOne({ emailVerificationToken: token });
    if (!user) return res.status(400).json({ error: 'Invalid or expired verification token.' });

    user.emailVerified = true;
    user.emailVerificationToken = null;
    await user.save();

    if (user.companyId) {
      const company = await Company.findById(user.companyId);
      if (company && company.verificationLevel === 'unverified') {
        company.verificationLevel = 'email_verified';
        await company.save();
      }
    }
    res.json({ message: 'Email verified successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Verify 6-digit email OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and 6-digit OTP are required.' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(404).json({ error: 'Account not found.' });

    if (!user.emailOtp || user.emailOtp !== String(otp).trim()) {
      return res.status(400).json({ error: 'Invalid OTP code.' });
    }
    if (!user.emailOtpExpiresAt || user.emailOtpExpiresAt < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
    }

    user.emailVerified = true;
    user.emailOtp = null;
    user.emailOtpExpiresAt = null;
    user.emailVerificationToken = null;
    await user.save();

    if (user.companyId) {
      const company = await Company.findById(user.companyId);
      if (company && company.verificationLevel === 'unverified') {
        company.verificationLevel = 'email_verified';
        await company.save();
      }
    }

    const token = signToken(user);
    res.json({
      message: 'Email verified successfully.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        affiliatedCompanyIds: user.affiliatedCompanyIds,
        emailVerified: true,
        mfaEnabled: user.mfaEnabled,
        shortlist: user.shortlist,
        notificationPrefs: user.notificationPrefs
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resend 6-digit email OTP
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    if (user.emailVerified) return res.json({ message: 'Email is already verified.' });

    const otp = generateOtp();
    user.emailOtp = otp;
    user.emailOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const label = user.role === 'buyer' ? 'GSHA Buyer' : 'GSHA Company';
    await sendOtpEmail(user, otp, label);

    res.json({
      message: 'A new 6-digit OTP has been sent to your email.',
      devOtp: process.env.NODE_ENV !== 'production' && !isSmtpConfigured() ? otp : undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ACC-05: Login with optional MFA TOTP check and buyer/company differentiation
// Passwordless sign-in: request a 6-digit email OTP
router.post('/request-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required.' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ error: 'No account found with this email.' });

    const otp = generateOtp();
    user.emailOtp = otp;
    user.emailOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendEmail({
      to: user.email,
      subject: 'Your GSHA Sign-In OTP Code',
      text: `Your 6-digit GSHA sign-in OTP is: ${otp}. It expires in 10 minutes.`
    });

    res.json({
      message: '6-digit sign-in OTP sent to your email.',
      email: user.email,
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, totpCode, accountType } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (accountType === 'buyer' && user.role !== 'buyer') {
      return res.status(403).json({ error: 'This email is registered as a Company/Staff account. Please use Company / Staff Sign In.' });
    }
    if (accountType === 'company' && user.role === 'buyer') {
      return res.status(403).json({ error: 'This email is registered as a Buyer account. Please use Buyer Sign In.' });
    }

    if (user.mfaEnabled) {
      if (!totpCode) {
        return res.status(200).json({ mfaRequired: true, message: 'Enter your 6-digit MFA code.' });
      }
      const valid = authenticator.verify({ token: String(totpCode), secret: user.mfaSecret });
      if (!valid) {
        return res.status(401).json({ error: 'Invalid MFA code.' });
      }
    }

    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        affiliatedCompanyIds: user.affiliatedCompanyIds,
        emailVerified: user.emailVerified,
        mfaEnabled: user.mfaEnabled,
        shortlist: user.shortlist,
        notificationPrefs: user.notificationPrefs
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Step 1: Request a 6-digit password-reset OTP by email.
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'Email is required.' });

    const user = await User.findOne({ email });
    if (user) {
      const otp = generateOtp();
      user.resetPasswordToken = otp;
      user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();

      await sendEmail({
        to: user.email,
        subject: 'Your GSHA Password Reset Code',
        text: `Hello ${user.name},\n\nYour 6-digit GSHA password reset code is: ${otp}\n\nThis code expires in 10 minutes. If you did not request a password reset, you can ignore this email.`,
        html: `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #fdfaf5; border: 1px solid #eadec9; border-radius: 16px;">
      <div style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #4b2273; margin-bottom: 8px;">GSHA Directory</div>
      <h2 style="margin: 0 0 12px; color: #170a24; font-size: 20px;">Reset your password</h2>
      <p style="color: #49386b; font-size: 14px; line-height: 1.6; margin: 0 0 20px;">
        Hello ${user.name}, enter this 6-digit code to confirm your email and choose a new password:
      </p>
      <div style="background: #231036; color: #fdfaf5; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 8px; text-align: center; padding: 16px; border-radius: 12px; margin-bottom: 20px;">
        ${otp}
      </div>
      <p style="color: #5f4b8b; font-size: 12px; margin: 0;">This code expires in 10 minutes. If you did not request a password reset, you can ignore this email.</p>
    </div>`
      });

      return res.json({
        message: 'If an account exists with that email, a 6-digit password reset code has been sent.',
        email: user.email,
        devOtp: process.env.NODE_ENV !== 'production' && !isSmtpConfigured() ? otp : undefined
      });
    }

    // Do not reveal whether the email is registered.
    res.json({ message: 'If an account exists with that email, a 6-digit password reset code has been sent.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Step 2: Confirm the emailed OTP and receive a short-lived reset token.
router.post('/forgot-password/verify-otp', async (req, res) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const otp = String(req.body.otp || '').trim();
    if (!email || !otp) return res.status(400).json({ error: 'Email and OTP are required.' });

    const user = await User.findOne({
      email,
      resetPasswordToken: otp,
      resetPasswordExpires: { $gt: new Date() }
    });
    if (!user) return res.status(400).json({ error: 'Invalid or expired password reset code.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    res.json({ message: 'Email confirmed. Choose a new password.', resetToken });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Step 3: Set the new password using the token from step 2.
router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token) return res.status(400).json({ error: 'Reset token is required.' });
    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: 'New password must be at least 8 characters.' });
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() }
    });
    if (!user) return res.status(400).json({ error: 'Invalid or expired reset session. Please start again.' });

    user.passwordHash = await User.hashPassword(newPassword);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// MFA Setup (PL-ACC-05)
router.post('/mfa/setup', authenticate, async (req, res) => {
  try {
    const secret = authenticator.generateSecret();
    const otpauth = authenticator.keyuri(req.user.email, 'GSHA Directory', secret);
    const qrDataUrl = await QRCode.toDataURL(otpauth);
    await User.findByIdAndUpdate(req.user._id, { mfaSecret: secret });
    res.json({ secret, qrDataUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/mfa/enable', authenticate, async (req, res) => {
  try {
    const { totpCode } = req.body;
    const user = await User.findById(req.user._id);
    if (!user?.mfaSecret) return res.status(400).json({ error: 'Run MFA setup first.' });
    const valid = authenticator.verify({ token: String(totpCode), secret: user.mfaSecret });
    if (!valid) return res.status(400).json({ error: 'Invalid TOTP code.' });
    user.mfaEnabled = true;
    await user.save();
    res.json({ message: 'MFA enabled for your account.', mfaEnabled: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authenticate, async (req, res) => {
  const company = req.user.companyId ? await Company.findById(req.user.companyId) : null;
  res.json({ user: req.user, company });
});

// Shortlist toggle (PL-ACC-02, PL-SRC-07)
router.post('/shortlist/:companyId', authenticate, async (req, res) => {
  try {
    const { companyId } = req.params;
    const user = await User.findById(req.user._id);
    const idx = user.shortlist.findIndex((id) => String(id) === String(companyId));
    if (idx >= 0) {
      user.shortlist.splice(idx, 1);
    } else {
      user.shortlist.push(companyId);
    }
    await user.save();
    res.json({ shortlist: user.shortlist });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notification preferences (PL-DSH-03)
router.put('/notifications', authenticate, async (req, res) => {
  try {
    const { emailOnInquiry, emailOnModeration, weeklyDigest } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        notificationPrefs: {
          emailOnInquiry: Boolean(emailOnInquiry),
          emailOnModeration: Boolean(emailOnModeration),
          weeklyDigest: Boolean(weeklyDigest)
        }
      },
      { new: true }
    ).select('-passwordHash -mfaSecret');
    res.json({ notificationPrefs: user.notificationPrefs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Privacy: Data Export & Deletion Request (PL-PRV-02)
router.get('/export-data', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-passwordHash -mfaSecret').lean();
    const company = user.companyId ? await Company.findById(user.companyId).lean() : null;
    res.setHeader('Content-Disposition', 'attachment; filename="gsha-user-data.json"');
    res.json({ exportedAt: new Date().toISOString(), user, company });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/request-deletion', authenticate, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { deletionRequestedAt: new Date() });
    await recordAudit({
      actor: req.user,
      action: 'DATA_DELETION_REQUESTED',
      targetType: 'User',
      targetId: req.user._id,
      reason: req.body.reason || 'User requested account/data deletion.'
    });
    res.json({ message: 'Data deletion request recorded. An administrator will process it per policy.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
