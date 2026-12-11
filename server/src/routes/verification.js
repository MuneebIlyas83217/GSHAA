import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import VerificationRecord from '../models/VerificationRecord.js';
import Company from '../models/Company.js';
import { authenticate } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { PRIVATE_UPLOAD_DIR as UPLOAD_DIR, ensureDir } from '../config/paths.js';

const PRIVATE_UPLOAD_DIR = ensureDir(UPLOAD_DIR);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PRIVATE_UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) return cb(new Error('Only PDF, PNG, or JPG files are allowed.'));
    cb(null, true);
  }
});

const router = express.Router();

// PL-VER-03 & PL-VER-06: Submit restricted verification document
router.post('/submit', authenticate, upload.single('document'), async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    if (!req.file) return res.status(400).json({ error: 'Verification document file is required.' });

    const { documentType, documentNumber } = req.body;
    const company = await Company.findById(req.user.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    // Check if website domain matches company email domain (PL-VER-03)
    let domainMatchChecked = false;
    try {
      if (company.website && company.email && company.email.includes('@')) {
        const emailDomain = company.email.split('@')[1].toLowerCase();
        const urlHost = new URL(company.website.startsWith('http') ? company.website : `https://${company.website}`).hostname.replace(/^www\./, '').toLowerCase();
        domainMatchChecked = emailDomain === urlHost;
      }
    } catch {
      domainMatchChecked = false;
    }

    const record = await VerificationRecord.create({
      companyId: company._id,
      submittedBy: req.user._id,
      documentType: documentType || 'ntn',
      documentNumber: documentNumber || '',
      filePath: req.file.filename,
      originalName: req.file.originalname,
      domainMatchChecked
    });

    if (domainMatchChecked) {
      company.domainVerified = true;
      await company.save();
    }

    await recordAudit({
      actor: req.user,
      action: 'VERIFICATION_SUBMITTED',
      targetType: 'VerificationRecord',
      targetId: record._id,
      reason: `Submitted ${record.documentType} document (${record.originalName})`
    });

    res.status(201).json({ record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/me', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    const records = await VerificationRecord.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    res.json({ records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-VER-06: Restricted access document download (owner or authorized admin/moderator/auditor only)
router.get('/document/:id', authenticate, async (req, res) => {
  try {
    const record = await VerificationRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Verification record not found.' });

    const isOwner = req.user.companyId && String(req.user.companyId) === String(record.companyId);
    const isPrivileged = ['super_admin', 'moderator', 'governance_committee', 'auditor'].includes(req.user.role);
    if (!isOwner && !isPrivileged) {
      return res.status(403).json({ error: 'Restricted access: unauthorized to view verification documents.' });
    }

    const fullPath = path.join(PRIVATE_UPLOAD_DIR, record.filePath);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'File no longer available.' });
    res.download(fullPath, record.originalName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
