import Company from '../models/Company.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { Category, ControlledList } from '../models/Taxonomy.js';
import ContentPage from '../models/ContentPage.js';
import Inquiry from '../models/Inquiry.js';
import Report from '../models/Report.js';
import AuditLog from '../models/AuditLog.js';

export async function seedIfEmpty() {
  const count = await Company.countDocuments();
  if (count > 0) return false;
  await runSeed();
  return true;
}

export async function runSeed() {
  await Promise.all([
    Company.deleteMany({}),
    User.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    ControlledList.deleteMany({}),
    ContentPage.deleteMany({}),
    Inquiry.deleteMany({}),
    Report.deleteMany({})
  ]);

  // 1. Hierarchical Taxonomy (PL-TAX-01)
  const webMobileParent = await Category.create({
    name: 'Software & App Development',
    slug: 'software-app-development',
    type: 'service',
    description: 'Custom web, mobile, and enterprise software engineering services.',
    order: 1
  });
  const aiCloudParent = await Category.create({
    name: 'AI, Data & Cloud',
    slug: 'ai-data-cloud',
    type: 'service',
    description: 'Artificial intelligence, data engineering, and cloud infrastructure.',
    order: 2
  });
  const designGrowthParent = await Category.create({
    name: 'Design, QA & Growth',
    slug: 'design-qa-growth',
    type: 'service',
    description: 'Product design, quality assurance, and digital growth services.',
    order: 3
  });

  const serviceCats = await Category.insertMany([
    { name: 'Web Development', slug: 'web-development', type: 'service', parentId: webMobileParent._id, order: 1 },
    { name: 'Mobile App Development', slug: 'mobile-app-development', type: 'service', parentId: webMobileParent._id, order: 2 },
    { name: 'E-Commerce & Shopify', slug: 'ecommerce-shopify', type: 'service', parentId: webMobileParent._id, order: 3 },
    { name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', type: 'service', parentId: webMobileParent._id, order: 4 },
    { name: 'AI & Machine Learning', slug: 'ai-machine-learning', type: 'service', parentId: aiCloudParent._id, order: 5 },
    { name: 'Cloud & DevOps', slug: 'cloud-devops', type: 'service', parentId: aiCloudParent._id, order: 6 },
    { name: 'UI/UX Design', slug: 'ui-ux-design', type: 'service', parentId: designGrowthParent._id, order: 7 },
    { name: 'QA & Software Testing', slug: 'qa-software-testing', type: 'service', parentId: designGrowthParent._id, order: 8 },
    { name: 'SEO & Digital Marketing', slug: 'seo-digital-marketing', type: 'service', parentId: designGrowthParent._id, order: 9 }
  ]);

  const productCats = await Category.insertMany([
    { name: 'Business & ERP Software', slug: 'business-erp-software', type: 'product', order: 1 },
    { name: 'SaaS & Productivity', slug: 'saas-productivity', type: 'product', order: 2 },
    { name: 'E-Commerce & Retail', slug: 'ecommerce-retail', type: 'product', order: 3 },
    { name: 'EdTech & Healthcare', slug: 'edtech-healthcare', type: 'product', order: 4 }
  ]);

  const catMap = Object.fromEntries(serviceCats.map((c) => [c.slug, c]));
  const prodCatMap = Object.fromEntries(productCats.map((c) => [c.slug, c]));

  // 2. Controlled Lists (PL-TAX-03)
  const techs = [
    'React', 'Node.js', 'MongoDB', 'Next.js', 'TypeScript', 'Python', 'Django',
    'Laravel', 'PHP', 'Flutter', 'React Native', 'AWS', 'Docker', 'PostgreSQL',
    'WordPress', 'Shopify', 'Tailwind CSS', 'OpenAI / LLMs'
  ];
  const industries = [
    'E-Commerce', 'Manufacturing', 'FinTech', 'Healthcare', 'Education',
    'Logistics', 'Real Estate', 'Retail', 'Hospitality', 'Agriculture'
  ];
  const locations = [
    'Satellite Town', 'Model Town', 'Wapda Town', 'Citi Housing',
    'DC Road', 'GT Road', "People's Colony", 'Master City', 'Rahwali'
  ];

  await ControlledList.insertMany([
    ...techs.map((name) => ({ listType: 'technology', name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') })),
    ...industries.map((name) => ({ listType: 'industry', name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') })),
    ...locations.map((name) => ({ listType: 'location', name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-') }))
  ]);

  // 3. Companies (Founding Governance Committee + Gujranwala Software Houses)
  const companiesData = [
    {
      name: 'Techmentor',
      slug: 'techmentor',
      tagline: 'Full-stack product engineering & enterprise cloud solutions from Gujranwala.',
      description:
        'Techmentor is a Gujranwala-based software house specializing in scalable web platforms, enterprise resource planning, and cloud-native architectures for local and international clients.',
      foundingYear: 2016,
      teamSizeBand: '51-200',
      city: 'Gujranwala',
      locations: [{ area: 'Satellite Town', address: 'Block B, Satellite Town, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://techmentor.pk',
      email: 'contact@techmentor.pk',
      phone: '+92-55-3840100',
      whatsapp: '923001234501',
      languages: ['English', 'Urdu', 'Punjabi'],
      socialLinks: { linkedin: 'https://linkedin.com', github: 'https://github.com' },
      services: [
        { categoryId: catMap['web-development']._id, name: 'Web Development', slug: 'web-development', focusShare: 45, description: 'React, Node.js, and enterprise portals.' },
        { categoryId: catMap['custom-erp-saas']._id, name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 35, description: 'Manufacturing and supply-chain ERPs.' },
        { categoryId: catMap['cloud-devops']._id, name: 'Cloud & DevOps', slug: 'cloud-devops', focusShare: 20, description: 'AWS infrastructure and CI/CD pipelines.' }
      ],
      industries: ['Manufacturing', 'Logistics', 'FinTech'],
      clientTypes: ['SME', 'enterprise'],
      technologies: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'AWS', 'Docker'],
      teamMembers: [
        { firstName: 'Nadeem', lastName: 'Munir', role: 'Founder & CEO', bio: 'Leads product engineering and client delivery.', featured: true },
        { firstName: 'Ayesha', lastName: 'Khan', role: 'QA Lead', bio: 'Owns quality strategy across web and ERP projects.', featured: false }
      ],
      listingStatus: 'approved',
      verificationLevel: 'association_member',
      membershipStatus: 'member',
      membershipFeeStatus: 'paid',
      domainVerified: true,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Digihoods',
      slug: 'digihoods',
      tagline: 'Digital commerce, mobile apps, and growth-focused web engineering.',
      description:
        'Digihoods partners with startups and retail brands across Pakistan, the UK, and the Gulf to build high-converting e-commerce stores, mobile applications, and custom SaaS tools.',
      foundingYear: 2018,
      teamSizeBand: '11-50',
      city: 'Gujranwala',
      locations: [{ area: 'Model Town', address: 'Main Boulevard, Model Town, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://digihoods.com',
      email: 'hello@digihoods.com',
      phone: '+92-55-3840200',
      whatsapp: '923001234502',
      languages: ['English', 'Urdu'],
      socialLinks: { linkedin: 'https://linkedin.com', facebook: 'https://facebook.com' },
      services: [
        { categoryId: catMap['ecommerce-shopify']._id, name: 'E-Commerce & Shopify', slug: 'ecommerce-shopify', focusShare: 40, description: 'Custom Shopify Plus and headless commerce.' },
        { categoryId: catMap['mobile-app-development']._id, name: 'Mobile App Development', slug: 'mobile-app-development', focusShare: 35, description: 'Cross-platform Flutter & React Native apps.' },
        { categoryId: catMap['ui-ux-design']._id, name: 'UI/UX Design', slug: 'ui-ux-design', focusShare: 25, description: 'Product discovery and design systems.' }
      ],
      industries: ['E-Commerce', 'Retail', 'Real Estate'],
      clientTypes: ['startup', 'SME'],
      technologies: ['Shopify', 'React', 'Flutter', 'Next.js', 'Tailwind CSS'],
      listingStatus: 'approved',
      verificationLevel: 'association_member',
      membershipStatus: 'member',
      membershipFeeStatus: 'paid',
      domainVerified: true,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Growmify',
      slug: 'growmify',
      tagline: 'AI-powered web platforms, SaaS products, and modern digital engineering.',
      description:
        'Growmify builds intelligent web applications, AI automation workflows, and scalable SaaS products from Gujranwala for global teams.',
      foundingYear: 2020,
      teamSizeBand: '11-50',
      city: 'Gujranwala',
      locations: [{ area: 'Wapda Town', address: 'Phase 1, Wapda Town, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://growmify.com',
      email: 'team@growmify.com',
      phone: '+92-55-3840300',
      whatsapp: '923001234503',
      languages: ['English', 'Urdu'],
      socialLinks: { linkedin: 'https://linkedin.com', github: 'https://github.com' },
      services: [
        { categoryId: catMap['ai-machine-learning']._id, name: 'AI & Machine Learning', slug: 'ai-machine-learning', focusShare: 40, description: 'LLM integrations, RAG pipelines, and workflow automation.' },
        { categoryId: catMap['web-development']._id, name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'MERN & Next.js full-stack applications.' },
        { categoryId: catMap['seo-digital-marketing']._id, name: 'SEO & Digital Marketing', slug: 'seo-digital-marketing', focusShare: 20, description: 'Technical SEO and B2B growth.' }
      ],
      industries: ['FinTech', 'Education', 'E-Commerce'],
      clientTypes: ['startup', 'SME', 'enterprise'],
      technologies: ['React', 'Node.js', 'MongoDB', 'Next.js', 'Python', 'OpenAI / LLMs'],
      listingStatus: 'approved',
      verificationLevel: 'association_member',
      membershipStatus: 'member',
      membershipFeeStatus: 'paid',
      domainVerified: true,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'KualitySoft',
      slug: 'kualitysoft',
      tagline: 'Dedicated QA automation, enterprise web systems, and offshore engineering.',
      description:
        'KualitySoft delivers reliable software engineering and independent quality assurance services from Gujranwala, helping international companies ship bug-free releases.',
      foundingYear: 2015,
      teamSizeBand: '51-200',
      city: 'Gujranwala',
      locations: [{ area: 'Citi Housing', address: 'Commercial Zone, Citi Housing, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://kualitysoft.com',
      email: 'info@kualitysoft.com',
      phone: '+92-55-3840400',
      whatsapp: '923001234504',
      languages: ['English', 'Urdu'],
      socialLinks: { linkedin: 'https://linkedin.com', twitter: 'https://x.com' },
      services: [
        { categoryId: catMap['qa-software-testing']._id, name: 'QA & Software Testing', slug: 'qa-software-testing', focusShare: 50, description: 'Automated E2E, API, and performance testing.' },
        { categoryId: catMap['web-development']._id, name: 'Web Development', slug: 'web-development', focusShare: 30, description: 'Enterprise web portals and APIs.' },
        { categoryId: catMap['custom-erp-saas']._id, name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 20, description: 'Healthcare and B2B SaaS systems.' }
      ],
      industries: ['Healthcare', 'FinTech', 'Logistics'],
      clientTypes: ['SME', 'enterprise', 'government'],
      technologies: ['TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'React'],
      listingStatus: 'approved',
      verificationLevel: 'association_member',
      membershipStatus: 'member',
      membershipFeeStatus: 'paid',
      domainVerified: true,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Chenab Codeworks',
      slug: 'chenab-codeworks',
      tagline: 'Laravel & React engineering studio for SMEs and manufacturers.',
      description:
        'Based near GT Road in Gujranwala, Chenab Codeworks builds inventory, accounting, and B2B order portals tailored for Pakistan’s industrial sector.',
      foundingYear: 2019,
      teamSizeBand: '11-50',
      city: 'Gujranwala',
      locations: [{ area: 'GT Road', address: 'Suite 12, IT Plaza, GT Road, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://chenabcodeworks.pk',
      email: 'hello@chenabcodeworks.pk',
      phone: '+92-55-3840500',
      whatsapp: '923001234505',
      languages: ['English', 'Urdu', 'Punjabi'],
      services: [
        { categoryId: catMap['custom-erp-saas']._id, name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 60, description: 'Factory & wholesale management suites.' },
        { categoryId: catMap['web-development']._id, name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'Laravel and React web apps.' }
      ],
      industries: ['Manufacturing', 'Agriculture', 'Retail'],
      clientTypes: ['SME'],
      technologies: ['Laravel', 'PHP', 'React', 'PostgreSQL', 'Tailwind CSS'],
      listingStatus: 'approved',
      verificationLevel: 'business_verified',
      membershipStatus: 'non_member',
      membershipFeeStatus: 'na',
      domainVerified: true,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Gujranwala Cloud Labs',
      slug: 'gujranwala-cloud-labs',
      tagline: 'Mobile apps and cloud-native backends for fast-growing startups.',
      description:
        'A boutique engineering team in People’s Colony helping early-stage founders launch MVPs in Flutter, React Native, and Node.js.',
      foundingYear: 2022,
      teamSizeBand: '1-10',
      city: 'Gujranwala',
      locations: [{ area: "People's Colony", address: "Street 4, People's Colony, Gujranwala", city: 'Gujranwala', isPrimary: true }],
      website: 'https://grwcloudlabs.pk',
      email: 'founders@grwcloudlabs.pk',
      phone: '+92-55-3840600',
      whatsapp: '923001234506',
      languages: ['English', 'Urdu'],
      services: [
        { categoryId: catMap['mobile-app-development']._id, name: 'Mobile App Development', slug: 'mobile-app-development', focusShare: 65, description: 'iOS and Android apps.' },
        { categoryId: catMap['cloud-devops']._id, name: 'Cloud & DevOps', slug: 'cloud-devops', focusShare: 35, description: 'Serverless and containerized APIs.' }
      ],
      industries: ['Education', 'Hospitality', 'Healthcare'],
      clientTypes: ['startup'],
      technologies: ['Flutter', 'React Native', 'Node.js', 'MongoDB', 'AWS'],
      listingStatus: 'approved',
      verificationLevel: 'email_verified',
      membershipStatus: 'non_member',
      membershipFeeStatus: 'na',
      domainVerified: false,
      eligibilityChecked: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Indus Pixel Studio',
      slug: 'indus-pixel-studio',
      tagline: 'UI/UX design, WordPress, and front-end engineering.',
      description: 'Pending approval demo listing — awaiting moderator review in the GSHA queue.',
      foundingYear: 2024,
      teamSizeBand: '1-10',
      city: 'Gujranwala',
      locations: [{ area: 'DC Road', address: 'Office 8, DC Road, Gujranwala', city: 'Gujranwala', isPrimary: true }],
      website: 'https://induspixel.pk',
      email: 'contact@induspixel.pk',
      phone: '+92-55-3840700',
      languages: ['English', 'Urdu'],
      services: [
        { categoryId: catMap['ui-ux-design']._id, name: 'UI/UX Design', slug: 'ui-ux-design', focusShare: 60, description: 'Web & mobile interfaces.' },
        { categoryId: catMap['web-development']._id, name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'WordPress and React websites.' }
      ],
      industries: ['Real Estate', 'Retail'],
      clientTypes: ['startup', 'SME'],
      technologies: ['WordPress', 'React', 'Tailwind CSS'],
      listingStatus: 'pending_review',
      verificationLevel: 'email_verified',
      membershipStatus: 'non_member',
      membershipFeeStatus: 'na',
      domainVerified: false,
      eligibilityChecked: false,
      consentGiven: true,
      consentAt: new Date()
    }
  ];

  const companies = await Company.insertMany(companiesData);
  const compBySlug = Object.fromEntries(companies.map((c) => [c.slug, c]));

  // 4. Products (PL-PRO-03)
  await Product.insertMany([
    {
      companyId: compBySlug['techmentor']._id,
      name: 'MentorERP',
      slug: 'mentorerp',
      description: 'Modular manufacturing, inventory, and payroll ERP built for Gujranwala factories and exporters.',
      categoryId: prodCatMap['business-erp-software']._id,
      categoryName: 'Business & ERP Software',
      pricingModel: 'Subscription',
      demoLink: 'https://techmentor.pk/mentorerp'
    },
    {
      companyId: compBySlug['digihoods']._id,
      name: 'HoodCart POS',
      slug: 'hoodcart-pos',
      description: 'Omnichannel point-of-sale and Shopify inventory sync tool for retail businesses.',
      categoryId: prodCatMap['ecommerce-retail']._id,
      categoryName: 'E-Commerce & Retail',
      pricingModel: 'Freemium',
      demoLink: 'https://digihoods.com/hoodcart'
    },
    {
      companyId: compBySlug['growmify']._id,
      name: 'GrowFlow AI',
      slug: 'growflow-ai',
      description: 'Customer inquiry triage and automated lead-qualification assistant for B2B teams.',
      categoryId: prodCatMap['saas-productivity']._id,
      categoryName: 'SaaS & Productivity',
      pricingModel: 'Subscription',
      demoLink: 'https://growmify.com/growflow'
    },
    {
      companyId: compBySlug['kualitysoft']._id,
      name: 'TestPulse CI',
      slug: 'testpulse-ci',
      description: 'Lightweight regression test runner dashboard for distributed QA teams.',
      categoryId: prodCatMap['saas-productivity']._id,
      categoryName: 'SaaS & Productivity',
      pricingModel: 'Freemium',
      demoLink: 'https://kualitysoft.com/testpulse'
    },
    {
      companyId: compBySlug['chenab-codeworks']._id,
      name: 'KhataCloud',
      slug: 'khatacloud',
      description: 'Urdu & English billing, GST invoicing, and supplier ledger software for SMEs.',
      categoryId: prodCatMap['business-erp-software']._id,
      categoryName: 'Business & ERP Software',
      pricingModel: 'One-time',
      demoLink: 'https://chenabcodeworks.pk/khatacloud'
    }
  ]);

  // 5. Users across all GSHA roles (Section 3 & PL-ADM-01)
  const passwordHash = await User.hashPassword('Gsha@2026');
  const users = await User.insertMany([
    {
      name: 'GSHA Super Admin',
      email: 'admin@gsha.pk',
      passwordHash,
      role: 'super_admin',
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Zain Touqeer (Committee Moderator)',
      email: 'zain@growmify.com',
      passwordHash,
      role: 'moderator',
      companyId: compBySlug['growmify']._id,
      affiliatedCompanyIds: [compBySlug['growmify']._id],
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Nadeem Munir (Techmentor)',
      email: 'nadeem@techmentor.pk',
      passwordHash,
      role: 'company_user',
      companyId: compBySlug['techmentor']._id,
      affiliatedCompanyIds: [compBySlug['techmentor']._id],
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'GSHA Membership Officer',
      email: 'membership@gsha.pk',
      passwordHash,
      role: 'membership_officer',
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'GSHA Content Editor',
      email: 'editor@gsha.pk',
      passwordHash,
      role: 'content_editor',
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'GSHA Auditor',
      email: 'auditor@gsha.pk',
      passwordHash,
      role: 'auditor',
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    },
    {
      name: 'Overseas Buyer Demo',
      email: 'buyer@example.com',
      passwordHash,
      role: 'buyer',
      shortlist: [compBySlug['techmentor']._id, compBySlug['growmify']._id],
      emailVerified: true,
      consentGiven: true,
      consentAt: new Date()
    }
  ]);

  // Link owners to companies
  await Company.findByIdAndUpdate(compBySlug['growmify']._id, { ownerUserId: users[1]._id });
  await Company.findByIdAndUpdate(compBySlug['techmentor']._id, { ownerUserId: users[2]._id });

  // 6. Sample Inquiries (PL-LEAD-01 to 03)
  await Inquiry.insertMany([
    {
      companyId: compBySlug['techmentor']._id,
      buyerName: 'Sarah Jenkins',
      buyerEmail: 'sarah@ukretail.co.uk',
      buyerPhone: '+44-20-7946-0192',
      buyerCountry: 'United Kingdom',
      preferredContactMethod: 'email',
      subject: 'Custom Inventory & Warehouse Portal',
      message: 'We are looking for a team in Gujranwala to build a B2B warehouse portal integrated with our ERP.',
      emailVerified: true,
      status: 'new',
      consentGiven: true
    },
    {
      companyId: compBySlug['growmify']._id,
      buyerName: 'Omar Al-Mansoor',
      buyerEmail: 'omar@gulfventures.ae',
      buyerPhone: '+971-50-555-0199',
      buyerCountry: 'United Arab Emirates',
      preferredContactMethod: 'whatsapp',
      subject: 'AI Customer Support Dashboard',
      message: 'Interested in building an Arabic/English AI support portal for our logistics clients.',
      emailVerified: true,
      status: 'contacted',
      notes: [{ text: 'Sent initial discovery call invite on WhatsApp.', authorName: 'Zain Touqeer' }],
      consentGiven: true
    }
  ]);

  // 7. Sample Report (PL-VER-07)
  await Report.create({
    companyId: compBySlug['gujranwala-cloud-labs']._id,
    reporterName: 'Anonymous Visitor',
    reporterEmail: 'checker@example.com',
    reason: 'false_claims',
    details: 'Please verify that the listed office address in Peoples Colony is currently active.',
    status: 'open'
  });

  // 8. Editable Governance & Legal Content Pages (PL-ADM-05, PL-VER-05, PL-PRV-03)
  await ContentPage.insertMany([
    {
      slug: 'verification-levels',
      title: 'Verification Levels & Trust Badges',
      content: `## How GSHA Verification Works

GSHA provides four transparent verification levels so local and international buyers know who they are contacting:

1. **Association Member** — Active, paid member of the Gujranwala Software Houses Association (GSHA) whose business registration, website/email domain, and Gujranwala office eligibility have been verified.
2. **Business Verified** — Software house based in Gujranwala that has submitted valid business registration or tax documents (NTN, SECP, or PSEB) and passed domain ownership verification.
3. **Email Verified** — Company has confirmed ownership of its business email address; business documents are pending or not yet submitted.
4. **Unverified** — Newly registered or imported listing awaiting verification checks.

### Neutral Ordering Promise
**There is no ranking, paid placement, or star rating**. Directory results are ordered alphabetically by default, with an optional neutral random rotation.`
    },
    {
      slug: 'eligibility',
      title: 'Listing Eligibility Criteria',
      content: `## Who Can List on GSHA Directory?

- **Software & IT Focus**: The company must primarily provide software development, IT services, SaaS/software products, UI/UX, QA, or digital engineering.
- **Based in Gujranwala**: The company must maintain an active office or engineering team in Gujranwala, Pakistan.
- **Authentic Identity**: Companies must use a verifiable business email, active website, and accurate contact details.
- **No Paid Placement**: Listings are community-funded with no paid placement.`
    },
    {
      slug: 'terms',
      title: 'Terms of Use & Listing Rules',
      content: `## GSHA Directory Terms of Use

1. **Accuracy of Listings**: Companies are responsible for keeping their services, products, team size, and contact details accurate. Material edits are held for moderator review.
2. **Neutral Governance**: Governance committee members and moderators may never approve, reject, or edit their own company's listing.
3. **Takedown & Appeals**: Any visitor may report a listing for impersonation, false claims, or abuse. Companies may submit an appeal with supporting evidence.`
    },
    {
      slug: 'privacy',
      title: 'Privacy Policy & Data Protection',
      content: `## Privacy Policy

- **Data Minimization**: We collect only the information needed to operate the directory and deliver buyer inquiries.
- **Restricted Verification Documents**: Registration and tax documents (NTN/SECP/PSEB) are stored in restricted access storage, visible only to authorized moderators and the submitting company, and subject to a 2-year retention limit.
- **Your Rights**: Registered users and companies may export their data in JSON format or request account deletion at any time from their dashboard.`
    },
    {
      slug: 'code-of-conduct',
      title: 'Association Code of Conduct',
      content: `## GSHA Code of Conduct

1. Represent your company's capabilities, team size, and location honestly.
2. Respect intellectual property and client confidentiality.
3. Respond to buyer inquiries professionally and promptly.
4. Never submit false reports against competing software houses.`
    },
    {
      slug: 'review-policy',
      title: 'Review Policy',
      content: `## Review Policy

The directory intentionally excludes third-party ratings and paid rankings to ensure fair, neutral onboarding for all Gujranwala software houses.`
    }
  ]);

  // 9. Initial Audit Log
  await AuditLog.create({
    actorEmail: 'system',
    actorRole: 'system',
    action: 'PLATFORM_SEEDED',
    targetType: 'System',
    reason: 'Initial directory seed with founding GSHA governance committee companies.'
  });
}
