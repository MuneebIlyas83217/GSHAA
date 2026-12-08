import express from 'express';
import slugify from 'slugify';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Company from '../models/Company.js';
import Product from '../models/Product.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';
import { PUBLIC_UPLOAD_DIR, ensureDir } from '../config/paths.js';

const router = express.Router();
const logoDir = ensureDir(path.join(PUBLIC_UPLOAD_DIR, 'logos'));

const logoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, logoDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `logo-${req.user.companyId}-${Date.now()}${ext}`);
  }
});

const uploadLogo = multer({
  storage: logoStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only PNG, JPG, WEBP, or SVG images are allowed.'), ok);
  }
});

/**
 * PL-SRC-01, PL-SRC-02, PL-SRC-03, PL-RNK-01
 * Public directory search & filter with neutral ordering.
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      q = '',
      service = '',
      productCategory = '',
      industry = '',
      location = '',
      technology = '',
      teamSize = '',
      verificationLevel = '',
      sort = 'alphabetical',
      seed = '',
      page = 1,
      limit = 12
    } = req.query;

    const filter = { listingStatus: 'approved' };

    if (service) {
      filter['services.slug'] = service;
    }
    if (industry) {
      filter.industries = industry;
    }
    if (location) {
      filter.$or = [{ 'locations.area': location }, { city: location }];
    }
    if (technology) {
      filter.technologies = technology;
    }
    if (teamSize) {
      filter.teamSizeBand = teamSize;
    }
    if (verificationLevel) {
      filter.verificationLevel = verificationLevel;
    }

    // Filter by product category if provided
    if (productCategory) {
      const matchingProducts = await Product.find({
        status: 'active',
        $or: [
          { categoryName: new RegExp(productCategory.replace(/-/g, ' '), 'i') }
        ]
      }).select('companyId');
      const ids = matchingProducts.map((p) => p.companyId);
      filter._id = { $in: ids };
    }

    // Keyword search across companies, services, and products (PL-SRC-01)
    if (q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      const prodMatches = await Product.find({
        status: 'active',
        $or: [{ name: regex }, { description: regex }, { categoryName: regex }]
      }).select('companyId');
      const prodCompanyIds = prodMatches.map((p) => p.companyId);

      const keywordOr = [
        { name: regex },
        { tagline: regex },
        { description: regex },
        { 'services.name': regex },
        { technologies: regex },
        { industries: regex },
        { _id: { $in: prodCompanyIds } }
      ];

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: keywordOr }];
        delete filter.$or;
      } else {
        filter.$or = keywordOr;
      }
    }

    let sortObj = { name: 1 };
    if (sort === 'newest') sortObj = { createdAt: -1 };
    else if (sort === 'z-a') sortObj = { name: -1 };

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

    let companies = await Company.find(filter)
      .select('-pendingEdits -moderationNotes -rejectionReason')
      .sort(sortObj)
      .lean();

    // Neutral random rotation (PL-RNK-01) using deterministic hash if seed is passed
    if (sort === 'random') {
      const rotSeed = Number(seed) || new Date().getDate();
      companies = companies
        .map((c, idx) => ({
          item: c,
          key: ((c.name.charCodeAt(0) * 31 + idx * 17 + rotSeed * 13) % 997)
        }))
        .sort((a, b) => a.key - b.key)
        .map((x) => x.item);
    }

    const total = companies.length;
    const paginated = companies.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    // Attach product counts for result cards
    const companyIds = paginated.map((c) => c._id);
    const products = await Product.find({ companyId: { $in: companyIds }, status: 'active' }).lean();
    const productsByCompany = {};
    for (const p of products) {
      const k = String(p.companyId);
      if (!productsByCompany[k]) productsByCompany[k] = [];
      productsByCompany[k].push(p);
    }

    const results = paginated.map((c) => ({
      ...c,
      products: productsByCompany[String(c._id)] || []
    }));

    res.json({
      companies: results,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      orderingNotice: 'Neutral Ordering: Listings are ordered alphabetically or by neutral rotation. No paid placement, ratings, or rankings apply.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Public company profile by slug (PL-PRO-01 to PL-PRO-05)
router.get('/:slug', async (req, res) => {
  try {
    const company = await Company.findOne({ slug: req.params.slug, listingStatus: 'approved' })
      .select('-pendingEdits -moderationNotes -rejectionReason')
      .lean();
    if (!company) return res.status(404).json({ error: 'Company not found or not yet published.' });

    const products = await Product.find({ companyId: company._id, status: 'active' }).lean();
    res.json({ company, products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company Dashboard: Upload company logo image
router.post('/me/logo', authenticate, uploadLogo.single('logo'), async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(404).json({ error: 'No company linked to this account.' });
    if (!req.file) return res.status(400).json({ error: 'Logo image file is required.' });
    const company = await Company.findById(req.user.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const logoUrl = `/api/uploads/logos/${req.file.filename}`;
    company.logoUrl = logoUrl;
    await company.save();

    res.json({ logoUrl, company, message: 'Company logo updated.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company Dashboard: Remove company logo image
router.delete('/me/logo', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(404).json({ error: 'No company linked to this account.' });
    const company = await Company.findById(req.user.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    if (company.logoUrl && company.logoUrl.startsWith('/api/uploads/logos/')) {
      const filePath = path.join(logoDir, path.basename(company.logoUrl));
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    company.logoUrl = '';
    await company.save();

    res.json({ company, message: 'Company logo removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company Dashboard: Get own company profile (including pendingEdits & status)
router.get('/me/profile', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(404).json({ error: 'No company linked to this account.' });
    const company = await Company.findById(req.user.companyId);
    const products = await Product.find({ companyId: req.user.companyId });
    res.json({ company, products });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company Dashboard: Update own profile (PL-ACC-03: material edits on approved listings go to pendingEdits!)
router.put('/me/profile', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(404).json({ error: 'No company linked to this account.' });
    const company = await Company.findById(req.user.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const allowedFields = [
      'name', 'logoUrl', 'tagline', 'description', 'foundingYear', 'teamSizeBand',
      'city', 'locations', 'website', 'email', 'phone', 'whatsapp', 'languages',
      'socialLinks', 'services', 'industries', 'clientTypes', 'technologies', 'teamMembers'
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (company.listingStatus === 'approved') {
      // PL-ACC-03: Hold material edits in pending state until moderator approves
      company.pendingEdits = updates;
      company.hasPendingEdits = true;
      await company.save();

      await recordAudit({
        actor: req.user,
        action: 'COMPANY_EDIT_SUBMITTED',
        targetType: 'Company',
        targetId: company._id,
        reason: 'Material profile edit submitted for moderator approval.'
      });

      return res.json({
        company,
        heldForReview: true,
        message: 'Your changes have been submitted for moderator review while your current approved listing remains live.'
      });
    } else {
      Object.assign(company, updates);
      if (company.listingStatus === 'rejected' || company.listingStatus === 'more_info_requested') {
        company.listingStatus = 'pending_review';
      }
      await company.save();
      return res.json({ company, heldForReview: false, message: 'Profile updated.' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Company Dashboard: Add / Update / Delete Product (PL-PRO-03)
router.post('/me/products', authenticate, async (req, res) => {
  try {
    if (!req.user.companyId) return res.status(403).json({ error: 'Company account required.' });
    const { name, description, categoryId, categoryName, pricingModel, demoLink, images } = req.body;
    if (!name || !description) return res.status(400).json({ error: 'Product name and description are required.' });

    const slug = slugify(name, { lower: true, strict: true }) + '-' + Date.now().toString().slice(-4);
    const product = await Product.create({
      companyId: req.user.companyId,
      name,
      slug,
      description,
      categoryId: categoryId || null,
      categoryName: categoryName || '',
      pricingModel: pricingModel || 'Subscription',
      demoLink: demoLink || '',
      images: Array.isArray(images) ? images : []
    });
    res.status(201).json({ product });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/me/products/:productId', authenticate, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.productId,
      companyId: req.user.companyId
    });
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ message: 'Product removed.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
