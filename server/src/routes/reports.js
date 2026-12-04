import express from 'express';
import Report from '../models/Report.js';
import Company from '../models/Company.js';
import { authenticate } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

// PL-VER-07: Anyone can report a listing for impersonation, false claims, or abuse
router.post('/', async (req, res) => {
  try {
    const { companyId, reporterName, reporterEmail, reason, details } = req.body;
    if (!companyId || !reporterEmail || !reason || !details) {
      return res.status(400).json({ error: 'Company, email, reason, and details are required.' });
    }
    const company = await Company.findById(companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const report = await Report.create({
      companyId,
      reporterName: reporterName || 'Anonymous',
      reporterEmail,
      reason,
      details
    });

    await recordAudit({
      action: 'LISTING_REPORTED',
      targetType: 'Report',
      targetId: report._id,
      reason: `Reported ${company.name} for ${reason}`
    });

    res.status(201).json({ report, message: 'Report submitted to GSHA moderation team.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-07: Company submits an appeal on a report/takedown
router.post('/:id/appeal', authenticate, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found.' });
    if (!req.user.companyId || String(req.user.companyId) !== String(report.companyId)) {
      return res.status(403).json({ error: 'Only the affected company can submit an appeal.' });
    }
    const { appealText } = req.body;
    if (!appealText) return res.status(400).json({ error: 'Appeal details are required.' });

    report.status = 'appealed';
    report.appealText = appealText;
    report.appealSubmittedAt = new Date();
    await report.save();

    await recordAudit({
      actor: req.user,
      action: 'APPEAL_SUBMITTED',
      targetType: 'Report',
      targetId: report._id,
      reason: appealText
    });

    res.json({ report, message: 'Appeal submitted for governance review.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company can view reports against itself
router.get('/my-company', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    const reports = await Report.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
