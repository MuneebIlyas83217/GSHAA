export const SELECTION_LIMITS = {
  services: 5,
  industries: 5,
  technologies: 10,
  portfolio: 5
};

export function toSlug(text = '') {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const SERVICE_GROUPS = [
  {
    name: 'Software & App Development',
    items: [
      'Web Development',
      'Mobile App Development',
      'Software Development',
      'E-Commerce & Shopify',
      'Custom ERP & SaaS',
      'AR/VR',
      'Blockchain'
    ]
  },
  {
    name: 'QA & Software Testing',
    items: [
      'Manual & Functional Testing',
      'Test Automation (Web & Mobile)',
      'Performance & Load Testing',
      'Security & Penetration Testing',
      'API & Integration Testing',
      'Usability & Accessibility Testing',
      'QA Consulting & Strategy',
      'Compatibility & Cross-Browser Testing'
    ]
  },
  {
    name: 'AI, Data & Cloud / IT Services',
    items: [
      'AI & Machine Learning',
      'Cloud & DevOps (Managed Services & Consulting)',
      'IT Staff Augmentation',
      'IT Strategy Consulting',
      'Enterprise App Modernization'
    ]
  },
  {
    name: 'Design & Production',
    items: [
      'UI/UX Design',
      'Web Design',
      'Graphic & Digital Design',
      'Logo Design'
    ]
  },
  {
    name: 'Marketing & Growth',
    items: [
      'SEO & Digital Marketing',
      'Social Media Marketing',
      'Content Marketing',
      'Mobile Marketing',
      'Search Marketing'
    ]
  },
  {
    name: 'Advertising & Creative',
    items: [
      'Branding & Creative',
      'Advertising',
      'Video Production',
      'Public Relations',
      'Media Planning & Buying'
    ]
  },
  {
    name: 'Business Services',
    items: [
      'Call Centers & BPO',
      'Accounting',
      'HR Services',
      'Business Consulting',
      'Commercial Real Estate'
    ]
  }
];

export const INDUSTRY_DOMAINS = [
  'E-Commerce & Retail',
  'Hospitality, Food & Restaurants (POS / Delivery)',
  'FinTech, Banking & Payments',
  'Healthcare & MedTech',
  'Education & EdTech',
  'Real Estate & PropTech',
  'Logistics, Supply Chain & Transportation',
  'Manufacturing & Industrial',
  'Travel & Tourism',
  'Media, Entertainment & Gaming',
  'SaaS & Enterprise Software',
  'Government & Public Sector',
  'Automotive',
  'Telecommunications',
  'Non-Profit & NGOs',
  'Energy, Oil & Gas'
];

export const TECHNOLOGY_GROUPS = [
  {
    name: 'Frontend & Web',
    items: [
      'React / Next.js',
      'Angular / Vue.js',
      'HTML5, CSS3 & Tailwind CSS',
      'WordPress / Webflow / Wix / Shopify'
    ]
  },
  {
    name: 'Backend & Languages',
    items: [
      'Node.js / Express',
      'Python (Django / Flask / FastAPI)',
      'PHP (Laravel / CodeIgniter)',
      '.NET / C#',
      'Java / Spring Boot',
      'Go / Ruby on Rails'
    ]
  },
  {
    name: 'Mobile',
    items: [
      'Flutter',
      'React Native',
      'Swift (iOS)',
      'Kotlin / Java (Android)'
    ]
  },
  {
    name: 'Databases & Cloud / DevOps',
    items: [
      'PostgreSQL / MySQL / SQL Server',
      'MongoDB / Firebase Firestore / Redis',
      'AWS / Google Cloud (GCP) / Microsoft Azure',
      'Docker / Kubernetes / Vercel / CI/CD'
    ]
  },
  {
    name: 'QA, Testing & Automation Tools',
    items: [
      'Playwright / Cypress / Selenium',
      'Appium (Mobile Automation)',
      'Postman / REST Assured (API Testing)',
      'JMeter / k6 (Performance & Load)',
      'Jira / TestRail / BrowserStack'
    ]
  },
  {
    name: 'AI & Automation',
    items: [
      'OpenAI / Claude / Gemini APIs',
      'LangChain / Multi-Agent Workflows',
      'n8n / Zapier / Make',
      'TensorFlow / PyTorch'
    ]
  }
];
