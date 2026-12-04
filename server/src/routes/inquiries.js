import express from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import Inquiry from '../models/Inquiry.js';
import Company from '../models/Company.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many inquiries sent. Please wait a few minutes before trying again.' }
});

const CAPTCHA_SECRET = () => process.env.JWT_SECRET || 'gsha_captcha_secret';

// PL-LEAD-02: Lightweight self-contained math CAPTCHA challenge
router.get('/captcha', (_req, res) => {
  const a = Math.floor(Math.random() * 9) + 1;
  const b = Math.floor(Math.random() * 9) + 1;
  const challengeToken = jwt.sign({ answer: a + b }, CAPTCHA_SECRET(), { expiresIn: '10m' });
  res.json({ question: `What is ${a} + ${b}?`, challengeToken });
});

// PL-LEAD-01, PL-LEAD-02, PL-LEAD-03: Send inquiry to a listed company
router.post('/', inquiryLimiter, optionalAuth, async (req, res) => {
  try {
    const {
      companyId,
      buyerName,
      buyerEmail,
      buyerPhone,
      buyerCountry,
      preferredContactMethod,
      subject,
      message,
      consentGiven,
      captchaAnswer,
      challengeToken
    } = req.body;

    if (!companyId || !buyerName || !buyerEmail || !buyerPhone || !buyerCountry || !subject || !message) {
      return res.status(400).json({ error: 'All inquiry fields are required.' });
    }
    if (!consentGiven) {
      return res.status(400).json({ error: 'Consent is required to send an inquiry.' });
    }
    if (!challengeToken || captchaAnswer === undefined) {
      return res.status(400).json({ error: 'Please complete the human verification challenge.' });
    }

    try {
      const decoded = jwt.verify(challengeToken, CAPTCHA_SECRET());
      if (Number(captchaAnswer) !== decoded.answer) {
        return res.status(400).json({ error: 'Incorrect verification answer. Please try again.' });
      }
    } catch {
      return res.status(400).json({ error: 'Verification challenge expired. Please refresh.' });
    }

    const company = await Company.findOne({ _id: companyId, listingStatus: 'approved' });
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const inquiry = await Inquiry.create({
      companyId: company._id,
      buyerUserId: req.user?._id || null,
      buyerName,
      buyerEmail,
      buyerPhone,
      buyerCountry,
      preferredContactMethod: preferredContactMethod || 'email',
      subject,
      message,
      emailVerified: Boolean(req.user?.emailVerified),
      consentGiven: true,
      ipAddress: req.ip
    });

    // PL-LEAD-03: Deliver inquiry by email to company
    if (company.email) {
      await sendEmail({
        to: company.email,
        subject: `[GSHA Directory Inquiry] ${subject}`,
        text: `New buyer inquiry from ${buyerName} (${buyerCountry})\nEmail: ${buyerEmail}\nPhone: ${buyerPhone}\nPreferred contact: ${preferredContactMethod}\n\nMessage:\n${message}`
      });
    }

    res.status(201).json({
      inquiry,
      message: 'Your inquiry has been delivered to the company dashboard and email.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-DSH-02: Company Dashboard Inquiry Inbox
router.get('/me', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    const inquiries = await Inquiry.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    res.json({ inquiries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-DSH-02: Update inquiry status & add internal note
router.patch('/me/:id', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    const inquiry = await Inquiry.findOne({ _id: req.params.id, companyId: req.user.companyId });
    if (!inquiry) return res.status(404).json({ error: 'Inquiry not found.' });

    const { status, noteText } = req.body;
    if (status && ['new', 'contacted', 'won', 'lost'].includes(status)) {
      inquiry.status = status;
    }
    if (noteText && noteText.trim()) {
      inquiry.notes.push({
        text: noteText.trim(),
        authorId: req.user._id,
        authorName: req.user.name
      });
    }
    await inquiry.save();
    res.json({ inquiry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
