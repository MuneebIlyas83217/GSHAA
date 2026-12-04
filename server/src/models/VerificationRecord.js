import mongoose from 'mongoose';

const verificationRecordSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    documentType: {
      type: String,
      enum: ['ntn', 'secp', 'pseb', 'utility_bill', 'other'],
      required: true
    },
    documentNumber: { type: String, trim: true, default: '' },
    // Stored in restricted directory outside /uploads (PL-VER-06)
    filePath: { type: String, required: true },
    originalName: { type: String, required: true },
    domainMatchChecked: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'more_info_requested'],
      default: 'pending'
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    reason: { type: String, default: '' },
    // Retention rule: 2 years from submission by default (PL-VER-06)
    retentionExpiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 365 * 24 * 60 * 60 * 1000)
    }
  },
  { timestamps: true }
);

export default mongoose.model('VerificationRecord', verificationRecordSchema);
