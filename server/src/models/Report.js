import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    reporterName: { type: String, trim: true, default: 'Anonymous' },
    reporterEmail: { type: String, lowercase: true, trim: true, required: true },
    reason: {
      type: String,
      enum: ['impersonation', 'false_claims', 'not_in_gujranwala', 'abuse', 'other'],
      required: true
    },
    details: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['open', 'under_review', 'takedown_enforced', 'dismissed', 'appealed', 'appeal_resolved'],
      default: 'open'
    },
    assignedModeratorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNote: { type: String, default: '' },
    appealText: { type: String, default: '' },
    appealSubmittedAt: { type: Date, default: null },
    appealDecision: { type: String, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('Report', reportSchema);
