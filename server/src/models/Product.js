import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, required: true, trim: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    categoryName: { type: String, trim: true, default: '' },
    images: [{ type: String }],
    pricingModel: {
      type: String,
      enum: ['Free', 'Freemium', 'Subscription', 'One-time', 'Custom'],
      default: 'Subscription'
    },
    demoLink: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['active', 'pending_review', 'archived'],
      default: 'active'
    }
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text', categoryName: 'text' });

export default mongoose.model('Product', productSchema);
