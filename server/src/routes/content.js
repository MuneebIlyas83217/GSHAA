import express from 'express';
import ContentPage from '../models/ContentPage.js';
import { authenticate, requireRoles } from '../middleware/auth.js';
import { recordAudit } from '../utils/audit.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const pages = await ContentPage.find({}).select('slug title version updatedAt').sort({ slug: 1 });
    res.json({ pages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const page = await ContentPage.findOne({ slug: req.params.slug });
    if (!page) return res.status(404).json({ error: 'Page not found.' });
    res.json({ page });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PL-ADM-05: Editable governance & legal content pages
router.put('/:slug', authenticate, requireRoles('super_admin', 'content_editor'), async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });

    let page = await ContentPage.findOne({ slug: req.params.slug });
    if (!page) {
      page = await ContentPage.create({
        slug: req.params.slug,
        title,
        content,
        updatedBy: req.user._id
      });
    } else {
      page.title = title;
      page.content = content;
      page.version += 1;
      page.updatedBy = req.user._id;
      await page.save();
    }

    await recordAudit({
      actor: req.user,
      action: 'CONTENT_PAGE_UPDATED',
      targetType: 'ContentPage',
      targetId: page.slug,
      reason: `Updated "${page.title}" to version ${page.version}`
    });

    res.json({ page });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
