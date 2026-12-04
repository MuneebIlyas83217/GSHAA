import express from 'express';
import slugify from 'slugify';
import { parse } from 'csv-parse/sync';
import Company from '../models/Company.js';
import User from '../models/User.js';
import VerificationRecord from '../models/VerificationRecord.js';
import Report from '../models/Report.js';
import Inquiry from '../models/Inquiry.js';
import AuditLog from '../models/AuditLog.js';
import { authenticate, requireRoles, isSelfCompanyConflict } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { sendEmail } from '../utils/email.js';

const router = express.Router();

const ADMIN_ROLES = ['super_admin', 'moderator', 'governance_committee', 'membership_officer', 'content_editor', 'auditor'];

router.use(authenticate, requireRoles(...ADMIN_ROLES));

// PL-ADM-02: Moderation queue (listings, pending edits, verifications, reports)
router.get('/moderation-queue', requireRoles('super_admin', 'moderator', 'governance_committee', 'auditor'), async (_req, res) => {
  try {
    const [pendingListings, pendingEdits, pendingVerifications, reports] = await Promise.all([
      Company.find({ listingStatus: { $in: ['pending_review', 'more_info_requested'] } }).sort({ createdAt: -1 }).lean(),
      Company.find({ hasPendingEdits: true }).sort({ updatedAt: -1 }).lean(),
      VerificationRecord.find({ status: { $in: ['pending', 'more_info_requested'] } })
        .populate('companyId', 'name slug city website email')
        .sort({ createdAt: -1 })
        .lean(),
      Report.find({ status: { $in: ['open', 'under_review', 'appealed'] } })
        .populate('companyId', 'name slug listingStatus')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    res.json({ pendingListings, pendingEdits, pendingVerifications, reports });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-VER-04, PL-ADM-02, PL-ADM-04: Approve/Reject/Request info on listing or pending edits
router.post('/listings/:id/decide', requireRoles('super_admin', 'moderator', 'governance_committee'), async (req, res) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    // PL-ADM-04 & Section 9.3: Conflict of interest enforcement
    if (isSelfCompanyConflict(req.user, company._id)) {
      return res.status(403).json({
        error: 'Conflict of interest rule (PL-ADM-04): You cannot approve, reject, or edit your own or affiliated company listing.'
      });
    }

    const { decision, reason = '', eligibilityChecked = true } = req.body;
    // decision: 'approve' | 'reject' | 'more_info' | 'approve_edits' | 'reject_edits'
    if (decision === 'approve') {
      company.listingStatus = 'approved';
      company.eligibilityChecked = Boolean(eligibilityChecked);
      company.rejectionReason = '';
      company.moderationNotes = reason;
    } else if (decision === 'reject') {
      if (!reason.trim()) return res.status(400).json({ error: 'A rejection reason is required.' });
      company.listingStatus = 'rejected';
      company.rejectionReason = reason;
    } else if (decision === 'more_info') {
      if (!reason.trim()) return res.status(400).json({ error: 'Please specify what additional information is needed.' });
      company.listingStatus = 'more_info_requested';
      company.moderationNotes = reason;
    } else if (decision === 'approve_edits') {
      if (company.pendingEdits) {
        Object.assign(company, company.pendingEdits);
      }
      company.pendingEdits = null;
      company.hasPendingEdits = false;
    } else if (decision === 'reject_edits') {
      company.pendingEdits = null;
      company.hasPendingEdits = false;
      company.moderationNotes = reason;
    } else {
      return res.status(400).json({ error: 'Invalid moderation decision.' });
    }

    await company.save();

    await recordAudit({
      actor: req.user,
      action: `LISTING_${decision.toUpperCase()}`,
      targetType: 'Company',
      targetId: company._id,
      reason: reason || `Moderation decision: ${decision}`
    });

    if (company.email) {
      await sendEmail({
        to: company.email,
        subject: `GSHA Directory Listing Update: ${company.name}`,
        text: `Moderation decision: ${decision}\n${reason ? `Note: ${reason}` : ''}`
      });
    }

    res.json({ company });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-VER-03, PL-VER-04: Review business verification record
router.post('/verifications/:id/decide', requireRoles('super_admin', 'moderator', 'governance_committee'), async (req, res) => {
  try {
    const record = await VerificationRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Verification record not found.' });

    if (isSelfCompanyConflict(req.user, record.companyId)) {
      return res.status(403).json({
        error: 'Conflict of interest rule (PL-ADM-04): You cannot verify your own or affiliated company.'
      });
    }

    const { decision, reason = '' } = req.body; // 'approved' | 'rejected' | 'more_info_requested'
    if (!['approved', 'rejected', 'more_info_requested'].includes(decision)) {
      return res.status(400).json({ error: 'Invalid verification decision.' });
    }

    record.status = decision;
    record.reviewedBy = req.user._id;
    record.reviewedAt = new Date();
    record.reason = reason;
    await record.save();

    const company = await Company.findById(record.companyId);
    if (company && decision === 'approved') {
      if (company.membershipStatus === 'member') {
        company.verificationLevel = 'association_member';
      } else {
        company.verificationLevel = 'business_verified';
      }
      await company.save();
    }

    await recordAudit({
      actor: req.user,
      action: `VERIFICATION_${decision.toUpperCase()}`,
      targetType: 'VerificationRecord',
      targetId: record._id,
      reason: reason || `Business verification ${decision}`
    });

    res.json({ record, company });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ACC-04, PL-ADM-06: Membership Officer - list & sync membership status
router.get('/memberships', requireRoles('super_admin', 'membership_officer', 'auditor'), async (_req, res) => {
  try {
    const companies = await Company.find({})
      .select('name slug city email listingStatus verificationLevel membershipStatus membershipFeeStatus membershipValidUntil')
      .sort({ name: 1 })
      .lean();
    res.json({ companies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/memberships/:companyId', requireRoles('super_admin', 'membership_officer'), async (req, res) => {
  try {
    const company = await Company.findById(req.params.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    if (isSelfCompanyConflict(req.user, company._id)) {
      return res.status(403).json({
        error: 'Conflict of interest rule: Cannot modify your own company membership status.'
      });
    }

    const { membershipStatus, membershipFeeStatus, membershipValidUntil, reason = '' } = req.body;
    if (membershipStatus) company.membershipStatus = membershipStatus;
    if (membershipFeeStatus) company.membershipFeeStatus = membershipFeeStatus;
    if (membershipValidUntil !== undefined) company.membershipValidUntil = membershipValidUntil || null;

    // PL-ADM-06: Sync membership status with verification badge
    if (company.membershipStatus === 'member' && company.membershipFeeStatus === 'paid') {
      company.verificationLevel = 'association_member';
    } else if (company.verificationLevel === 'association_member' && company.membershipStatus !== 'member') {
      company.verificationLevel = company.domainVerified ? 'business_verified' : 'email_verified';
    }

    await company.save();

    await recordAudit({
      actor: req.user,
      action: 'MEMBERSHIP_SYNCED',
      targetType: 'Company',
      targetId: company._id,
      reason: reason || `Membership updated to ${company.membershipStatus} (${company.membershipFeeStatus})`
    });

    res.json({ company });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-07: Takedown and appeal workflow
router.patch('/reports/:id', requireRoles('super_admin', 'moderator', 'governance_committee'), async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found.' });

    if (isSelfCompanyConflict(req.user, report.companyId)) {
      return res.status(403).json({
        error: 'Conflict of interest rule (PL-ADM-04): Cannot decide a report involving your own company.'
      });
    }

    const { action, resolutionNote = '' } = req.body; // 'dismiss' | 'takedown' | 'restore_appeal' | 'uphold_appeal'
    const company = await Company.findById(report.companyId);

    if (action === 'dismiss') {
      report.status = 'dismissed';
      report.resolutionNote = resolutionNote;
    } else if (action === 'takedown') {
      report.status = 'takedown_enforced';
      report.resolutionNote = resolutionNote;
      if (company) {
        company.listingStatus = 'suspended';
        await company.save();
      }
    } else if (action === 'restore_appeal') {
      report.status = 'appeal_resolved';
      report.appealDecision = resolutionNote || 'Appeal upheld; listing restored.';
      if (company) {
        company.listingStatus = 'approved';
        await company.save();
      }
    } else if (action === 'uphold_appeal') {
      report.status = 'appeal_resolved';
      report.appealDecision = resolutionNote || 'Takedown upheld after governance review.';
    } else {
      return res.status(400).json({ error: 'Invalid report action.' });
    }

    await report.save();

    await recordAudit({
      actor: req.user,
      action: `REPORT_${action.toUpperCase()}`,
      targetType: 'Report',
      targetId: report._id,
      reason: resolutionNote || `Report action: ${action}`
    });

    res.json({ report, company });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-08: Bulk CSV import with validation
router.post('/import-csv', requireRoles('super_admin', 'membership_officer'), async (req, res) => {
  try {
    const { csvText } = req.body;
    if (!csvText || !csvText.trim()) return res.status(400).json({ error: 'CSV content is required.' });

    const records = parse(csvText, { columns: true, skip_empty_lines: true, trim: true });
    const created = [];
    const errors = [];

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      if (!row.name || !row.email) {
        errors.push(`Row ${i + 2}: name and email are required.`);
        continue;
      }
      const baseSlug = slugify(row.name, { lower: true, strict: true }) || `company-${i}`;
      let slug = baseSlug;
      let counter = 1;
      while (await Company.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }

      const comp = await Company.create({
        name: row.name,
        slug,
        tagline: row.tagline || '',
        description: row.description || '',
        city: row.city || 'Gujranwala',
        website: row.website || '',
        email: row.email.toLowerCase(),
        phone: row.phone || '',
        teamSizeBand: ['1-10', '11-50', '51-200', '201-500', '500+'].includes(row.teamSizeBand) ? row.teamSizeBand : '1-10',
        membershipStatus: ['member', 'non_member', 'lapsed'].includes(row.membershipStatus) ? row.membershipStatus : 'non_member',
        listingStatus: 'pending_review',
        verificationLevel: 'unverified'
      });
      created.push(comp);
    }

    await recordAudit({
      actor: req.user,
      action: 'BULK_CSV_IMPORT',
      targetType: 'Company',
      reason: `Imported ${created.length} companies (${errors.length} validation errors).`
    });

    res.json({ importedCount: created.length, errors, created });
  } catch (err) {
    res.status(400).json({ error: `CSV parse error: ${err.message}` });
  }
});

// PL-ADM-09: Reporting & Sector Analytics Dashboard
router.get('/analytics', async (_req, res) => {
  try {
    const [
      totalCompanies,
      approvedCompanies,
      pendingCompanies,
      suspendedCompanies,
      totalInquiries,
      openReports,
      verificationBreakdown,
      membershipBreakdown,
      teamSizeBreakdown,
      inquiryStatusBreakdown
    ] = await Promise.all([
      Company.countDocuments(),
      Company.countDocuments({ listingStatus: 'approved' }),
      Company.countDocuments({ listingStatus: { $in: ['pending_review', 'more_info_requested'] } }),
      Company.countDocuments({ listingStatus: 'suspended' }),
      Inquiry.countDocuments(),
      Report.countDocuments({ status: { $in: ['open', 'under_review', 'appealed'] } }),
      Company.aggregate([{ $group: { _id: '$verificationLevel', count: { $sum: 1 } } }]),
      Company.aggregate([{ $group: { _id: '$membershipStatus', count: { $sum: 1 } } }]),
      Company.aggregate([{ $group: { _id: '$teamSizeBand', count: { $sum: 1 } } }]),
      Inquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }])
    ]);

    res.json({
      summary: {
        totalCompanies,
        approvedCompanies,
        pendingCompanies,
        suspendedCompanies,
        totalInquiries,
        openReports
      },
      verificationBreakdown,
      membershipBreakdown,
      teamSizeBreakdown,
      inquiryStatusBreakdown
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-03: Immutable Audit Logs
router.get('/audit-logs', requireRoles('super_admin', 'auditor', 'governance_committee', 'moderator'), async (req, res) => {
  try {
    const logs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-01: User & Role Management
router.get('/users', requireRoles('super_admin', 'auditor'), async (_req, res) => {
  try {
    const users = await User.find({})
      .select('-passwordHash -mfaSecret')
      .populate('companyId', 'name slug')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.patch('/users/:id/role', requireRoles('super_admin'), async (req, res) => {
  try {
    const { role } = req.body;
    const validRoles = ['buyer', 'company_user', 'moderator', 'membership_officer', 'content_editor', 'auditor', 'governance_committee', 'super_admin'];
    if (!validRoles.includes(role)) return res.status(400).json({ error: 'Invalid role.' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-passwordHash -mfaSecret');
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await recordAudit({
      actor: req.user,
      action: 'USER_ROLE_CHANGED',
      targetType: 'User',
      targetId: user._id,
      reason: `Role changed to ${role}`
    });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
