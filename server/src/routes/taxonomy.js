import express from 'express';
import slugify from 'slugify';
import { Category, ControlledList } from '../models/Taxonomy.js';
import Company from '../models/Company.js';
import Product from '../models/Product.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

// PL-TAX-01 & PL-TAX-03: Public taxonomy & controlled lists
router.get('/', async (_req, res) => {
  try {
    const [categories, lists] = await Promise.all([
      Category.find({ isRetired: false }).sort({ order: 1, name: 1 }).lean(),
      ControlledList.find({ isActive: true }).sort({ name: 1 }).lean()
    ]);

    const serviceCategories = categories.filter((c) => c.type === 'service');
    const productCategories = categories.filter((c) => c.type === 'product');

    res.json({
      categories,
      serviceCategories,
      productCategories,
      technologies: lists.filter((l) => l.listType === 'technology').map((l) => l.name),
      industries: lists.filter((l) => l.listType === 'industry').map((l) => l.name),
      locations: lists.filter((l) => l.listType === 'location').map((l) => l.name),
      controlledLists: lists
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-TAX-02: Admin add category
router.post('/categories', authenticate, requireRoles('super_admin', 'content_editor'), async (req, res) => {
  try {
    const { name, type, parentId, description } = req.body;
    if (!name || !type) return res.status(400).json({ error: 'Name and type are required.' });
    const slug = slugify(name, { lower: true, strict: true });
    const existing = await Category.findOne({ slug });
    if (existing) return res.status(409).json({ error: 'Category with this slug already exists.' });

    const cat = await Category.create({
      name,
      slug,
      type,
      parentId: parentId || null,
      description: description || ''
    });

    await recordAudit({
      actor: req.user,
      action: 'CATEGORY_CREATED',
      targetType: 'Category',
      targetId: cat._id,
      reason: `Added ${type} category: ${name}`
    });
    res.status(201).json({ category: cat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-TAX-02: Rename / update category
router.put('/categories/:id', authenticate, requireRoles('super_admin', 'content_editor'), async (req, res) => {
  try {
    const { name, description, parentId } = req.body;
    const cat = await Category.findById(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Category not found.' });

    const oldName = cat.name;
    if (name) {
      cat.name = name;
      cat.slug = slugify(name, { lower: true, strict: true });
    }
    if (description !== undefined) cat.description = description;
    if (parentId !== undefined) cat.parentId = parentId || null;
    await cat.save();

    if (name && name !== oldName) {
      await Company.updateMany(
        { 'services.categoryId': cat._id },
        { $set: { 'services.$[elem].name': cat.name, 'services.$[elem].slug': cat.slug } },
        { arrayFilters: [{ 'elem.categoryId': cat._id }] }
      );
    }

    await recordAudit({
      actor: req.user,
      action: 'CATEGORY_UPDATED',
      targetType: 'Category',
      targetId: cat._id,
      reason: `Renamed/updated category from "${oldName}" to "${cat.name}"`
    });
    res.json({ category: cat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-TAX-02: Merge source category into target category
router.post('/categories/merge', authenticate, requireRoles('super_admin'), async (req, res) => {
  try {
    const { sourceId, targetId } = req.body;
    if (!sourceId || !targetId || sourceId === targetId) {
      return res.status(400).json({ error: 'Valid distinct sourceId and targetId are required.' });
    }
    const [source, target] = await Promise.all([Category.findById(sourceId), Category.findById(targetId)]);
    if (!source || !target) return res.status(404).json({ error: 'Source or target category not found.' });

    await Company.updateMany(
      { 'services.categoryId': source._id },
      { $set: { 'services.$[elem].categoryId': target._id, 'services.$[elem].name': target.name, 'services.$[elem].slug': target.slug } },
      { arrayFilters: [{ 'elem.categoryId': source._id }] }
    );
    await Product.updateMany(
      { categoryId: source._id },
      { $set: { categoryId: target._id, categoryName: target.name } }
    );

    source.isRetired = true;
    source.mergedIntoId = target._id;
    await source.save();

    await recordAudit({
      actor: req.user,
      action: 'CATEGORY_MERGED',
      targetType: 'Category',
      targetId: source._id,
      reason: `Merged "${source.name}" into "${target.name}"`
    });
    res.json({ message: `Merged "${source.name}" into "${target.name}".` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-TAX-02: Retire category
router.post('/categories/:id/retire', authenticate, requireRoles('super_admin'), async (req, res) => {
  try {
    const cat = await Category.findByIdAndUpdate(req.params.id, { isRetired: true }, { new: true });
    if (!cat) return res.status(404).json({ error: 'Category not found.' });
    await recordAudit({
      actor: req.user,
      action: 'CATEGORY_RETIRED',
      targetType: 'Category',
      targetId: cat._id,
      reason: `Retired category: ${cat.name}`
    });
    res.json({ category: cat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-TAX-03: Manage controlled lists (technologies, industries, locations)
router.post('/lists', authenticate, requireRoles('super_admin', 'content_editor'), async (req, res) => {
  try {
    const { listType, name } = req.body;
    if (!listType || !name) return res.status(400).json({ error: 'listType and name are required.' });
    const slug = slugify(name, { lower: true, strict: true });
    const item = await ControlledList.create({ listType, name, slug });
    await recordAudit({
      actor: req.user,
      action: 'CONTROLLED_LIST_ADDED',
      targetType: 'ControlledList',
      targetId: item._id,
      reason: `Added ${listType}: ${name}`
    });
    res.status(201).json({ item });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/lists/:id', authenticate, requireRoles('super_admin'), async (req, res) => {
  try {
    const item = await ControlledList.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ error: 'List item not found.' });
    res.json({ message: 'Removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
