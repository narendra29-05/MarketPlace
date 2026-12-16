// Catalog seed data: fictional vendors, categories and products (all names invented).
// Pure data — logic lives in generate.mjs.

export const groups = ['Sales & Marketing', 'Finance', 'People', 'Operations', 'Customer', 'IT & Security'];

// fg = feature groups [groupName, [features...]]; entity = main record type used in UI mockups.
export const categories = [
  { slug: 'crm', name: 'CRM', group: 0, icon: 'users', entity: 'Deals', desc: 'Customer relationship management software', narr: 'keeps every lead, conversation and follow-up in one pipeline so small sales teams stop losing deals to forgotten calls',
    fg: [['Sales Pipeline', ['Visual deal pipeline', 'Lead scoring', 'Contact & company records', 'Quote generation', 'Sales forecasting', 'Territory management']], ['Engagement', ['Email sync', 'WhatsApp messaging', 'Call logging', 'Task reminders', 'Meeting scheduler']], ['Admin & Reports', ['Custom fields', 'Role-based access', 'Sales dashboards', 'Data import / export', 'Mobile app']]] },
  { slug: 'marketing-automation', name: 'Marketing Automation', group: 0, icon: 'megaphone', entity: 'Campaigns', desc: 'Campaigns, email marketing and lead nurturing', narr: 'automates multi-channel campaigns and nurturing journeys so marketing can run lean and still prove pipeline impact',
    fg: [['Campaigns', ['Drag-and-drop journey builder', 'Landing page builder', 'A/B testing', 'Lead capture forms', 'SMS & WhatsApp campaigns', 'Event-based triggers']], ['Lead Management', ['Lead scoring', 'Progressive profiling', 'CRM sync', 'Segmentation', 'Lead routing']], ['Analytics', ['Attribution reports', 'Campaign ROI dashboard', 'Funnel analytics', 'UTM tracking']]] },
  { slug: 'email-marketing', name: 'Email Marketing', group: 0, icon: 'mail', entity: 'Newsletters', desc: 'Newsletters, bulk email and subscriber management', narr: 'makes it simple to design, send and measure newsletters and bulk email with strong deliverability on Indian ISPs',
    fg: [['Create', ['Drag-and-drop email editor', 'Ready-made templates', 'Dynamic content blocks', 'Product feed embeds', 'Regional language support']], ['Send & Deliver', ['Scheduled sends', 'Dedicated IP option', 'Spam score check', 'Bounce handling', 'Send-time optimisation']], ['Audience & Insights', ['Subscriber segmentation', 'Signup forms', 'Open & click tracking', 'Autoresponders', 'Engagement reports']]] },
  { slug: 'social-media', name: 'Social Media', group: 0, icon: 'share-2', entity: 'Posts', desc: 'Scheduling, publishing and social analytics', narr: 'lets brands plan, publish and analyse content across social channels from a single calendar',
    fg: [['Publishing', ['Content calendar', 'Bulk scheduling', 'Multi-account publishing', 'Approval workflow', 'Hashtag suggestions']], ['Engage', ['Unified social inbox', 'Comment moderation', 'Mention monitoring', 'Saved replies']], ['Analytics', ['Performance reports', 'Competitor benchmarking', 'Best-time-to-post insights', 'Exportable PDF reports']]] },
  { slug: 'accounting', name: 'Accounting', group: 1, icon: 'calculator', entity: 'Transactions', desc: 'Bookkeeping, invoicing and financial reporting', narr: 'automates bookkeeping, GST filing and month-end close so finance teams spend time on decisions, not data entry',
    fg: [['Bookkeeping', ['Double-entry ledger', 'Bank feed reconciliation', 'Multi-currency books', 'Chart of accounts templates', 'Fixed asset register', 'Audit trail']], ['Tax & Compliance', ['GST returns (GSTR-1, 3B)', 'E-invoicing & e-way bills', 'TDS tracking', 'Tally data import']], ['Reports', ['Balance sheet & P&L', 'Cash flow statements', 'Accountant access', 'Budgeting', 'Multi-branch consolidation']]] },
  { slug: 'billing-invoicing', name: 'Billing & Invoicing', group: 1, icon: 'receipt', entity: 'Invoices', desc: 'Invoices, subscriptions and payment collection', narr: 'creates GST-compliant invoices, recurring bills and payment links so cash arrives faster',
    fg: [['Invoicing', ['GST-ready invoice templates', 'Recurring invoices', 'Proforma & quotes', 'Credit notes', 'Multi-currency invoices', 'Custom branding']], ['Payments', ['UPI & card payment links', 'Auto payment reminders', 'Partial payments', 'Payment gateway sync']], ['Insights', ['Receivables ageing', 'Revenue dashboard', 'Customer statements', 'Tax summary reports']]] },
  { slug: 'payroll', name: 'Payroll', group: 1, icon: 'wallet', entity: 'Pay Runs', desc: 'Salary processing, statutory compliance and payslips', narr: 'runs accurate payroll with PF, ESI, PT and TDS handled automatically each month',
    fg: [['Payroll Processing', ['One-click pay runs', 'Salary structure builder', 'Arrears & bonuses', 'Loan & advance tracking', 'Full & final settlement', 'Bank transfer files']], ['Statutory', ['PF & ESI filing', 'Professional tax', 'TDS & Form 16', 'Labour welfare fund']], ['Employee Experience', ['Payslip portal', 'Investment declarations', 'Reimbursement claims', 'Mobile app']]] },
  { slug: 'expense-management', name: 'Expense Management', group: 1, icon: 'credit-card', entity: 'Expenses', desc: 'Expense claims, approvals and corporate spend', narr: 'replaces spreadsheets and paper bills with receipt capture, policy checks and fast reimbursements',
    fg: [['Capture', ['Receipt OCR', 'Mileage tracking', 'Email-in receipts', 'Corporate card feeds', 'Per-diem rules']], ['Control', ['Policy engine', 'Multi-level approvals', 'Budget limits', 'Duplicate detection']], ['Finance', ['Accounting sync', 'Reimbursement payouts', 'Spend analytics', 'GST input credit capture']]] },
  { slug: 'hr', name: 'HR', group: 2, icon: 'user-check', entity: 'Employees', desc: 'Human resources, payroll and talent management', narr: 'brings employee records, leave, onboarding and performance into one HR system of record',
    fg: [['Core HR', ['Employee database', 'Org chart', 'Document vault', 'Onboarding checklists', 'Exit management', 'Custom workflows']], ['Time & Leave', ['Leave management', 'Holiday calendars', 'Shift scheduling', 'Attendance sync']], ['Talent', ['Performance reviews', 'Goal tracking (OKRs)', 'Training records', 'Employee surveys', 'Self-service portal']]] },
  { slug: 'recruiting', name: 'Recruiting', group: 2, icon: 'briefcase', entity: 'Candidates', desc: 'Applicant tracking and hiring pipelines', narr: 'helps hiring teams source, screen and close candidates faster with a structured pipeline',
    fg: [['Sourcing', ['Multi-job-board posting', 'Careers page builder', 'Resume parsing', 'Referral tracking', 'Talent pool']], ['Pipeline', ['Kanban hiring pipeline', 'Interview scheduling', 'Scorecards', 'Email templates', 'Collaborative notes']], ['Closing', ['Offer letter generation', 'Background check integrations', 'Hiring analytics', 'Onboarding handoff']]] },
  { slug: 'attendance', name: 'Attendance', group: 2, icon: 'clock', entity: 'Attendance', desc: 'Time tracking, shifts and biometric attendance', narr: 'tracks who is in, on shift and on leave across offices, plants and remote teams',
    fg: [['Capture', ['Mobile GPS check-in', 'Biometric device support', 'Selfie attendance', 'Geo-fencing', 'Web clock-in']], ['Rules', ['Shift rosters', 'Overtime rules', 'Late-mark policies', 'Leave integration']], ['Reports', ['Daily attendance report', 'Payroll export', 'Muster roll', 'Manager approvals']]] },
  { slug: 'project-management', name: 'Project Management', group: 3, icon: 'kanban', entity: 'Tasks', desc: 'Planning, tracking and collaboration tools', narr: 'gives teams a shared plan, clear owners and honest status so projects ship on time',
    fg: [['Planning', ['Kanban boards', 'Gantt charts', 'Sprint planning', 'Task dependencies', 'Milestones', 'Templates']], ['Collaboration', ['Comments & mentions', 'File sharing', 'Team chat', 'Guest access']], ['Tracking', ['Time tracking', 'Workload view', 'Custom dashboards', 'Automation rules', 'Timesheet export']]] },
  { slug: 'inventory', name: 'Inventory', group: 3, icon: 'package', entity: 'Stock Items', desc: 'Stock, warehouse and order management', narr: 'tracks stock across godowns and channels so businesses stop over-buying and stop stocking out',
    fg: [['Stock Control', ['Multi-warehouse stock', 'Batch & serial tracking', 'Reorder alerts', 'Barcode scanning', 'Stock transfers', 'Expiry tracking']], ['Orders', ['Purchase orders', 'Sales orders', 'Marketplace order sync', 'Drop-shipping']], ['Reports', ['Stock valuation', 'Fast & slow movers', 'GST-ready bills', 'Accounting sync']]] },
  { slug: 'erp', name: 'ERP', group: 3, icon: 'factory', entity: 'Work Orders', desc: 'Integrated finance, supply chain and manufacturing', narr: 'joins finance, purchasing, production and sales on one database for growing manufacturers and distributors',
    fg: [['Finance & Sales', ['General ledger', 'Sales & distribution', 'Accounts payable / receivable', 'GST compliance', 'Multi-entity']], ['Supply Chain', ['Procurement', 'Inventory & warehouse', 'Vendor management', 'Demand planning']], ['Manufacturing', ['Bill of materials', 'Production planning', 'Shop-floor tracking', 'Quality inspection', 'Job costing']]] },
  { slug: 'field-service', name: 'Field Service', group: 3, icon: 'wrench', entity: 'Jobs', desc: 'Dispatch, scheduling and technician management', narr: 'dispatches technicians, tracks jobs live and captures sign-off and invoices on the spot',
    fg: [['Dispatch', ['Drag-and-drop scheduler', 'Route optimisation', 'Live technician tracking', 'Skill-based assignment', 'Recurring jobs']], ['In the Field', ['Offline mobile app', 'Job checklists', 'Photo capture', 'Customer e-signature']], ['Back Office', ['On-site invoicing', 'AMC & contract tracking', 'Spare parts usage', 'Customer portal']]] },
  { slug: 'help-desk', name: 'Help Desk', group: 4, icon: 'headphones', entity: 'Tickets', desc: 'Customer support and ticketing systems', narr: 'turns scattered emails and calls into a managed queue with SLAs, so every customer gets a timely answer',
    fg: [['Ticketing', ['Multi-channel inbox', 'Ticket routing rules', 'SLA management', 'Canned responses', 'Merge & split tickets', 'Internal notes']], ['Self-Service', ['Knowledge base', 'Customer portal', 'Community forums', 'Chatbot deflection']], ['Insights', ['CSAT surveys', 'Agent performance reports', 'Ticket tagging', 'Custom dashboards', 'WhatsApp support']]] },
  { slug: 'live-chat', name: 'Live Chat', group: 4, icon: 'message-circle', entity: 'Conversations', desc: 'Website chat, chatbots and messaging', narr: 'puts a real conversation on the website so visitors get answers while they are still deciding',
    fg: [['Chat', ['Website chat widget', 'WhatsApp & Instagram channels', 'Canned replies', 'File sharing', 'Typing preview']], ['Automation', ['Chatbot builder', 'Proactive triggers', 'Lead capture forms', 'Business-hours routing']], ['Team', ['Shared inbox', 'Agent assignment', 'Chat transcripts', 'Visitor analytics', 'CRM sync']]] },
  { slug: 'survey', name: 'Survey', group: 4, icon: 'clipboard-list', entity: 'Surveys', desc: 'Surveys, polls and feedback collection', narr: 'collects customer and employee feedback in minutes and turns the answers into charts leaders can act on',
    fg: [['Build', ['Drag-and-drop survey builder', 'Skip logic', 'Question library', 'Multilingual surveys', 'Custom themes']], ['Distribute', ['Email & WhatsApp distribution', 'QR code surveys', 'Embedded forms', 'Offline data capture']], ['Analyse', ['Real-time results', 'NPS & CSAT templates', 'Cross-tab analysis', 'Export to Excel', 'Text sentiment']]] },
  { slug: 'antivirus', name: 'Antivirus', group: 5, icon: 'shield', entity: 'Endpoints', desc: 'Endpoint protection and malware defence', narr: 'protects laptops and servers against ransomware and phishing with a lightweight agent and central console',
    fg: [['Protection', ['Real-time malware scanning', 'Ransomware rollback', 'Web & phishing protection', 'Firewall management', 'USB device control']], ['Management', ['Central cloud console', 'Policy deployment', 'Patch management', 'Remote scan & isolate']], ['Visibility', ['Threat reports', 'Asset inventory', 'Email alerts', 'Compliance reports']]] },
  { slug: 'backup', name: 'Backup', group: 5, icon: 'hard-drive', entity: 'Backup Jobs', desc: 'Data backup and disaster recovery', narr: 'backs up servers, laptops and cloud mailboxes on a schedule and restores them quickly when something breaks',
    fg: [['Backup', ['Scheduled automatic backups', 'Incremental backups', 'Server & VM backup', 'Cloud mailbox backup', 'Database backup']], ['Recovery', ['Point-in-time restore', 'Bare-metal recovery', 'File-level restore', 'Instant VM boot']], ['Security', ['AES-256 encryption', 'Immutable copies', 'India data residency', 'Backup health alerts']]] },
  { slug: 'password-manager', name: 'Password Manager', group: 5, icon: 'key', entity: 'Vaults', desc: 'Team password vaults and access management', narr: 'stores and shares team credentials safely so nobody pastes passwords into chat again',
    fg: [['Vault', ['Encrypted team vaults', 'Secure password sharing', 'Browser autofill', 'Password generator', 'Secure notes']], ['Access Control', ['Role-based access', 'SSO / SAML', 'Two-factor authentication', 'Emergency access']], ['Monitoring', ['Breach alerts', 'Password health report', 'Audit logs', 'Offboarding revocation']]] },
  { slug: 'remote-desktop', name: 'Remote Desktop', group: 5, icon: 'monitor', entity: 'Sessions', desc: 'Remote access and IT support tools', narr: 'connects support teams and employees to any machine securely, even on slow Indian broadband',
    fg: [['Connect', ['Unattended access', 'Cross-platform clients', 'File transfer', 'Multi-monitor support', 'Wake-on-LAN']], ['Support', ['Quick-support session codes', 'Session recording', 'Chat during session', 'Custom branding']], ['Security', ['End-to-end encryption', 'Two-factor login', 'Access permissions', 'Audit logs', 'IP allow-listing']]] },
  { slug: 'video-conferencing', name: 'Video Conferencing', group: 5, icon: 'video', entity: 'Meetings', desc: 'Video meetings and webinars', narr: 'delivers reliable HD meetings and webinars that hold up on mobile networks',
    fg: [['Meetings', ['HD video & audio', 'Screen sharing', 'Breakout rooms', 'Cloud recording', 'Virtual backgrounds', 'Live captions']], ['Webinars', ['Webinar hosting', 'Polls & Q&A', 'Registration pages', 'Attendee analytics']], ['Admin', ['Calendar integration', 'SSO', 'Meeting analytics', 'Waiting-room controls']]] },
  // Existing categories with no listings of their own yet
  { slug: 'e-commerce', name: 'E-Commerce', group: 0, icon: 'shopping-cart', entity: 'Orders', desc: 'Online store platforms and selling tools', narr: '', fg: [] },
  { slug: 'analytics-bi', name: 'Analytics & BI', group: 3, icon: 'bar-chart-3', entity: 'Reports', desc: 'Business intelligence, dashboards and reporting', narr: '', fg: [] },
  { slug: 'communication', name: 'Communication', group: 4, icon: 'message-square', entity: 'Messages', desc: 'Team chat, video conferencing and messaging', narr: '', fg: [] },
  { slug: 'cybersecurity', name: 'Cybersecurity', group: 5, icon: 'shield-check', entity: 'Alerts', desc: 'Security, identity and threat protection', narr: '', fg: [] },
  { slug: 'devops', name: 'DevOps', group: 5, icon: 'git-branch', entity: 'Pipelines', desc: 'CI/CD, monitoring and infrastructure tooling', narr: '', fg: [] },
  { slug: 'design', name: 'Design', group: 0, icon: 'palette', entity: 'Designs', desc: 'Graphic, UI/UX and prototyping tools', narr: '', fg: [] },
];

// Categories whose products integrate with each other.
export const related = {
  'crm': ['email-marketing', 'marketing-automation', 'help-desk', 'billing-invoicing', 'live-chat'],
  'marketing-automation': ['crm', 'email-marketing', 'social-media', 'survey'],
  'email-marketing': ['crm', 'marketing-automation', 'survey'],
  'social-media': ['marketing-automation', 'live-chat'],
  'accounting': ['billing-invoicing', 'payroll', 'expense-management', 'inventory', 'erp'],
  'billing-invoicing': ['accounting', 'crm', 'inventory'],
  'payroll': ['hr', 'attendance', 'accounting'],
  'expense-management': ['accounting', 'hr'],
  'hr': ['payroll', 'attendance', 'recruiting'],
  'recruiting': ['hr', 'survey'],
  'attendance': ['hr', 'payroll'],
  'project-management': ['video-conferencing', 'help-desk', 'crm'],
  'inventory': ['accounting', 'billing-invoicing', 'erp'],
  'erp': ['accounting', 'inventory', 'hr'],
  'field-service': ['crm', 'inventory', 'billing-invoicing'],
  'help-desk': ['live-chat', 'crm', 'survey'],
  'live-chat': ['help-desk', 'crm', 'social-media'],
  'survey': ['email-marketing', 'crm', 'hr'],
  'antivirus': ['backup', 'remote-desktop', 'password-manager'],
  'backup': ['antivirus', 'remote-desktop'],
  'password-manager': ['antivirus', 'remote-desktop'],
  'remote-desktop': ['antivirus', 'help-desk', 'password-manager'],
  'video-conferencing': ['project-management', 'hr'],
};

export const genericIntegrations = ['Google Workspace', 'Microsoft 365', 'WhatsApp Business', 'Tally', 'Slack', 'Zapier', 'Google Calendar', 'Gmail', 'Outlook'];

export const vendors = [
  { company: 'Kaveri Softworks Pvt Ltd', first: 'Arvind', last: 'Raghavan', city: 'Bengaluru', state: 'Karnataka', pin: '560103', size: 180, web: 'kaverisoftworks.example' },
  { company: 'Marigold Labs', first: 'Neha', last: 'Deshpande', city: 'Pune', state: 'Maharashtra', pin: '411045', size: 95, web: 'marigoldlabs.example' },
  { company: 'Tejas Digital Technologies', first: 'Srikanth', last: 'Reddy', city: 'Hyderabad', state: 'Telangana', pin: '500081', size: 240, web: 'tejasdigital.example' },
  { company: 'Ananta Systems Pvt Ltd', first: 'Lakshmi', last: 'Venkataraman', city: 'Chennai', state: 'Tamil Nadu', pin: '600042', size: 130, web: 'anantasystems.example' },
  { company: 'Saffron Stack Technologies', first: 'Rohit', last: 'Mehrotra', city: 'Mumbai', state: 'Maharashtra', pin: '400072', size: 310, web: 'saffronstack.example' },
  { company: 'Nilgiri Apps LLP', first: 'Deepa', last: 'Subramanian', city: 'Coimbatore', state: 'Tamil Nadu', pin: '641035', size: 48, web: 'nilgiriapps.example' },
  { company: 'Rajmudra Technologies', first: 'Vikram', last: 'Shekhawat', city: 'Jaipur', state: 'Rajasthan', pin: '302022', size: 72, web: 'rajmudra.example' },
  { company: 'Ganga Data Systems', first: 'Soumya', last: 'Chatterjee', city: 'Kolkata', state: 'West Bengal', pin: '700091', size: 110, web: 'gangadata.example' },
  { company: 'Deccan Digital Works', first: 'Imran', last: 'Qureshi', city: 'Hyderabad', state: 'Telangana', pin: '500032', size: 85, web: 'deccandigital.example' },
  { company: 'Aarav Infotech Pvt Ltd', first: 'Hemant', last: 'Patel', city: 'Ahmedabad', state: 'Gujarat', pin: '380015', size: 150, web: 'aaravinfotech.example' },
  { company: 'Vihaan Software Solutions', first: 'Pooja', last: 'Malhotra', city: 'Noida', state: 'Uttar Pradesh', pin: '201301', size: 270, web: 'vihaansoftware.example' },
  { company: 'Sahyadri Systems', first: 'Prasad', last: 'Kulkarni', city: 'Pune', state: 'Maharashtra', pin: '411028', size: 60, web: 'sahyadrisystems.example' },
  { company: 'Lotus Logic Technologies', first: 'Ananya', last: 'Bansal', city: 'Gurugram', state: 'Haryana', pin: '122002', size: 205, web: 'lotuslogic.example' },
  { company: 'Chakra Tech Pvt Ltd', first: 'Karthik', last: 'Narayanan', city: 'Chennai', state: 'Tamil Nadu', pin: '600096', size: 125, web: 'chakratech.example' },
  { company: 'Malwa Technologies', first: 'Ritu', last: 'Joshi', city: 'Indore', state: 'Madhya Pradesh', pin: '452010', size: 38, web: 'malwatech.example' },
];

// plan: [name, priceInr|null, period 'm'|'y'|'o', perUser 0|1, popular?]
const m = 'm', y = 'y', o = 'o';
// p(name, vendorIdx, [cats], tagline, short, quality, plans, {sz, dep, star, rv, yr})
// sz: S=small M=mid E=enterprise; dep: C=cloud P=on-premise M=mobile
const P = (name, v, cats, tag, short, q, plans, x = {}) => ({ name, v, cats, tag, short, q, plans, sz: 'SM', dep: 'CM', ...x });

export const products = [
  // ---- CRM
  P('KinaraCRM', 0, ['crm'], 'The CRM that small sales teams actually finish setting up', 'Pipeline, WhatsApp follow-ups and quotes in one clean workspace. Built for Indian SMEs with GST-ready quotations and regional-language contact fields.', 4.6, [['Free', 0, m, 1], ['Growth', 799, m, 1, 1], ['Business', 1499, m, 1], ['Enterprise', null, m, 1]], { star: 1, yr: 2017, sz: 'SME' }),
  P('PipeSutra', 1, ['crm', 'marketing-automation'], 'Pipelines that move deals, not paperwork', 'A visual sales pipeline with built-in lead capture and nurture sequences. Strong choice for teams that sell through inbound enquiries.', 4.3, [['Starter', 599, m, 1], ['Pro', 1199, m, 1, 1], ['Scale', 2499, m, 1]], { yr: 2019 }),
  P('DhruvSales', 2, ['crm'], 'Field-sales CRM with offline-first mobile app', 'Built for distributors and field reps: beat plans, geo-tagged visits, order capture and manager dashboards that work without network.', 4.1, [['Team', 449, m, 1], ['Field Pro', 999, m, 1, 1], ['Enterprise', null, m, 1]], { sz: 'ME', yr: 2016 }),
  P('LeadLoom', 5, ['crm'], 'Lightweight lead tracker for tiny teams', 'A no-frills CRM for freelancers and 5-person agencies. Capture leads from forms and WhatsApp, set reminders, close the deal.', 3.7, [['Free', 0, m, 1], ['Plus', 399, m, 1, 1]], { sz: 'S', rv: 1, yr: 2022 }),
  // ---- Marketing Automation
  P('Drishti Campaigns', 4, ['marketing-automation'], 'Multi-channel journeys across email, SMS and WhatsApp', 'Design customer journeys on a drag-and-drop canvas, trigger them from behaviour and see which campaign actually produced revenue.', 4.4, [['Starter', 1999, m, 0], ['Growth', 4999, m, 0, 1], ['Enterprise', null, m, 0]], { sz: 'ME', yr: 2015 }),
  P('Brandwave Studio', 3, ['marketing-automation', 'social-media'], 'Plan, automate and measure every campaign', 'Combines landing pages, forms, lead scoring and social scheduling so a small marketing team can run like a big one.', 4.0, [['Basic', 1499, m, 0], ['Pro', 3499, m, 0, 1], ['Agency', 7999, m, 0]], { yr: 2018 }),
  P('AutoNurture', 9, ['marketing-automation'], 'Nurture leads on autopilot', 'Drip sequences, lead scoring and sales hand-off alerts, tuned for B2B manufacturers and service firms.', 3.6, [['Lite', 999, m, 0], ['Standard', 2499, m, 0, 1]], { rv: 2, yr: 2021 }),
  // ---- Email Marketing
  P('MailMantra', 4, ['email-marketing'], 'Email that lands in the inbox, in any Indian language', 'A friendly editor, fast bulk sending and deliverability tooling tuned for Indian ISPs. Free tier covers 2,000 subscribers.', 4.5, [['Free', 0, m, 0], ['Grow', 599, m, 0, 1], ['Pro', 1799, m, 0], ['Enterprise', null, m, 0]], { star: 1, yr: 2016 }),
  P('Postbox Bloom', 1, ['email-marketing'], 'Beautiful newsletters without a designer', 'Hundreds of ready templates, product blocks for online stores and automated welcome and cart-recovery flows.', 4.2, [['Free', 0, m, 0], ['Creator', 499, m, 0, 1], ['Business', 1499, m, 0]], { yr: 2020 }),
  P('Inboxly Bharat', 14, ['email-marketing'], 'Affordable bulk email for local businesses', 'Simple campaigns, autoresponders and list hygiene at prices designed for small Indian businesses.', 3.5, [['Starter', 299, m, 0], ['Plus', 799, m, 0, 1]], { sz: 'S', rv: 1, yr: 2020 }),
  // ---- Social Media
  P('Sutra Social', 7, ['social-media'], 'One calendar for every social channel', 'Schedule, approve and publish across Instagram, Facebook, LinkedIn and more, with team approvals and clean monthly reports.', 4.2, [['Solo', 499, m, 0], ['Team', 1499, m, 0, 1], ['Agency', 3999, m, 0]], { yr: 2018 }),
  P('Chirp Scheduler', 11, ['social-media'], 'Social scheduling that agencies enjoy using', 'Bulk upload, white-label client reports and a shared inbox for brands that manage many accounts.', 3.8, [['Free', 0, m, 0], ['Pro', 899, m, 0, 1]], { rv: 0, yr: 2021 }),
  // ---- Accounting
  P('LekhaBooks', 0, ['accounting'], 'GST-ready accounting for growing Indian businesses', 'Double-entry books, bank reconciliation, e-invoicing and one-click GST returns. Accountants get their own free login.', 4.7, [['Starter', 399, m, 0], ['Professional', 899, m, 0, 1], ['Premium', 1999, m, 0], ['Enterprise', null, m, 0]], { star: 1, yr: 2015, sz: 'SME' }),
  P('HisaabPro', 6, ['accounting', 'billing-invoicing'], 'Simple books for shops and service businesses', 'Sales, purchases, stock and ledgers on your phone. Designed for owners who are not accountants.', 4.1, [['Free', 0, m, 0], ['Plus', 3499, y, 0, 1], ['Max', 6999, y, 0]], { dep: 'CPM', sz: 'SM', yr: 2017 }),
  P('LedgerLeaf', 9, ['accounting'], 'Cloud ledger with multi-branch consolidation', 'Consolidated reporting across branches and entities with approval workflows and a full audit trail.', 3.9, [['Business', 1499, m, 0], ['Group', 3999, m, 0, 1], ['Enterprise', null, m, 0]], { sz: 'ME', rv: 2, yr: 2019 }),
  // ---- Billing & Invoicing
  P('BillBazaar', 2, ['billing-invoicing'], 'Send GST invoices and get paid by UPI in minutes', 'Beautiful invoices, payment links and auto-reminders. Customers pay by UPI or card straight from the invoice.', 4.4, [['Free', 0, m, 0], ['Pro', 349, m, 0, 1], ['Business', 899, m, 0]], { yr: 2018 }),
  P('GSTSetu', 8, ['billing-invoicing', 'accounting'], 'Invoicing built around GST compliance', 'E-invoicing, e-way bills and GSTR-ready reports straight from your billing screen.', 4.0, [['Basic', 249, m, 0], ['Compliance+', 699, m, 0, 1], ['Enterprise', null, m, 0]], { sz: 'SME', yr: 2019 }),
  P('RaseedPay', 13, ['billing-invoicing'], 'Recurring billing and collections for subscription firms', 'Automate subscriptions, dunning and receipts, with revenue dashboards for founders.', 3.8, [['Launch', 799, m, 0], ['Scale', 2299, m, 0, 1]], { rv: 1, yr: 2021 }),
  // ---- Payroll
  P('PayParv', 3, ['payroll'], 'Payroll in 10 minutes, compliance on autopilot', 'One-click pay runs with PF, ESI, PT and TDS filing handled for you. Employees get payslips and Form 16 in an app.', 4.5, [['Core', 49, m, 1], ['Plus', 99, m, 1, 1], ['Premium', 149, m, 1]], { star: 0, yr: 2016 }),
  P('SalaryShala', 12, ['payroll', 'hr'], 'Payroll and HR for companies up to 500', 'Salary structures, loans, reimbursements and statutory filing alongside leave and attendance.', 4.2, [['Starter', 59, m, 1], ['Growth', 119, m, 1, 1], ['Enterprise', null, m, 1]], { yr: 2018, sz: 'SME' }),
  P('Vetan Cloud', 10, ['payroll'], 'Payroll engine for multi-state employers', 'Handles state-wise professional tax, labour welfare fund and contract-labour compliance.', 3.6, [['Business', 79, m, 1], ['Enterprise', null, m, 1]], { sz: 'ME', rv: 2, yr: 2017 }),
  // ---- Expense Management
  P('SpendSetu', 4, ['expense-management'], 'Expenses submitted, approved and reimbursed without paper', 'Scan a bill, auto-fill the claim and route it through policy-aware approvals. Syncs with your books.', 4.3, [['Team', 99, m, 1], ['Business', 199, m, 1, 1], ['Enterprise', null, m, 1]], { yr: 2019 }),
  P('ReimbursePe', 14, ['expense-management'], 'Fast reimbursements for sales and field teams', 'Mileage tracking, per-diem rules and same-day payouts for people who spend most of the month on the road.', 3.7, [['Lite', 69, m, 1], ['Plus', 129, m, 1, 1]], { rv: 0, yr: 2022 }),
  // ---- HR
  P('Manav HRMS', 3, ['hr'], 'The people platform for Indian growth companies', 'Onboarding, leave, performance, documents and employee self-service in one system, with mobile apps for everyone.', 4.6, [['Essential', 59, m, 1], ['Professional', 129, m, 1, 1], ['Enterprise', null, m, 1]], { star: 1, sz: 'SME', yr: 2014 }),
  P('TeamTulsi', 11, ['hr'], 'Friendly HR for teams under 200', 'Leave, attendance, org chart and simple review cycles without enterprise complexity.', 4.1, [['Free', 0, m, 1], ['Team', 79, m, 1, 1]], { yr: 2020 }),
  P('HRVeda', 13, ['hr'], 'Workforce management for large employers', 'Configurable workflows, position management and analytics for organisations with thousands of employees.', 3.9, [['Business', 149, m, 1], ['Enterprise', null, m, 1]], { sz: 'ME', dep: 'CP', rv: 1, yr: 2012 }),
  // ---- Recruiting
  P('HireHaat', 2, ['recruiting'], 'Hiring pipelines your managers will love', 'Post to job boards, parse resumes and move candidates through a kanban pipeline with interview scorecards.', 4.4, [['Free', 0, m, 0], ['Recruiter', 2499, m, 0, 1], ['Agency', 6999, m, 0]], { yr: 2018 }),
  P('TalentNaka', 7, ['recruiting'], 'Bulk and campus hiring made manageable', 'Handle thousands of applicants with automated screening, assessments and interview scheduling.', 4.0, [['Growth', 3999, m, 0], ['Enterprise', null, m, 0, 1]], { sz: 'ME', yr: 2017 }),
  P('ShortlistX', 12, ['recruiting'], 'AI-assisted shortlisting for lean HR teams', 'Ranks incoming resumes against the job brief so recruiters spend time on conversations, not sorting.', 3.5, [['Pay-as-you-go', 99, m, 0], ['Unlimited', 1999, m, 0, 1]], { rv: 2, yr: 2023 }),
  // ---- Attendance
  P('PunchPoint', 8, ['attendance'], 'Attendance for offices, shops and factories', 'Mobile GPS and selfie check-in, biometric device sync, shift rosters and clean payroll exports.', 4.3, [['Free', 0, m, 1], ['Business', 39, m, 1, 1], ['Enterprise', null, m, 1]], { dep: 'CPM', yr: 2017 }),
  P('HaazriHub', 5, ['attendance'], 'Simple attendance for small teams', 'Geo-fenced check-in and automatic late-mark rules for teams who need attendance, not a full HR suite.', 3.7, [['Free', 0, m, 1], ['Pro', 25, m, 1, 1]], { sz: 'S', rv: 1, yr: 2021 }),
  // ---- Project Management
  P('SprintSutra', 0, ['project-management'], 'Plan sprints, track work, ship on time', 'Boards, backlogs, roadmaps and automation for product and engineering teams, priced for startups.', 4.6, [['Free', 0, m, 1], ['Standard', 349, m, 1, 1], ['Premium', 699, m, 1], ['Enterprise', null, m, 1]], { star: 1, yr: 2016, sz: 'SME' }),
  P('KaamBoard', 6, ['project-management'], 'Task boards for non-technical teams', 'Kanban, checklists and reminders that marketing, operations and agency teams can adopt in an afternoon.', 4.2, [['Free', 0, m, 1], ['Plus', 249, m, 1, 1], ['Pro', 499, m, 1]], { yr: 2019 }),
  P('Taskwala', 14, ['project-management'], 'Project tracking with timesheets and billing', 'Estimate, assign, track time and invoice clients from one tool, popular with IT services firms.', 3.6, [['Starter', 299, m, 1], ['Business', 599, m, 1, 1]], { rv: 2, yr: 2020 }),
  // ---- Inventory
  P('StockSaathi', 5, ['inventory'], 'Inventory your whole godown can use', 'Multi-location stock, barcode scanning, purchase and sales orders with GST bills. Syncs with your accounting.', 4.4, [['Basic', 599, m, 0], ['Pro', 1299, m, 0, 1], ['Enterprise', null, m, 0]], { dep: 'CPM', sz: 'SME', yr: 2016 }),
  P('GodamGrid', 9, ['inventory'], 'Warehouse management for distributors', 'Bin locations, batch and expiry tracking, picking lists and marketplace order sync for busy warehouses.', 4.0, [['Growth', 1999, m, 0], ['Scale', 4499, m, 0, 1]], { sz: 'ME', yr: 2018 }),
  P('BinBharat', 12, ['inventory'], 'Stock control for retail and D2C brands', 'Variants, reorder alerts and channel sync for brands selling on their own site and marketplaces.', 3.6, [['Free', 0, m, 0], ['Plus', 799, m, 0, 1]], { rv: 0, yr: 2022 }),
  // ---- ERP
  P('Vistar ERP', 10, ['erp'], 'One system for finance, stock and production', 'A modular ERP for mid-sized manufacturers: accounting, purchasing, MRP, quality and dispatch on one database.', 4.2, [['Core', 1499, m, 1], ['Manufacturing', 2499, m, 1, 1], ['Enterprise', null, m, 1]], { sz: 'ME', dep: 'CP', yr: 2011 }),
  P('UdyogSuite', 13, ['erp', 'inventory'], 'ERP designed for MSME manufacturers', 'Quotation to dispatch with job costing and GST built in, implemented in weeks rather than months.', 3.9, [['Standard', 1999, m, 1], ['Premium', null, m, 1, 1]], { sz: 'SM', dep: 'CP', rv: 2, yr: 2014 }),
  // ---- Field Service
  P('RouteRaja', 2, ['field-service'], 'Dispatch and route technicians in real time', 'Drag-and-drop scheduling, live tracking and optimised routes for service fleets in congested cities.', 4.2, [['Team', 399, m, 1], ['Fleet', 799, m, 1, 1], ['Enterprise', null, m, 1]], { dep: 'CM', yr: 2018 }),
  P('SevaDispatch', 11, ['field-service'], 'Job tracking for AMC and service companies', 'Contracts, recurring visits, spare-part usage and on-site invoicing for service businesses.', 3.7, [['Basic', 299, m, 1], ['Pro', 599, m, 1, 1]], { rv: 1, yr: 2020 }),
  // ---- Help Desk
  P('Sahayak Desk', 0, ['help-desk'], 'Customer support that never drops a ticket', 'Shared inbox, SLAs, WhatsApp support and a knowledge base. Agents see full customer history in one place.', 4.6, [['Free', 0, m, 1], ['Growth', 599, m, 1, 1], ['Pro', 1299, m, 1], ['Enterprise', null, m, 1]], { star: 1, sz: 'SME', yr: 2015 }),
  P('TicketTarang', 8, ['help-desk'], 'IT and customer ticketing in one queue', 'Routing rules, escalations and asset linking for internal IT desks and external support alike.', 4.0, [['Team', 449, m, 1], ['Business', 899, m, 1, 1]], { yr: 2017 }),
  P('CareCircle', 12, ['help-desk', 'survey'], 'Support desk with built-in CSAT', 'Close each ticket with a one-tap satisfaction rating and track agent quality over time.', 3.6, [['Starter', 299, m, 1], ['Plus', 699, m, 1, 1]], { rv: 2, yr: 2021 }),
  // ---- Live Chat
  P('BaatCheet Live', 3, ['live-chat'], 'Turn website visitors into conversations', 'Fast chat widget with WhatsApp and Instagram channels, bots for after-hours and a shared team inbox.', 4.4, [['Free', 0, m, 1], ['Team', 499, m, 1, 1], ['Business', 999, m, 1]], { yr: 2018 }),
  P('ChatChaupal', 7, ['live-chat', 'help-desk'], 'Community-style chat for support and sales', 'Group-friendly inbox, canned replies in regional languages and lead capture inside the chat window.', 4.0, [['Starter', 349, m, 1], ['Pro', 799, m, 1, 1]], { yr: 2019 }),
  P('PingPundit', 14, ['live-chat'], 'Chatbot-first messaging for lean teams', 'Visual bot builder that answers common questions and hands warm leads to humans.', 3.5, [['Free', 0, m, 0], ['Bot Pro', 1499, m, 0, 1]], { rv: 1, yr: 2022 }),
  // ---- Survey
  P('Raay Survey', 1, ['survey'], 'Surveys and feedback, in the language your audience speaks', 'Beautiful multilingual forms, NPS and CSAT templates, WhatsApp distribution and live charts.', 4.3, [['Free', 0, m, 0], ['Pro', 799, m, 0, 1], ['Team', 2499, m, 0]], { yr: 2018 }),
  P('PollPataka', 11, ['survey'], 'Quick polls for events and classrooms', 'Run live polls and quizzes with QR codes. Lightweight, fast and free for small audiences.', 3.5, [['Free', 0, m, 0], ['Plus', 399, m, 0, 1]], { sz: 'S', rv: 0, yr: 2021 }),
  // ---- Antivirus
  P('KavachShield', 4, ['antivirus'], 'Endpoint protection with a light footprint', 'Ransomware rollback, web protection and device control, managed from a cloud console.', 4.4, [['Home', 599, y, 1], ['Business', 899, y, 1, 1], ['Enterprise', null, y, 1]], { dep: 'CPM', sz: 'SME', yr: 2010 }),
  P('SurakshaGuard', 10, ['antivirus', 'backup'], 'Antivirus plus automatic backup for small offices', 'One agent to block malware and back up important folders, priced per device.', 4.0, [['SOHO', 549, y, 1], ['Office', 999, y, 1, 1]], { dep: 'CP', yr: 2013 }),
  P('Rakshak Endpoint', 13, ['antivirus'], 'Managed endpoint defence for regulated industries', 'Behavioural detection, patching and compliance reporting for banks, NBFCs and healthcare.', 3.8, [['Business', 1199, y, 1], ['Enterprise', null, y, 1, 1]], { sz: 'ME', dep: 'CP', rv: 1, yr: 2012 }),
  // ---- Backup
  P('SafeSanduk', 9, ['backup'], 'Cloud backup for servers, PCs and mailboxes', 'Schedule once, restore anywhere. Encrypted, immutable copies stored in Indian data centres.', 4.3, [['Personal', 199, m, 0], ['Business', 1499, m, 0, 1], ['Enterprise', null, m, 0]], { dep: 'CP', yr: 2016 }),
  P('DataDhan Backup', 7, ['backup'], 'Backup that restores in minutes, not days', 'Image-level backup and instant VM recovery for small IT teams.', 3.9, [['Starter', 999, m, 0], ['Pro', 2999, m, 0, 1]], { sz: 'SME', dep: 'CP', rv: 2, yr: 2017 }),
  // ---- Password Manager
  P('LockerLotus', 5, ['password-manager'], 'A password vault your whole team will use', 'Shared vaults, autofill and breach alerts with simple onboarding and offboarding.', 4.5, [['Free', 0, m, 1], ['Teams', 199, m, 1, 1], ['Business', 349, m, 1]], { yr: 2019 }),
  P('KunjiVault', 11, ['password-manager'], 'Zero-knowledge vault with SSO', 'Enterprise-grade vault with SAML SSO and detailed audit logs, hosted in India.', 4.0, [['Business', 299, m, 1], ['Enterprise', null, m, 1, 1]], { sz: 'ME', rv: 1, yr: 2018 }),
  // ---- Remote Desktop
  P('DoorDesk', 2, ['remote-desktop'], 'Reach any computer in two clicks', 'Fast unattended access, session recording and quick-support codes for IT service desks.', 4.3, [['Free', 0, m, 0], ['Pro', 1299, m, 0, 1], ['Corporate', 3499, m, 0]], { dep: 'CPM', yr: 2015 }),
  P('ReachRemote', 14, ['remote-desktop'], 'Remote support tuned for slow connections', 'Adaptive compression keeps sessions usable on weak broadband and mobile hotspots.', 3.7, [['Solo', 499, m, 0], ['Team', 1499, m, 0, 1]], { rv: 0, yr: 2019 }),
  // ---- Video Conferencing
  P('MeetMandap', 3, ['video-conferencing'], 'HD meetings and webinars, built for Indian networks', 'Reliable video on 4G, cloud recording, breakout rooms and 1,000-attendee webinars.', 4.4, [['Free', 0, m, 1], ['Pro', 349, m, 1, 1], ['Business', 749, m, 1]], { yr: 2017 }),
  P('ConfCircle', 12, ['video-conferencing'], 'Secure conferencing for boardrooms and classrooms', 'Waiting rooms, live captions and SSO with on-premise deployment for sensitive meetings.', 3.8, [['Starter', 249, m, 1], ['Enterprise', null, m, 1, 1]], { sz: 'ME', dep: 'CPM', rv: 2, yr: 2019 }),
];

// Product index sanity: 60 expected
if (products.length !== 60) throw new Error('expected 60 products, got ' + products.length);
