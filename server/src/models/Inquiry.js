import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const inquirySchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    buyerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    buyerName: { type: String, required: true, trim: true },
    buyerEmail: { type: String, required: true, lowercase: true, trim: true },
    buyerPhone: { type: String, required: true, trim: true },
    buyerCountry: { type: String, required: true, trim: true },
    preferredContactMethod: {
      type: String,
      enum: ['email', 'phone', 'whatsapp'],
      default: 'email'
    },
    subject: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    emailVerified: { type: Boolean, default: false },
    verificationCode: { type: String, default: null },
    status: {
      type: String,
      enum: ['new', 'contacted', 'won', 'lost'],
      default: 'new'
    },
    notes: [noteSchema],
    consentGiven: { type: Boolean, default: false },
    ipAddress: { type: String, default: '' }
  },
  { timestamps: true }
);

export default mongoose.model('Inquiry', inquirySchema);
