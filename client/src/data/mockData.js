export const SERVICE_PARENTS = [
  {
    _id: 'cat-parent-1',
    name: 'Software & App Development',
    slug: 'software-app-development',
    type: 'service',
    description: 'Custom web, mobile, and enterprise software engineering services.',
    order: 1,
    isRetired: false,
  },
  {
    _id: 'cat-parent-2',
    name: 'AI, Data & Cloud',
    slug: 'ai-data-cloud',
    type: 'service',
    description: 'Artificial intelligence, data engineering, and cloud infrastructure.',
    order: 2,
    isRetired: false,
  },
  {
    _id: 'cat-parent-3',
    name: 'Design, QA & Growth',
    slug: 'design-qa-growth',
    type: 'service',
    description: 'Product design, quality assurance, and digital growth services.',
    order: 3,
    isRetired: false,
  },
];

export const SERVICE_CATEGORIES = [
  ...SERVICE_PARENTS,
  { _id: 'cat-web', name: 'Web Development', slug: 'web-development', type: 'service', parentId: 'cat-parent-1', order: 1, isRetired: false },
  { _id: 'cat-mobile', name: 'Mobile App Development', slug: 'mobile-app-development', type: 'service', parentId: 'cat-parent-1', order: 2, isRetired: false },
  { _id: 'cat-ecom', name: 'E-Commerce & Shopify', slug: 'ecommerce-shopify', type: 'service', parentId: 'cat-parent-1', order: 3, isRetired: false },
  { _id: 'cat-erp', name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', type: 'service', parentId: 'cat-parent-1', order: 4, isRetired: false },
  { _id: 'cat-ai', name: 'AI & Machine Learning', slug: 'ai-machine-learning', type: 'service', parentId: 'cat-parent-2', order: 5, isRetired: false },
  { _id: 'cat-cloud', name: 'Cloud & DevOps', slug: 'cloud-devops', type: 'service', parentId: 'cat-parent-2', order: 6, isRetired: false },
  { _id: 'cat-uiux', name: 'UI/UX Design', slug: 'ui-ux-design', type: 'service', parentId: 'cat-parent-3', order: 7, isRetired: false },
  { _id: 'cat-qa', name: 'QA & Software Testing', slug: 'qa-software-testing', type: 'service', parentId: 'cat-parent-3', order: 8, isRetired: false },
  { _id: 'cat-seo', name: 'SEO & Digital Marketing', slug: 'seo-digital-marketing', type: 'service', parentId: 'cat-parent-3', order: 9, isRetired: false },
];

export const PRODUCT_CATEGORIES = [
  { _id: 'pcat-erp', name: 'Business & ERP Software', slug: 'business-erp-software', type: 'product', order: 1, isRetired: false },
  { _id: 'pcat-saas', name: 'SaaS & Productivity', slug: 'saas-productivity', type: 'product', order: 2, isRetired: false },
  { _id: 'pcat-ecom', name: 'E-Commerce & Retail', slug: 'ecommerce-retail', type: 'product', order: 3, isRetired: false },
  { _id: 'pcat-edtech', name: 'EdTech & Healthcare', slug: 'edtech-healthcare', type: 'product', order: 4, isRetired: false },
];

export const TECHNOLOGIES = [
  'React', 'Node.js', 'MongoDB', 'Next.js', 'TypeScript', 'Python', 'Django',
  'Laravel', 'PHP', 'Flutter', 'React Native', 'AWS', 'Docker', 'PostgreSQL',
  'WordPress', 'Shopify', 'Tailwind CSS', 'OpenAI / LLMs',
];

export const INDUSTRIES = [
  'E-Commerce', 'Manufacturing', 'FinTech', 'Healthcare', 'Education',
  'Logistics', 'Real Estate', 'Retail', 'Hospitality', 'Agriculture',
];

export const LOCATIONS = [
  'Satellite Town', 'Model Town', 'Wapda Town', 'Citi Housing',
  'DC Road', 'GT Road', "People's Colony", 'Master City', 'Rahwali',
];

export const INITIAL_COMPANIES = [
  {
    _id: 'comp-chenab',
    name: 'Chenab Codeworks',
    slug: 'chenab-codeworks',
    logoUrl: '',
    tagline: 'Laravel & React engineering studio for SMEs and manufacturers.',
    description: 'Based near GT Road in Gujranwala, Chenab Codeworks builds inventory, accounting, and B2B order portals tailored for Pakistan’s industrial sector.',
    foundingYear: 2019,
    teamSizeBand: '11-50',
    city: 'Gujranwala',
    locations: [{ area: 'GT Road', address: 'Suite 12, IT Plaza, GT Road, Gujranwala', city: 'Gujranwala', isPrimary: true }],
    website: 'https://chenabcodeworks.pk',
    email: 'hello@chenabcodeworks.pk',
    phone: '+92-55-3840500',
    whatsapp: '923001234505',
    languages: ['English', 'Urdu', 'Punjabi'],
    socialLinks: {},
    services: [
      { categoryId: 'cat-erp', name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 60, description: 'Factory & wholesale management suites.' },
      { categoryId: 'cat-web', name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'Laravel and React web apps.' },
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
    createdAt: '2026-01-15T10:00:00.000Z',
  },
  {
    _id: 'comp-digihoods',
    name: 'Digihoods',
    slug: 'digihoods',
    logoUrl: '',
    tagline: 'Digital commerce, mobile apps, and growth-focused web engineering.',
    description: 'Digihoods partners with startups and retail brands across Pakistan, the UK, and the Gulf to build high-converting e-commerce stores, mobile applications, and custom SaaS tools.',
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
      { categoryId: 'cat-ecom', name: 'E-Commerce & Shopify', slug: 'ecommerce-shopify', focusShare: 40, description: 'Custom Shopify Plus and headless commerce.' },
      { categoryId: 'cat-mobile', name: 'Mobile App Development', slug: 'mobile-app-development', focusShare: 35, description: 'Cross-platform Flutter & React Native apps.' },
      { categoryId: 'cat-uiux', name: 'UI/UX Design', slug: 'ui-ux-design', focusShare: 25, description: 'Product discovery and design systems.' },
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
    createdAt: '2026-01-12T10:00:00.000Z',
  },
  {
    _id: 'comp-growmify',
    name: 'Growmify',
    slug: 'growmify',
    logoUrl: '',
    tagline: 'AI-powered web platforms, SaaS products, and modern digital engineering.',
    description: 'Growmify builds intelligent web applications, AI automation workflows, and scalable SaaS products from Gujranwala for global teams.',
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
      { categoryId: 'cat-ai', name: 'AI & Machine Learning', slug: 'ai-machine-learning', focusShare: 40, description: 'LLM integrations, RAG pipelines, and workflow automation.' },
      { categoryId: 'cat-web', name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'MERN & Next.js full-stack applications.' },
      { categoryId: 'cat-seo', name: 'SEO & Digital Marketing', slug: 'seo-digital-marketing', focusShare: 20, description: 'Technical SEO and B2B growth.' },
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
    createdAt: '2026-01-14T10:00:00.000Z',
  },
  {
    _id: 'comp-grwcloud',
    name: 'Gujranwala Cloud Labs',
    slug: 'gujranwala-cloud-labs',
    logoUrl: '',
    tagline: 'Mobile apps and cloud-native backends for fast-growing startups.',
    description: 'A boutique engineering team in People’s Colony helping early-stage founders launch MVPs in Flutter, React Native, and Node.js.',
    foundingYear: 2022,
    teamSizeBand: '1-10',
    city: 'Gujranwala',
    locations: [{ area: "People's Colony", address: "Street 4, People's Colony, Gujranwala", city: 'Gujranwala', isPrimary: true }],
    website: 'https://grwcloudlabs.pk',
    email: 'founders@grwcloudlabs.pk',
    phone: '+92-55-3840600',
    whatsapp: '923001234506',
    languages: ['English', 'Urdu'],
    socialLinks: {},
    services: [
      { categoryId: 'cat-mobile', name: 'Mobile App Development', slug: 'mobile-app-development', focusShare: 65, description: 'iOS and Android apps.' },
      { categoryId: 'cat-cloud', name: 'Cloud & DevOps', slug: 'cloud-devops', focusShare: 35, description: 'Serverless and containerized APIs.' },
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
    createdAt: '2026-01-18T10:00:00.000Z',
  },
  {
    _id: 'comp-kualitysoft',
    name: 'KualitySoft',
    slug: 'kualitysoft',
    logoUrl: '',
    tagline: 'Dedicated QA automation, enterprise web systems, and offshore engineering.',
    description: 'KualitySoft delivers reliable software engineering and independent quality assurance services from Gujranwala, helping international companies ship bug-free releases.',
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
      { categoryId: 'cat-qa', name: 'QA & Software Testing', slug: 'qa-software-testing', focusShare: 50, description: 'Automated E2E, API, and performance testing.' },
      { categoryId: 'cat-web', name: 'Web Development', slug: 'web-development', focusShare: 30, description: 'Enterprise web portals and APIs.' },
      { categoryId: 'cat-erp', name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 20, description: 'Healthcare and B2B SaaS systems.' },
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
    createdAt: '2026-01-11T10:00:00.000Z',
  },
  {
    _id: 'comp-techmentor',
    name: 'Techmentor',
    slug: 'techmentor',
    logoUrl: '',
    tagline: 'Full-stack product engineering & enterprise cloud solutions from Gujranwala.',
    description: 'Techmentor is a Gujranwala-based software house specializing in scalable web platforms, enterprise resource planning, and cloud-native architectures for local and international clients.',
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
      { categoryId: 'cat-web', name: 'Web Development', slug: 'web-development', focusShare: 45, description: 'React, Node.js, and enterprise portals.' },
      { categoryId: 'cat-erp', name: 'Custom ERP & SaaS', slug: 'custom-erp-saas', focusShare: 35, description: 'Manufacturing and supply-chain ERPs.' },
      { categoryId: 'cat-cloud', name: 'Cloud & DevOps', slug: 'cloud-devops', focusShare: 20, description: 'AWS infrastructure and CI/CD pipelines.' },
    ],
    industries: ['Manufacturing', 'Logistics', 'FinTech'],
    clientTypes: ['SME', 'enterprise'],
    technologies: ['React', 'Node.js', 'MongoDB', 'TypeScript', 'AWS', 'Docker'],
    listingStatus: 'approved',
    verificationLevel: 'association_member',
    membershipStatus: 'member',
    membershipFeeStatus: 'paid',
    domainVerified: true,
    eligibilityChecked: true,
    createdAt: '2026-01-10T10:00:00.000Z',
  },
  {
    _id: 'comp-induspixel',
    name: 'Indus Pixel Studio',
    slug: 'indus-pixel-studio',
    logoUrl: '',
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
    socialLinks: {},
    services: [
      { categoryId: 'cat-uiux', name: 'UI/UX Design', slug: 'ui-ux-design', focusShare: 60, description: 'Web & mobile interfaces.' },
      { categoryId: 'cat-web', name: 'Web Development', slug: 'web-development', focusShare: 40, description: 'WordPress and React websites.' },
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
    createdAt: '2026-01-20T10:00:00.000Z',
  },
];

export const INITIAL_PRODUCTS = [
  {
    _id: 'prod-mentorerp',
    companyId: 'comp-techmentor',
    name: 'MentorERP',
    slug: 'mentorerp',
    description: 'Modular manufacturing, inventory, and payroll ERP built for Gujranwala factories and exporters.',
    categoryId: 'pcat-erp',
    categoryName: 'Business & ERP Software',
    pricingModel: 'Subscription',
    demoLink: 'https://techmentor.pk/mentorerp',
  },
  {
    _id: 'prod-hoodcart',
    companyId: 'comp-digihoods',
    name: 'HoodCart POS',
    slug: 'hoodcart-pos',
    description: 'Omnichannel point-of-sale and Shopify inventory sync tool for retail businesses.',
    categoryId: 'pcat-ecom',
    categoryName: 'E-Commerce & Retail',
    pricingModel: 'Freemium',
    demoLink: 'https://digihoods.com/hoodcart',
  },
  {
    _id: 'prod-growflow',
    companyId: 'comp-growmify',
    name: 'GrowFlow AI',
    slug: 'growflow-ai',
    description: 'Customer inquiry triage and automated lead-qualification assistant for B2B teams.',
    categoryId: 'pcat-saas',
    categoryName: 'SaaS & Productivity',
    pricingModel: 'Subscription',
    demoLink: 'https://growmify.com/growflow',
  },
  {
    _id: 'prod-testpulse',
    companyId: 'comp-kualitysoft',
    name: 'TestPulse CI',
    slug: 'testpulse-ci',
    description: 'Lightweight regression test runner dashboard for distributed QA teams.',
    categoryId: 'pcat-saas',
    categoryName: 'SaaS & Productivity',
    pricingModel: 'Freemium',
    demoLink: 'https://kualitysoft.com/testpulse',
  },
  {
    _id: 'prod-khatacloud',
    companyId: 'comp-chenab',
    name: 'KhataCloud',
    slug: 'khatacloud',
    description: 'Urdu & English billing, GST invoicing, and supplier ledger software for SMEs.',
    categoryId: 'pcat-erp',
    categoryName: 'Business & ERP Software',
    pricingModel: 'One-time',
    demoLink: 'https://chenabcodeworks.pk/khatacloud',
  },
];

export const INITIAL_USERS = [
  {
    _id: 'user-admin',
    name: 'GSHA Super Admin',
    email: 'admin@gsha.pk',
    role: 'super_admin',
    affiliatedCompanyIds: [],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-mod',
    name: 'Zain Touqeer (Committee Moderator)',
    email: 'zain@growmify.com',
    role: 'moderator',
    companyId: 'comp-growmify',
    affiliatedCompanyIds: ['comp-growmify'],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-techmentor',
    name: 'Nadeem Munir (Techmentor)',
    email: 'nadeem@techmentor.pk',
    role: 'company_user',
    companyId: 'comp-techmentor',
    affiliatedCompanyIds: ['comp-techmentor'],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-membership',
    name: 'GSHA Membership Officer',
    email: 'membership@gsha.pk',
    role: 'membership_officer',
    affiliatedCompanyIds: [],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-editor',
    name: 'GSHA Content Editor',
    email: 'editor@gsha.pk',
    role: 'content_editor',
    affiliatedCompanyIds: [],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-auditor',
    name: 'GSHA Auditor',
    email: 'auditor@gsha.pk',
    role: 'auditor',
    affiliatedCompanyIds: [],
    shortlist: [],
    emailVerified: true,
  },
  {
    _id: 'user-buyer',
    name: 'Overseas Buyer Demo',
    email: 'buyer@example.com',
    role: 'buyer',
    affiliatedCompanyIds: [],
    shortlist: ['comp-techmentor', 'comp-growmify'],
    emailVerified: true,
  },
];

export const INITIAL_INQUIRIES = [
  {
    _id: 'inq-1',
    companyId: 'comp-techmentor',
    buyerName: 'Sarah Jenkins',
    buyerEmail: 'sarah@ukretail.co.uk',
    buyerPhone: '+44-20-7946-0192',
    buyerCountry: 'United Kingdom',
    preferredContactMethod: 'email',
    subject: 'Custom Inventory & Warehouse Portal',
    message: 'We are looking for a team in Gujranwala to build a B2B warehouse portal integrated with our ERP.',
    status: 'new',
    notes: [],
    createdAt: '2026-01-22T09:00:00.000Z',
  },
  {
    _id: 'inq-2',
    companyId: 'comp-growmify',
    buyerName: 'Omar Al-Mansoor',
    buyerEmail: 'omar@gulfventures.ae',
    buyerPhone: '+971-50-555-0199',
    buyerCountry: 'United Arab Emirates',
    preferredContactMethod: 'whatsapp',
    subject: 'AI Customer Support Dashboard',
    message: 'Interested in building an Arabic/English AI support portal for our logistics clients.',
    status: 'contacted',
    notes: [{ text: 'Sent initial discovery call invite on WhatsApp.', authorName: 'Zain Touqeer', createdAt: '2026-01-23T12:00:00.000Z' }],
    createdAt: '2026-01-22T14:00:00.000Z',
  },
];

export const INITIAL_REPORTS = [
  {
    _id: 'rep-1',
    companyId: 'comp-grwcloud',
    companyName: 'Gujranwala Cloud Labs',
    reporterName: 'Anonymous Visitor',
    reporterEmail: 'checker@example.com',
    reason: 'false_claims',
    details: 'Please verify that the listed office address in Peoples Colony is currently active.',
    status: 'open',
    createdAt: '2026-01-24T11:00:00.000Z',
  },
];

export const INITIAL_CONTENT_PAGES = [
  {
    slug: 'about-us',
    title: 'About GSHA — Gujranwala Software Houses Association',
    version: 1,
    content: `## Who We Are

The **Gujranwala Software Houses Association (GSHA)** is the official industry body representing software houses, SaaS builders, and IT engineering teams based in Gujranwala, Pakistan.

### Our Mission
- **Global Visibility**: Connect Gujranwala's software engineering talent with local and international B2B buyers.
- **Transparent Verification**: Verify real office presence, domain ownership, and business registration so buyers can engage with confidence.
- **Neutral Governance**: Maintain a level playing field with zero paid placement, zero star ratings, and strict conflict-of-interest rules.

### Policies & Governance Rules
- **Verification Levels**: Transparent tiers from Email Verified and Business Verified to Association Member.
- **Eligibility Criteria**: Open to active software and IT firms operating in Gujranwala.
- **Code of Conduct**: Honest representation of capabilities, client confidentiality, and professional inquiry handling.
- **Privacy & Data Protection**: Restricted-access storage for verification documents with a 2-year retention policy and user data export rights.
- **Neutral Ordering & Review Policy**: Alphabetical or neutral random rotation only — no paid rankings or third-party reviews.`,
  },
  {
    slug: 'verification-levels',
    title: 'Verification Levels & Trust Badges',
    version: 1,
    content: `## How GSHA Verification Works

GSHA provides four transparent verification levels so local and international buyers know who they are contacting:

1. **Association Member** — Active, paid member of the Gujranwala Software Houses Association (GSHA) whose business registration, website/email domain, and Gujranwala office eligibility have been verified.
2. **Business Verified** — Software house based in Gujranwala that has submitted valid business registration or tax documents (NTN, SECP, or PSEB) and passed domain ownership verification.
3. **Email Verified** — Company has confirmed ownership of its business email address; business documents are pending or not yet submitted.
4. **Unverified** — Newly registered or imported listing awaiting verification checks.

### Neutral Ordering Promise
**There is no ranking, paid placement, or star rating**. Directory results are ordered alphabetically by default, with an optional neutral random rotation.`,
  },
  {
    slug: 'eligibility',
    title: 'Listing Eligibility Criteria',
    version: 1,
    content: `## Who Can List on Gujranwala Software House Association?

- **Software & IT Focus**: The company must primarily provide software development, IT services, SaaS/software products, UI/UX, QA, or digital engineering.
- **Based in Gujranwala**: The company must maintain an active office or engineering team in Gujranwala, Pakistan.
- **Authentic Identity**: Companies must use a verifiable business email, active website, and accurate contact details.
- **No Paid Placement**: Listings are community-funded with no paid placement.`,
  },
  {
    slug: 'terms',
    title: 'Terms of Use & Listing Rules',
    version: 1,
    content: `## Gujranwala Software House Association Terms of Use

1. **Accuracy of Listings**: Companies are responsible for keeping their services, products, team size, and contact details accurate. Material edits are held for moderator review.
2. **Neutral Governance**: Governance committee members and moderators may never approve, reject, or edit their own company's listing.
3. **Takedown & Appeals**: Any visitor may report a listing for impersonation, false claims, or abuse. Companies may submit an appeal with supporting evidence.`,
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy & Data Protection',
    version: 1,
    content: `## Privacy Policy

- **Data Minimization**: We collect only the information needed to operate the directory and deliver buyer inquiries.
- **Restricted Verification Documents**: Registration and tax documents (NTN/SECP/PSEB) are stored in restricted access storage, visible only to authorized moderators and the submitting company, and subject to a 2-year retention limit.
- **Your Rights**: Registered users and companies may export their data in JSON format or request account deletion at any time from their dashboard.`,
  },
  {
    slug: 'code-of-conduct',
    title: 'Association Code of Conduct',
    version: 1,
    content: `## GSHA Code of Conduct

1. Represent your company's capabilities, team size, and location honestly.
2. Respect intellectual property and client confidentiality.
3. Respond to buyer inquiries professionally and promptly.
4. Never submit false reports against competing software houses.`,
  },
  {
    slug: 'review-policy',
    title: 'Review Policy',
    version: 1,
    content: `## Review Policy

The directory intentionally excludes third-party ratings and paid rankings to ensure fair, neutral onboarding for all Gujranwala software houses.`,
  },
];

export const INITIAL_AUDIT_LOGS = [
  {
    _id: 'log-1',
    actorEmail: 'system',
    actorRole: 'system',
    action: 'PLATFORM_SEEDED',
    targetType: 'System',
    reason: 'Initial directory seed with founding GSHA governance committee companies.',
    createdAt: '2026-01-10T08:00:00.000Z',
  },
];
