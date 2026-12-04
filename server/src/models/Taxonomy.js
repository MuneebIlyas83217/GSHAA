import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    type: { type: String, enum: ['service', 'product'], required: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    description: { type: String, trim: true, default: '' },
    isRetired: { type: Boolean, default: false },
    mergedIntoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    order: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);

const controlledListSchema = new mongoose.Schema(
  {
    listType: { type: String, enum: ['technology', 'industry', 'location'], required: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

controlledListSchema.index({ listType: 1, slug: 1 }, { unique: true });

export const ControlledList = mongoose.model('ControlledList', controlledListSchema);
