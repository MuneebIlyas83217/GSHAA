import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String },
    role: {
      type: String,
      enum: [
        'buyer',
        'company_user',
        'moderator',
        'membership_officer',
        'content_editor',
        'auditor',
        'governance_committee',
        'super_admin'
      ],
      default: 'buyer'
    },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
    // Tracks any companies a moderator/committee member is affiliated with (PL-ADM-04)
    affiliatedCompanyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Company' }],
    emailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, default: null },
    emailOtp: { type: String, default: null },
    emailOtpExpiresAt: { type: Date, default: null },
    resetPasswordToken: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
    googleId: { type: String, default: null },
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, default: null },
    shortlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Company' }],
    notificationPrefs: {
      emailOnInquiry: { type: Boolean, default: true },
      emailOnModeration: { type: Boolean, default: true },
      weeklyDigest: { type: Boolean, default: false }
    },
    consentGiven: { type: Boolean, default: false },
    consentAt: { type: Date, default: null },
    deletionRequestedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plainPassword) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainPassword, salt);
};

export default mongoose.model('User', userSchema);
