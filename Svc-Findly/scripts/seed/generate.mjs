#!/usr/bin/env node
// Deterministic seed generator. Usage: node generate.mjs
// Writes 013_SeedCatalog.sql (+ mirror), web/public/media/logos/*.svg and shots/*.svg.
import { writeFileSync, mkdirSync, readdirSync, unlinkSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { groups, categories, related, genericIntegrations, vendors, products } from './catalog-data.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const svcRoot = resolve(here, '../..');
const repoRoot = resolve(svcRoot, '..');
const sqlOut = [
  resolve(svcRoot, 'db/Findly.Migrations/Scripts/fin/Tables/013_SeedCatalog.sql'),
  resolve(svcRoot, 'db/Findly.Db/fin/Tables/013_SeedCatalog.sql'),
];
const logoDir = resolve(repoRoot, 'web/public/media/logos');
const shotDir = resolve(repoRoot, 'web/public/media/shots');

// ---------- PRNG ----------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261216);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / Math.sqrt(0.5); };
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (arr, n) => shuffle(arr).slice(0, n);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// ---------- helpers ----------
const q = (s) => (s == null ? 'NULL' : "N'" + String(s).replace(/'/g, "''") + "'");
const n = (x) => (x == null ? 'NULL' : String(x));
const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
const fmtDate = (d) => d.toISOString().replace('T', ' ').slice(0, 19);
const randDate = (from, to) => new Date(from + rnd() * (to - from));

// ---------- reference banks ----------
const firstNames = ['Aarav','Vihaan','Aditya','Arjun','Rohan','Karthik','Siddharth','Rahul','Amit','Suresh','Manoj','Vikram','Nikhil','Pranav','Harish','Deepak','Gaurav','Imran','Faisal','Tarun','Priya','Ananya','Neha','Divya','Kavya','Meera','Sneha','Pooja','Ritu','Lakshmi','Swati','Nandini','Shruti','Aishwarya','Fatima','Sunita','Anjali','Isha','Radhika','Bhavna','Jasleen','Harpreet','Gurpreet','Mohan','Ramesh','Sanjay','Ashok','Varun','Kunal','Abhishek','Tanvi','Madhuri','Rekha','Jyoti','Chitra','Shalini','Vandana','Prakash','Naveen','Yash'];
const lastNames = ['Sharma','Verma','Iyer','Nair','Menon','Reddy','Naidu','Patel','Shah','Mehta','Joshi','Kulkarni','Deshmukh','Patil','Gupta','Agarwal','Bansal','Khanna','Kapoor','Malhotra','Singh','Kaur','Chatterjee','Banerjee','Das','Mukherjee','Bose','Pillai','Krishnan','Subramanian','Rao','Hegde','Shetty','Bhat','Chauhan','Thakur','Mishra','Tiwari','Pandey','Saxena','Ansari','Khan','Qureshi','Fernandes','Dsouza','Gill','Sethi','Bhatia','Jain','Goyal'];
const cities = ['Mumbai','Pune','Bengaluru','Hyderabad','Chennai','Delhi','Gurugram','Noida','Kolkata','Ahmedabad','Surat','Jaipur','Lucknow','Indore','Kochi','Coimbatore','Chandigarh','Nagpur','Vadodara','Bhubaneswar'];
const bizTypes = ['logistics company','textile exporter','chain of retail stores','digital marketing agency','CA firm','IT services company','pharma distributor','coaching institute','D2C brand','manufacturing unit','real-estate consultancy','hospital group','FMCG distributor','NBFC','travel company','packaging manufacturer','solar installer','e-commerce startup','staffing firm','construction company','restaurant chain','auto-components supplier','edtech startup','consulting firm'];
const roles = ['founder','operations manager','finance controller','IT manager','head of sales','HR manager','marketing lead','business analyst','director','customer success lead','admin manager','co-founder','project manager','accounts head'];
const teamSizes = ['a 12-person','a 25-person','a 40-person','a 60-person','a 120-person','a 200-person','a 350-person','a 5-person','an 18-person','a 75-person'];

function featuresFor(prod) {
  const out = [];
  for (const cslug of prod.cats) {
    const c = catBySlug[cslug];
    const groupsPick = sample(c.fg, clamp(ri(2, 3) + (prod.q > 4.3 ? 1 : 0), 2, c.fg.length));
    for (const [gname, list] of groupsPick) {
      const count = clamp(ri(3, 6) + (prod.q > 4.3 ? 1 : 0), 3, list.length);
      for (const f of sample(list, count)) out.push({ group: gname, name: f });
    }
  }
  // dedupe + cap at 16 keeping group order, min 8
  const seen = new Set(); const uniq = [];
  for (const f of out) { const k = f.group + '|' + f.name; if (!seen.has(k)) { seen.add(k); uniq.push(f); } }
  let res = uniq.slice(0, 16);
  if (res.length < 8) { const primary = catBySlug[prod.cats[0]]; for (const [gname, list] of primary.fg) for (const f of list) { if (res.length >= 8) break; if (!res.some((r) => r.name === f)) res.push({ group: gname, name: f }); } }
  return res;
}

const tierHighlights = [
  ['Core features', 'Email support', 'Mobile app access', 'Basic reports'],
  ['Everything in the lower plan', 'Automation & workflows', 'Priority chat support', 'Custom reports and dashboards'],
  ['Everything in the lower plan', 'Advanced permissions & SSO', 'API access', 'Dedicated onboarding'],
  ['Everything in the lower plan', 'Custom pricing and volume discounts', 'Dedicated account manager', 'SLA-backed support'],
];
function plansFor(prod) {
  const per = { m: 1, y: 2, o: 3 };
  return prod.plans.map(([name, price, period, perUser, pop], i) => {
    const hl = [];
    if (price === 0) hl.push(`Up to ${pick([3, 5, 10, 25])} ${perUser ? 'users' : 'team members'} free forever`);
    else if (price == null) hl.push('Custom pricing for your team size');
    else hl.push(perUser ? `Billed per user per ${period === 'y' ? 'year' : 'month'}` : `Flat ${period === 'y' ? 'annual' : 'monthly'} price`);
    const tier = price == null ? 3 : Math.min(i, 2);
    hl.push(...sample(tierHighlights[tier].slice(price === 0 ? 0 : 0), 3));
    if (period === 'y') hl.push('Save more with annual billing');
    return { name, price, period: per[period], perUser: perUser ? 1 : 0, highlights: hl.join('\n'), popular: pop ? 1 : 0, sort: i };
  });
}

function integrationsFor(prod, byCat) {
  const pool = new Set(sample(genericIntegrations, ri(2, 4)));
  const rel = [];
  for (const c of prod.cats) for (const rc of related[c] || []) for (const p of byCat[rc] || []) if (p.name !== prod.name) rel.push(p.name);
  for (const r of sample(rel, ri(1, 4))) pool.add(r);
  const arr = [...pool];
  return shuffle(arr).slice(0, clamp(arr.length, 3, 8));
}

const langOptions = ['English, Hindi', 'English, Hindi, Tamil', 'English, Hindi, Marathi, Gujarati', 'English, Hindi, Tamil, Telugu, Kannada', 'English', 'English, Hindi, Bengali', 'English, Hindi, Tamil, Telugu, Malayalam, Kannada'];
const supportPool = ['Email', 'Chat', 'Phone', 'Knowledge base', 'Onboarding assistance', 'Video tutorials', 'Community forum'];

// ---------- build listings ----------
const byCat = {};
products.forEach((p) => p.cats.forEach((c) => (byCat[c] ||= []).push(p)));
const SEED_START = Date.UTC(2025, 0, 1), SEED_END = Date.UTC(2026, 11, 10);

const accents = ['#FFB547', '#FF7A3D', '#FFD58A', '#E8A33D', '#D9822B', '#C8643C', '#A8D08D', '#F4A31B', '#C9855B', '#E9C46A', '#D4733B', '#B8D18F'];
products.forEach((p, i) => {
  p.slug = slugify(p.name);
  p.accent = accents[i % accents.length];
  p.vendor = vendors[p.v];
  p.features = featuresFor(p);
  p.planRows = plansFor(p);
  p.integrations = integrationsFor(p, byCat);
  const prices = p.plans.map((x) => x[1]);
  const hasFree = prices.some((x) => x === 0);
  const paid = prices.filter((x) => x != null && x > 0);
  p.pricingType = paid.length === 0 && prices.every((x) => x === 0) ? 1 : paid.length === 0 && prices.every((x) => x == null) ? 4 : hasFree ? 2 : paid.length ? 3 : 4;
  const monthlyEq = p.plans.filter((x) => x[1] != null && x[1] > 0).map((x) => (x[2] === 'y' ? x[1] / 12 : x[1]));
  p.startingPrice = paid.length ? Math.min(...paid) : null;
  const perUserPlans = p.plans.filter((x) => x[3] && x[1] > 0).map((x) => (x[2] === 'y' ? Math.round(x[1] / 12) : x[1]));
  p.pricePerUser = perUserPlans.length ? Math.min(...perUserPlans) : null;
  p.trialDays = p.pricingType === 1 ? null : rnd() < 0.7 ? pick([7, 14, 14, 15, 30]) : null;
  p.deployment = [...p.dep].reduce((a, ch) => a + ({ C: 1, P: 2, M: 4 })[ch], 0);
  p.companySizes = [...p.sz].reduce((a, ch) => a + ({ S: 1, M: 2, E: 4 })[ch], 0);
  p.languages = pick(langOptions);
  p.support = sample(supportPool, ri(3, 6)).join(', ');
  p.hq = rnd() < 0.9 ? 'India' : pick(['Singapore', 'United Arab Emirates', 'United States']);
  p.created = fmtDate(randDate(Date.UTC(2024, 5, 1), Date.UTC(2024, 11, 30)));
  const c0 = catBySlug[p.cats[0]];
  const sizeTxt = p.companySizes === 1 ? 'small teams' : p.companySizes === 7 ? 'teams of every size' : p.companySizes & 4 ? 'mid-sized and large organisations' : 'small and mid-sized businesses';
  const catNames = p.cats.map((c) => catBySlug[c].name).join(' and ');
  p.longDesc = [
    p.short,
    `${p.name} is ${catNames} software from ${p.vendor.company} (${p.vendor.city}) that ${c0.narr}. It is designed for ${sizeTxt} across India and is available on ${[p.deployment & 1 && 'the cloud', p.deployment & 2 && 'your own servers', p.deployment & 4 && 'iOS and Android'].filter(Boolean).join(', ')}.`,
    `Pricing starts ${p.pricingType === 1 || p.plans[0][1] === 0 ? 'free' : p.startingPrice ? 'at Rs ' + p.startingPrice.toLocaleString('en-IN') : 'on request'}${p.pricePerUser ? ' per user' : ''}, with ${p.planRows.length} plans${p.trialDays ? ` and a ${p.trialDays}-day free trial` : ''}. It connects with ${p.integrations.slice(0, 3).join(', ')} and more, and the team supports customers in ${p.languages}.`,
  ].join('\n\n');
  p.demoUrl = `https://${p.slug}.example/demo`;
  p.website = `https://${p.slug}.example`;
});

// ---------- review synthesis ----------
const titleCounts = new Map();
const TITLE_CAP = 11;
const posTitle = ['Does exactly what we needed', 'Solid tool, great support', 'Our team adopted it in days', 'Worth every rupee', 'Replaced three spreadsheets for us', 'Best decision we made this year', 'Simple, fast and reliable', 'Easy to set up and easy to love', 'Real time saver for the whole team', 'Great value for growing teams', 'Smooth rollout, happy users', 'Reliable and well supported', 'Cleaner than our old system', 'Highly recommended for SMEs', 'Gets better the more we use it', 'No more chasing people for updates', 'Paid for itself within a quarter', 'A pleasant surprise from a local vendor', 'Exactly the right size for our team', 'Rock solid for the last year', 'Our go-to tool every morning', 'Onboarding took one afternoon', 'Great fit for a growing Indian business', 'Finally, one place for everything', 'Impressive for the price', 'Support that actually listens', 'Fewer errors, fewer late nights', 'We should have switched sooner', 'Clear upgrade over our old process', 'Does the basics brilliantly', 'Feels built for how we work', 'Quietly became indispensable', 'Strong product, steady updates', 'Easy win for our operations team', 'Delivers on the demo promises', 'Management finally gets real visibility', 'Practical, quick and dependable', 'Happy customer after 12 months', 'Nothing flashy, everything works', 'Good enough that we renewed early'];
const posTitleP = [(p) => `Why we chose ${p}`, (p) => `${p} has earned its place`, (p) => `${p} made our month-end easier`, (p) => `Happy with ${p} so far`, (p) => `${p} just works`];
const midTitle = ['Good, but not perfect', 'Does the job with a few gaps', 'Decent value, rough edges', 'Useful once you get past setup', 'Solid basics, missing some extras', 'Works well for small teams', 'Promising but needs polish', 'Mixed feelings after six months', 'Fine for now, watching the roadmap', 'Capable, though not effortless', 'Good core, patchy extras', 'Better than spreadsheets, not by miles', 'Okay value, average polish', 'Reasonable choice with trade-offs', 'Works, but we expected a little more', 'Fair tool with a learning curve'];
const midTitleP = [(p) => `${p}: good in places`, (p) => `${p} is fine, not fantastic`];
const negTitle = ['Disappointed after the first quarter', 'Too many limitations for the price', 'Support was slow to respond', 'Not ready for our scale', 'Setup was harder than promised', 'Expected more at this price', 'Frequent glitches hurt adoption', 'Did not fit our workflow', 'Would not buy again', 'Demo looked better than reality', 'Too much manual work still', 'Hard to recommend right now', 'Reliability issues in daily use', 'Gave up after three months'];
const negTitleP = [(p) => `${p} did not work out for us`, (p) => `Left ${p} after a rocky trial`];
// keyed by category group index
const groupTitles = [
  { pos: ['Our pipeline finally has a single owner', 'Follow-ups no longer slip through', 'Campaign reporting we can show the boss', 'Leads are captured and nurtured automatically'], mid: ['Great for leads, thin on reporting', 'Good outreach tools, average analytics'], neg: ['Campaign deliverability was a letdown', 'Sales team stopped using it'] },
  { pos: ['GST filing stopped being stressful', 'Month-end close in half the time', 'Payroll runs without drama now', 'Our CA is happy and so are we'], mid: ['Compliance is solid, reports are basic', 'Good books, clunky reconciliation'], neg: ['Reconciliation errors cost us time', 'Compliance updates arrive late'] },
  { pos: ['HR work moved off WhatsApp at last', 'Leave and attendance are painless now', 'Hiring pipeline is finally visible', 'Employees actually use the self-service app'], mid: ['Good core HR, limited reviews module', 'Handy for attendance, light on analytics'], neg: ['Employee app is too slow', 'Shift rules did not match our policy'] },
  { pos: ['Projects now ship on time', 'Our godown stock finally matches the books', 'Dispatch is smoother than ever', 'Plant and office finally see the same numbers'], mid: ['Strong tracking, weaker integrations', 'Works for us, though setup was long'], neg: ['Stock counts drifted from reality', 'Implementation dragged on for months'] },
  { pos: ['Customers get answers faster now', 'Tickets stopped slipping through the cracks', 'Chat converts more visitors than expected', 'Feedback finally reaches the right people'], mid: ['Good inbox, average automation', 'Helpful for support, needs better bots'], neg: ['Tickets still fall through the cracks', 'Chat widget slowed our site'] },
  { pos: ['Feels safe and barely slows our laptops', 'Restores worked first time, every time', 'Meetings hold up even on 4G', 'Team passwords are finally under control'], mid: ['Protective but a bit heavy on old machines', 'Good security, clunky admin console'], neg: ['Agent slowed down our older PCs', 'Connection dropped in important calls'] },
];
const ctxOpen = [
  (c) => `We are ${c.team} ${c.biz} based in ${c.city}, and I handle this as ${c.role}.`,
  (c) => `As ${c.role} at ${c.team} ${c.biz} in ${c.city}, I evaluated several options before picking this.`,
  (c) => `I run things at ${c.team} ${c.biz} in ${c.city}. We have been using it for ${c.months} months now.`,
  (c) => `Our ${c.biz} in ${c.city} switched to this about ${c.months} months ago.`,
  (c) => `Speaking as the ${c.role} of ${c.team} ${c.biz}: we moved over from spreadsheets and it has been ${c.pos ? 'a clear upgrade' : 'a mixed journey'}.`,
  (c) => `We tried it after a recommendation from another ${c.biz} owner in ${c.city}.`,
  (c) => `I am the ${c.role} at ${c.team} ${c.biz} in ${c.city}, and this was my call to make.`,
  (c) => `After ${c.months} months with it at our ${c.biz}, here is my honest take.`,
];
const posProd = [
  (p) => `${p.name} has become part of our daily routine and the team rarely needs reminders to use it.`,
  (p) => `Onboarding ${p.name} was quicker than I expected, and nobody needed more than an hour of training.`,
  (p) => `${p.name} gives us visibility we never had before, and management actually opens the reports.`,
  (p) => `Compared with the tools we trialled earlier, ${p.name} feels designed for how Indian companies really work.`,
  (p) => `The interface of ${p.name} is clean enough that new joiners find their way around without help.`,
  (p) => `We shortlisted four products and ${p.name} won on simplicity and price.`,
];
const midProd = [
  (p) => `${p.name} covers the basics well, though we had to work around a few things.`,
  (p) => `${p.name} is a reasonable choice if your needs are fairly standard.`,
  (p) => `After the initial setup, ${p.name} runs smoothly, but getting there took more effort than the demo suggested.`,
  (p) => `${p.name} is good in places and average in others.`,
  (p) => `Some of our team love ${p.name}, others still keep a spreadsheet on the side.`,
];
const negProd = [
  (p) => `We wanted to like ${p.name}, but it never quite fit the way our team works.`,
  (p) => `${p.name} looked great in the demo, but day-to-day use exposed several gaps.`,
  (p) => `Our experience with ${p.name} has been frustrating more often than not.`,
  (p) => `We gave ${p.name} a fair trial and kept running into the same problems.`,
];
// Feature sentences use the feature name verbatim and avoid verb agreement with singular/plural.
const featPos = [(f) => `When it comes to ${f}, the product delivers.`, (f) => `Among the things we use most: ${f}, which has been dependable.`, (f) => `${f} deserves a mention, since it saved us hours every week.`, (f) => `One reason we chose it was ${f}, and it has lived up to that.`, (f) => `We lean on ${f} daily and it has never let us down.`];
const featMid = [(f) => `On ${f}: it works, but it is quite basic.`, (f) => `Regarding ${f}, there is room for more options; it covers the minimum today.`, (f) => `We use ${f} regularly, though it takes some patience to configure.`];
const featNeg = [(f) => `Around ${f}, we had repeated problems and ended up working manually.`, (f) => `On ${f}, the behaviour did not match the documentation.`, (f) => `${f} was the area where we hit the most issues.`];
const supportSent = {
  pos: ['Support replies within a few hours and actually solves the problem.', 'Their support team even helped us import our old data over a weekend.', 'We got a dedicated person for onboarding, which made a big difference.', 'Support understands Indian compliance questions, which is rare.', 'Tickets are answered fast, usually on the same day.', 'The support engineers speak Hindi and English, which our staff appreciate.', 'A quick call with their team sorted out our configuration in minutes.', 'Even on the free plan, support never made us feel like second-class customers.'],
  mid: ['Support is friendly but sometimes takes a day or two to reply.', 'Support is fine for simple questions; complex ones take a few rounds.', 'Documentation is decent, but we needed support for the harder setup steps.', 'Support is helpful on weekdays but hard to reach on weekends.'],
  neg: ['Support took several days to respond to our critical issue.', 'We were bounced between support agents with no clear resolution.', 'Support promises are not matched by actual response times.', 'Escalations disappear into a queue and we rarely heard back.'],
};
const valueSent = {
  pos: ['For the price, it is hard to beat.', 'The pricing is fair for what we get, and renewal was painless.', 'Pricing is transparent with no nasty surprises at renewal.', 'We saved money compared with our previous vendor.', 'The annual plan worked out cheaper than what we spent on separate tools.'],
  mid: ['Pricing is acceptable, though add-ons push the cost up.', 'It is fairly priced, but the better features sit in higher plans.', 'Value is okay for small teams, less so as you add users.'],
  neg: ['For what we pay, we expected a lot more.', 'Add-on charges made the real cost much higher than the quote.', 'Renewal pricing jumped, which we did not anticipate.'],
};
const closePos = ['Would happily recommend it to other Indian SMEs.', 'We have already renewed for another year.', 'Looking forward to the upcoming roadmap items.', 'Five stars from our entire team.', 'If you are shortlisting tools, put this on the list.', 'We have since recommended it to two other companies in our network.', 'Our only wish is that we had moved earlier.'];
const closeMid = ['Fine for now, and we will reassess at renewal.', 'Worth a trial before you commit.', 'Would recommend it for smaller teams.', 'We are watching how the next few releases go.', 'Three stars today, and it could be four with a few fixes.'];
const closeNeg = ['We are evaluating alternatives.', 'Cannot recommend it for larger teams yet.', 'Hopefully the vendor fixes these issues soon.', 'We expect to move to another tool at renewal.'];
// Category-group-specific body sentences and pros/cons (index = category group)
const groupBody = [
  { pos: ['Our reps update every deal on their phones, so Monday pipeline reviews take ten minutes.', 'Lead response time dropped sharply once WhatsApp follow-ups were automated.', 'Campaign results are tied to actual revenue, which our founders appreciate.'], mid: ['Contact and lead handling is strong, but marketing reports feel basic.', 'Email deliverability is fine, though list cleaning tools could be better.'], neg: ['Lead data went missing after an import and recovery took days.', 'Our campaigns landed in spam far more often than we were told to expect.'] },
  { pos: ['GST returns now take minutes instead of two days of back-and-forth with our CA.', 'Bank reconciliation matches most entries automatically, so month-end is calm.', 'Payslips, PF and ESI filings are generated without manual fixes.'], mid: ['Compliance features are good, but custom reports need an export to Excel.', 'Reconciliation works, though matching rules need regular tuning.'], neg: ['Several GST reports needed manual correction before filing.', 'Bank feeds broke twice around quarter-end.'] },
  { pos: ['Employees apply for leave and download payslips from their phones, so HR gets far fewer calls.', 'Our recruiters see every candidate stage at a glance, which cut time-to-hire.', 'Biometric and mobile attendance both sync into payroll without clean-up.'], mid: ['The core HR records are solid, but performance reviews feel limited.', 'Attendance capture is reliable; shift swaps are awkward.'], neg: ['Biometric sync failed for our factory shift and attendance had to be fixed by hand.', 'The candidate pipeline became slow once we crossed a few thousand applicants.'] },
  { pos: ['Everyone can see who owns which task, so status meetings are shorter.', 'Stock levels across our godowns finally match what is on the shelf.', 'Technicians get job details on their phones and close tickets on site.'], mid: ['Planning views are good, though third-party integrations take effort.', 'Warehouse screens are clear, but barcode setup was fiddly.'], neg: ['Stock counts drifted out of sync with our accounts after a few weeks.', 'Implementation took far longer than the plan we were given.'] },
  { pos: ['Average first-response time to customers has dropped noticeably.', 'Customers rate us higher now that every conversation lands in one shared inbox.', 'Survey responses flow into dashboards our managers actually read.'], mid: ['The shared inbox is excellent, but chatbot flows are limited.', 'Surveys look polished; analysis options are basic.'], neg: ['Chats occasionally got assigned to the wrong agent and customers waited.', 'Survey export broke when we crossed a few thousand responses.'] },
  { pos: ['The agent barely registers on our older laptops, which was our main worry.', 'Restoring a deleted folder took a couple of minutes during an audit scare.', 'Meetings stay stable on 4G, even for our field teams.', 'Offboarding a leaver is now a single click for credentials and access.'], mid: ['Protection feels strong, but the admin console takes time to learn.', 'Call quality is good on office networks and uneven on mobile data.'], neg: ['The agent slowed down our older machines noticeably.', 'Restores were slower than the marketing suggested.'] },
];
const groupPros = [['Easy pipeline setup', 'WhatsApp integration', 'Good lead capture', 'Helpful automation'], ['GST filing built in', 'Fast reconciliation', 'Clear financial reports', 'Statutory compliance'], ['Employee self-service app', 'Easy leave tracking', 'Quick onboarding of new joiners', 'Good biometric support'], ['Clear task ownership', 'Multi-warehouse stock', 'Offline mobile app', 'Useful dashboards'], ['Shared inbox', 'Fast first response', 'Helpful canned replies', 'Easy survey builder'], ['Light on system resources', 'Reliable restores', 'Stable video quality', 'Simple admin controls']];
const groupCons = [['Reporting could go deeper', 'Import tool is fiddly', 'Template library is small'], ['Some reports need Excel clean-up', 'Reconciliation rules need tuning', 'Multi-entity setup is complex'], ['Shift swaps are awkward', 'Review module is basic', 'Slow with very large headcount'], ['Barcode setup takes effort', 'Few third-party integrations', 'Planning views lack customisation'], ['Chatbot flows are limited', 'Analytics are basic', 'Occasional routing mistakes'], ['Admin console takes learning', 'Heavy on very old machines', 'Weak on poor mobile networks']];
const prosBank = ['Easy to set up', 'Clean, intuitive interface', 'Good value for money', 'Responsive support', 'Strong mobile app', 'Reliable performance', 'Powerful reporting', 'Flexible customisation', 'Quick onboarding', 'Works with Tally and WhatsApp', 'Regular product updates', 'Great for small teams', 'Helpful documentation', 'Regional language support'];
const consBank = ['Reporting could be more flexible', 'Mobile app lacks some features', 'Steep learning curve for advanced options', 'Some integrations are paid add-ons', 'Occasional slowness with large data', 'Limited customisation on lower plans', 'Support slower on weekends', 'Export options are limited', 'Notifications can be noisy', 'Pricing jumps between plans', 'Needs better bulk-import tools'];

function pickTitle(tone, p, g) {
  const generic = tone === 'pos' ? posTitle : tone === 'mid' ? midTitle : negTitle;
  const pt = (tone === 'pos' ? posTitleP : tone === 'mid' ? midTitleP : negTitleP).map((fn) => fn(p.name));
  const pool = [...generic, ...groupTitles[g][tone], ...pt];
  const open = pool.filter((t) => (titleCounts.get(t) || 0) < TITLE_CAP);
  const t = open.length ? pick(open) : pool.reduce((a, b) => ((titleCounts.get(a) || 0) <= (titleCounts.get(b) || 0) ? a : b));
  titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
  return t;
}

function makeReview(p, user, usedBodies) {
  const g = catBySlug[p.cats[0]].group;
  let overall = clamp(Math.round(p.q + gauss() * 0.75), 1, 5);
  if (overall <= 2 && rnd() < (p.q < 3.9 ? 0.55 : 0.25)) overall = 1;
  else if (p.q < 3.9 && overall === 3 && rnd() < 0.08) overall = 1;
  if (p.q < 4.0) { const x = rnd(); if (x < 0.09) overall = 1; else if (x < 0.19) overall = 2; }
  const dim = () => clamp(overall + pick([-1, 0, 0, 0, 1]), 1, 5);
  const tone = overall >= 4 ? 'pos' : overall === 3 ? 'mid' : 'neg';
  const ctx = { team: pick(teamSizes), biz: pick(bizTypes), city: pick(cities), role: pick(roles), months: ri(3, 30), pos: tone === 'pos' };
  const feats = sample(p.features.map((f) => f.name), 2);
  const prodBank = tone === 'pos' ? posProd : tone === 'mid' ? midProd : negProd;
  const fBank = tone === 'pos' ? featPos : tone === 'mid' ? featMid : featNeg;
  let body;
  for (let tries = 0; tries < 20; tries++) {
    const [t1, t2] = sample([...fBank.keys()], 2);
    const parts = [pick(ctxOpen)(ctx), pick(prodBank)(p), fBank[t1](feats[0]), pick(groupBody[g][tone])];
    if (rnd() < 0.65) parts.push(fBank[t2](feats[1]));
    if (rnd() < 0.5) parts.push(`We handle roughly ${ri(20, 400)} ${catBySlug[p.cats[0]].entity.toLowerCase()} a month through it.`);
    parts.push(pick(supportSent[tone]));
    if (rnd() < 0.75) parts.push(pick(valueSent[tone]));
    parts.push(pick(tone === 'pos' ? closePos : tone === 'mid' ? closeMid : closeNeg));
    body = parts.join(' ');
    if (!usedBodies.has(body)) break;
  }
  usedBodies.add(body);
  const nPros = tone === 'neg' ? ri(1, 2) : ri(2, 3), nCons = tone === 'pos' ? ri(1, 2) : ri(2, 3);
  const pros = [...sample(groupPros[g], 1), ...sample(prosBank, nPros - 1)].join('\n');
  const cons = [...sample(groupCons[g], 1), ...sample(consBank, nCons - 1)].join('\n');
  return {
    overall, features: dim(), value: dim(), support: dim(), title: pickTitle(tone, p, g), body, pros, cons,
    created: fmtDate(randDate(SEED_START, SEED_END)),
  };
}

// users pool
const users = [];
const emails = new Set();
while (users.length < 460) {
  const f = pick(firstNames), l = pick(lastNames);
  let e = `${f}.${l}`.toLowerCase();
  if (emails.has(e)) e += ri(2, 99);
  if (emails.has(e)) continue;
  emails.add(e);
  users.push({ first: f, last: l, email: `${e}@reviewers.findly.local` });
}
const reviews = [];
const usedBodies = new Set();
for (const p of products) {
  const count = p.rv !== undefined ? p.rv : ri(8, 20);
  const chosen = sample(users, count);
  for (const u of chosen) reviews.push({ slug: p.slug, email: u.email, ...makeReview(p, u, usedBodies) });
  p.reviewTarget = count;
}

// ---------- SQL ----------
const out = [];
const L = (s = '') => out.push(s);
const chunk = (arr, size) => { const r = []; for (let i = 0; i < arr.length; i += size) r.push(arr.slice(i, i + size)); return r; };
const insertValues = (header, aliasCols, joinSql, rows, size = 200) => {
  for (const c of chunk(rows, size)) {
    L(header);
    L(`    FROM (VALUES`);
    L(c.map((r) => '        ' + r).join(',\n'));
    L(`    ) AS v(${aliasCols})`);
    L(`    ${joinSql};`);
    L();
  }
};

L(`-- ============================================================
--  Findly Database — Seed Catalog (fictional vendors, products, reviews)
--  Script : 013_SeedCatalog.sql
--  Run    : after 012_CatalogEnrichment.sql
--  GENERATED by Svc-Findly/scripts/seed/generate.mjs (seed 20261216) — do not edit by hand.
--  All vendors, products and reviewers are fictional.
--  Idempotent: skipped when any Listing with CreatedBy = 'seed' exists.
-- ============================================================

USE [FindlyDb];
GO

IF NOT EXISTS (SELECT 1 FROM [fin].[Listings] WHERE [CreatedBy] = N'seed')
BEGIN
    SET NOCOUNT ON;

    -- Categories: regroup existing ones, add new ones`);
categories.forEach((c, i) => {
  const sort = c.group * 100 + i;
  L(`    IF EXISTS (SELECT 1 FROM [fin].[Categories] WHERE [Slug] = ${q(c.slug)})
        UPDATE [fin].[Categories] SET [GroupName] = ${q(groups[c.group])}, [Icon] = ${q(c.icon)}, [SortOrder] = ${sort}, [IsActive] = 1 WHERE [Slug] = ${q(c.slug)};
    ELSE
        INSERT INTO [fin].[Categories] ([Name], [Slug], [Description], [IsActive], [GroupName], [Icon], [SortOrder], [CreatedBy])
        VALUES (${q(c.name)}, ${q(c.slug)}, ${q(c.desc)}, 1, ${q(groups[c.group])}, ${q(c.icon)}, ${sort}, N'seed');`);
});
L();
L('    -- Vendors (all Verified)');
const vrows = vendors.map((v, i) => `(${q(v.first)}, ${q(v.last)}, ${q(`hello@${v.web}`)}, ${q('+91 98' + String(10000000 + i * 3777211).slice(0, 8))}, ${q(v.company)}, ${v.size}, 1, ${q('https://' + v.web)}, 2, ${q(`${ri(10, 99)}, Tech Park Road`)}, ${q(v.city)}, ${q(v.state)}, N'India', ${q(v.pin)}, N'seed')`);
L(`    INSERT INTO [fin].[Vendors] ([FirstName],[LastName],[Email],[Phone],[CompanyName],[CompanySize],[IndustryType],[WebsiteUrl],[Status],[AddressLine1],[City],[State],[Country],[PostalCode],[CreatedBy])
    VALUES
${vrows.map((r) => '        ' + r).join(',\n')};
`);

L('    -- Listings (Published)');
const lrows = products.map((p) => `(${q(`hello@${p.vendor.web}`)}, ${q(p.name)}, ${q(p.slug)}, ${q(p.tag)}, ${q(p.short)}, ${q(p.longDesc)}, ${q(`/media/logos/${p.slug}.svg`)}, ${q(p.website)}, ${q(p.demoUrl)}, ${p.yr || 2019}, ${p.pricingType}, ${n(p.startingPrice)}, ${n(p.pricePerUser)}, ${p.trialDays ? 1 : 0}, ${n(p.trialDays)}, ${p.deployment}, ${p.companySizes}, ${q(p.languages)}, ${q(p.support)}, ${p.star ? 1 : 0}, ${q(p.hq)}, ${q(p.created)})`);
L(`    INSERT INTO [fin].[Listings] ([VendorId],[Name],[Slug],[Tagline],[ShortDescription],[Description],[LogoUrl],[WebsiteUrl],[DemoUrl],[FoundedYear],[PricingType],[StartingPrice],[PricePerUser],[HasFreeTrial],[FreeTrialDays],[Status],[Deployment],[CompanySizes],[Languages],[SupportOptions],[IsFeatured],[HeadquartersCountry],[CreatedBy],[CreatedAt],[UpdatedAt])
    SELECT ven.[Id], v.nm, v.slug, v.tag, v.short, v.descr, v.logo, v.web, v.demo, v.yr, v.pt, v.sp, v.ppu, v.ht, v.td, 2, v.dep, v.sz, v.lang, v.sup, v.feat, v.hq, N'seed', CONVERT(datetime2, v.cr), CONVERT(datetime2, v.cr)
    FROM (VALUES
${lrows.map((r) => '        ' + r).join(',\n')}
    ) AS v(vem, nm, slug, tag, short, descr, logo, web, demo, yr, pt, sp, ppu, ht, td, dep, sz, lang, sup, feat, hq, cr)
    JOIN [fin].[Vendors] ven ON ven.[Email] = v.vem;
`);

L('    -- Listing <-> category');
const lcRows = [];
products.forEach((p) => p.cats.forEach((c) => lcRows.push(`(${q(p.slug)}, ${q(c)})`)));
insertValues(`    INSERT INTO [fin].[ListingCategories] ([ListingId],[CategoryId])
    SELECT l.[Id], c.[Id]`, 'slug, cat', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug\n    JOIN [fin].[Categories] c ON c.[Slug] = v.cat', lcRows);

L('    -- Screenshots');
const mRows = [];
products.forEach((p) => {
  const e = catBySlug[p.cats[0]].entity;
  [`Dashboard overview`, `${e} list`, `${e} detail view`].forEach((cap, i) => mRows.push(`(${q(p.slug)}, ${q(`/media/shots/${p.slug}-${i + 1}.svg`)}, ${q(cap)}, ${i})`));
});
insertValues(`    INSERT INTO [fin].[ListingMedia] ([ListingId],[Kind],[Url],[Caption],[SortOrder])
    SELECT l.[Id], 1, v.url, v.cap, v.so`, 'slug, url, cap, so', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug', mRows);

L('    -- Features');
const fRows = [];
products.forEach((p) => p.features.forEach((f) => fRows.push(`(${q(p.slug)}, ${q(f.group)}, ${q(f.name)})`)));
insertValues(`    INSERT INTO [fin].[ListingFeatures] ([ListingId],[GroupName],[Name],[Included])
    SELECT l.[Id], v.g, v.nm, 1`, 'slug, g, nm', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug', fRows);

L('    -- Pricing plans');
const plRows = [];
products.forEach((p) => p.planRows.forEach((pl) => plRows.push(`(${q(p.slug)}, ${q(pl.name)}, ${n(pl.price)}, ${pl.period}, ${pl.perUser}, ${q(pl.highlights)}, ${pl.popular}, ${pl.sort})`)));
insertValues(`    INSERT INTO [fin].[PricingPlans] ([ListingId],[Name],[PriceInr],[BillingPeriod],[PerUser],[Highlights],[IsPopular],[SortOrder])
    SELECT l.[Id], v.nm, v.pr, v.bp, v.pu, v.hl, v.pop, v.so`, 'slug, nm, pr, bp, pu, hl, pop, so', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug', plRows);

L('    -- Integrations');
const inRows = [];
products.forEach((p) => p.integrations.forEach((i) => inRows.push(`(${q(p.slug)}, ${q(i)})`)));
insertValues(`    INSERT INTO [fin].[ListingIntegrations] ([ListingId],[Name])
    SELECT l.[Id], v.nm`, 'slug, nm', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug', inRows);

const usedEmails = new Set(reviews.map((r) => r.email));
const uRows = [...usedEmails];

L('    -- Reviews (Approved)');
const nameOf = Object.fromEntries(users.map((u) => [u.email, `${u.first} ${u.last}`]));
const rvRows = reviews.map((r) => `(${q(r.slug)}, ${q(nameOf[r.email])}, ${q(r.email)}, ${r.overall}, ${r.features}, ${r.value}, ${r.support}, ${q(r.title)}, ${q(r.body)}, ${q(r.pros)}, ${q(r.cons)}, ${q(r.created)})`);
insertValues(`    INSERT INTO [fin].[Reviews] ([ListingId],[ReviewerName],[ReviewerEmail],[OverallRating],[FeaturesRating],[ValueForMoneyRating],[CustomerSupportRating],[Title],[Body],[Pros],[Cons],[Status],[CreatedBy],[CreatedAt],[UpdatedAt])
    SELECT l.[Id], v.nm, v.em, v.o, v.f, v.va, v.s, v.t, v.b, v.p, v.c, 2, N'seed', CONVERT(datetime2, v.cr), CONVERT(datetime2, v.cr)`, 'slug, nm, em, o, f, va, s, t, b, p, c, cr', 'JOIN [fin].[Listings] l ON l.[Slug] = v.slug', rvRows, 100);

L(`    -- Recompute aggregate ratings from approved reviews
    UPDATE l SET
        [AverageRating]         = COALESCE((SELECT CAST(AVG(CAST(r.[OverallRating] AS DECIMAL(9,4))) AS DECIMAL(3,2)) FROM [fin].[Reviews] r WHERE r.[ListingId] = l.[Id] AND r.[Status] = 2), 0),
        [FeaturesRating]        = COALESCE((SELECT CAST(AVG(CAST(r.[FeaturesRating] AS DECIMAL(9,4))) AS DECIMAL(3,2)) FROM [fin].[Reviews] r WHERE r.[ListingId] = l.[Id] AND r.[Status] = 2), 0),
        [ValueForMoneyRating]   = COALESCE((SELECT CAST(AVG(CAST(r.[ValueForMoneyRating] AS DECIMAL(9,4))) AS DECIMAL(3,2)) FROM [fin].[Reviews] r WHERE r.[ListingId] = l.[Id] AND r.[Status] = 2), 0),
        [CustomerSupportRating] = COALESCE((SELECT CAST(AVG(CAST(r.[CustomerSupportRating] AS DECIMAL(9,4))) AS DECIMAL(3,2)) FROM [fin].[Reviews] r WHERE r.[ListingId] = l.[Id] AND r.[Status] = 2), 0),
        [ReviewCount]           = (SELECT COUNT(*) FROM [fin].[Reviews] r WHERE r.[ListingId] = l.[Id] AND r.[Status] = 2)
    FROM [fin].[Listings] l
    WHERE l.[CreatedBy] = N'seed';

    PRINT 'Seeded fictional catalog';
END
GO`);
const sql = out.join('\n') + '\n';
if (/^GO$/m.test(sql.replace(/\nGO\n/g, '\n')) ) { /* only the two terminators allowed */ }
for (const f of sqlOut) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, sql); }

// ---------- SVG art ----------
const C = { bg: '#0B0806', s1: '#15100B', s2: '#1D1710', amber: '#FFB547', gold: '#FFD58A', ember: '#FF7A3D', sage: '#A8D08D', text: '#F5ECDD', muted: '#A3937D' };
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex2rgb(a).map((x, i) => Math.round(x + (hex2rgb(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');
const initials = (name) => { const caps = name.replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean); if (caps.length > 1) return (caps[0][0] + caps[1][0]).toUpperCase(); const up = name.match(/[A-Z]/g) || []; return up.length > 1 ? up[0] + up[1] : name.slice(0, 2).toUpperCase(); };

function logoSvg(p, idx) {
  const a = p.accent, d = mix(a, C.bg, 0.45), l = mix(a, '#FFFFFF', 0.25);
  const motif = [
    `<circle cx="108" cy="20" r="46" fill="${l}" opacity="0.28"/>`,
    `<path d="M0 128 L128 40 L128 128 Z" fill="${d}" opacity="0.30"/>`,
    `<rect x="-20" y="84" width="170" height="18" fill="${l}" opacity="0.22" transform="rotate(-18 64 64)"/><rect x="-20" y="106" width="170" height="10" fill="${l}" opacity="0.16" transform="rotate(-18 64 64)"/>`,
    `<circle cx="20" cy="112" r="52" fill="${d}" opacity="0.34"/>`,
  ][idx % 4];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" role="img" aria-label="${xml(p.name)} logo">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset="1" stop-color="${d}"/></linearGradient><clipPath id="c"><rect width="128" height="128" rx="30"/></clipPath></defs>
  <rect width="128" height="128" rx="30" fill="url(#g)"/>
  <g clip-path="url(#c)">${motif}</g>
  <text x="64" y="82" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${initials(p.name).length > 1 ? 52 : 64}" fill="${C.bg}">${xml(initials(p.name))}</text>
</svg>
`;
}

const pill = (x, y, w, fill, op = 1) => `<rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="${fill}" opacity="${op}"/>`;
function chrome(p, active, title) {
  const a = p.accent;
  const navItems = ['Overview', catBySlug[p.cats[0]].entity, 'Reports', 'Automations', 'Integrations', 'Settings'];
  let s = `<rect width="1280" height="800" fill="${C.bg}"/>
  <rect width="224" height="800" fill="${C.s1}"/>
  <rect x="224" width="1" height="800" fill="${C.s2}"/>
  <rect x="24" y="24" width="32" height="32" rx="9" fill="${a}"/>
  <text x="40" y="46" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="${C.bg}">${xml(initials(p.name)[0])}</text>
  <text x="68" y="46" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="17" fill="${C.text}">${xml(p.name)}</text>`;
  navItems.forEach((nm, i) => {
    const y = 96 + i * 46;
    const on = i === active;
    s += `<rect x="12" y="${y}" width="200" height="38" rx="10" fill="${on ? a : C.s2}" opacity="${on ? 0.18 : 0.0}"/>
  <rect x="26" y="${y + 12}" width="14" height="14" rx="4" fill="${on ? a : C.muted}" opacity="${on ? 1 : 0.5}"/>
  <text x="52" y="${y + 24}" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="${on ? 700 : 400}" fill="${on ? C.text : C.muted}">${xml(nm)}</text>`;
  });
  s += `<rect x="16" y="716" width="192" height="64" rx="14" fill="${C.s2}"/><circle cx="46" cy="748" r="16" fill="${p.accent}" opacity="0.8"/>${pill(72, 738, 90, C.text, 0.7)}${pill(72, 756, 60, C.muted, 0.6)}
  <rect x="225" width="1055" height="72" fill="${C.s1}"/>
  <text x="256" y="45" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="22" fill="${C.text}">${xml(title)}</text>
  <rect x="800" y="20" width="260" height="32" rx="16" fill="${C.s2}"/><circle cx="820" cy="36" r="6" fill="none" stroke="${C.muted}" stroke-width="2"/>${pill(836, 32, 100, C.muted, 0.5)}
  <rect x="1084" y="20" width="108" height="32" rx="16" fill="${a}"/><text x="1138" y="41" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="13" fill="${C.bg}">+ New</text>
  <circle cx="1232" cy="36" r="17" fill="${C.s2}" stroke="${a}" stroke-width="2"/>`;
  return s;
}
const wrap = (p, label, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 800" width="1280" height="800" role="img" aria-label="${xml(p.name)} ${xml(label)}">\n  ${inner}\n</svg>\n`;
const statuses = [C.sage, C.amber, C.ember];
const kpiLabels = ['Active', 'This month', 'Conversion', 'Avg. response', 'Open', 'Resolved', 'Revenue', 'Growth'];

function shotDashboard(p) {
  const a = p.accent, ent = catBySlug[p.cats[0]].entity;
  let s = chrome(p, 0, 'Overview');
  for (let i = 0; i < 4; i++) {
    const x = 256 + i * 252, lab = kpiLabels[(i * 2 + (p.name.length % 2)) % 8];
    s += `<rect x="${x}" y="104" width="232" height="116" rx="16" fill="${C.s1}" stroke="${C.s2}"/>
  <text x="${x + 20}" y="138" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="${C.muted}">${lab} ${i === 0 ? xml(ent) : ''}</text>
  <text x="${x + 20}" y="180" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="32" fill="${C.text}">${[String(ri(12, 99)), ri(2, 48) + '.' + ri(1, 9) + 'K', ri(12, 78) + '%', ri(1, 5) + '.' + ri(1, 9) + 'h'][i]}</text>
  <rect x="${x + 20}" y="196" width="${ri(40, 80)}" height="6" rx="3" fill="${i % 2 ? C.sage : a}" opacity="0.85"/>`;
  }
  // bar chart
  s += `<rect x="256" y="244" width="600" height="300" rx="16" fill="${C.s1}" stroke="${C.s2}"/><text x="280" y="278" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="16" fill="${C.text}">${xml(ent)} per month</text>`;
  for (let i = 0; i < 12; i++) {
    const h = ri(50, 190); s += `<rect x="${284 + i * 46}" y="${512 - h}" width="28" height="${h}" rx="6" fill="${i === 9 ? C.gold : a}" opacity="${i === 9 ? 1 : 0.35 + (h / 190) * 0.55}"/>`;
  }
  // line chart
  const pts = Array.from({ length: 8 }, (_, i) => [900 + i * 48, 500 - ri(40, 190)]);
  const line = pts.map((pt) => pt.join(',')).join(' ');
  s += `<rect x="880" y="244" width="344" height="300" rx="16" fill="${C.s1}" stroke="${C.s2}"/><text x="904" y="278" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="16" fill="${C.text}">Trend</text>
  <polygon points="${pts[0][0]},512 ${line} ${pts[7][0]},512" fill="${a}" opacity="0.15"/><polyline points="${line}" fill="none" stroke="${a}" stroke-width="3" stroke-linejoin="round"/>${pts.map((pt) => `<circle cx="${pt[0]}" cy="${pt[1]}" r="4" fill="${C.gold}"/>`).join('')}`;
  // table
  s += `<rect x="256" y="568" width="968" height="212" rx="16" fill="${C.s1}" stroke="${C.s2}"/>`;
  for (let r = 0; r < 4; r++) {
    const y = 594 + r * 44;
    s += `<circle cx="290" cy="${y + 14}" r="14" fill="${a}" opacity="${0.35 + r * 0.12}"/>${pill(318, y + 4, ri(110, 190), C.text, 0.75)}${pill(318, y + 20, ri(60, 110), C.muted, 0.5)}${pill(640, y + 10, 90, C.muted, 0.5)}${pill(800, y + 10, 70, C.muted, 0.5)}<rect x="1060" y="${y + 4}" width="80" height="22" rx="11" fill="${statuses[r % 3]}" opacity="0.22"/><rect x="1072" y="${y + 12}" width="56" height="6" rx="3" fill="${statuses[r % 3]}"/>`;
  }
  return wrap(p, 'dashboard', s);
}
function shotList(p) {
  const a = p.accent, ent = catBySlug[p.cats[0]].entity;
  let s = chrome(p, 1, ent);
  ['All', 'Open', 'In progress', 'Closed', 'Archived'].forEach((t, i) => {
    const x = 256 + i * 112; s += `<rect x="${x}" y="96" width="${i === 0 ? 76 : 100}" height="34" rx="17" fill="${i === 0 ? a : C.s1}" ${i === 0 ? '' : `stroke="${C.s2}"`}/><text x="${x + (i === 0 ? 38 : 50)}" y="118" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="13" font-weight="${i === 0 ? 700 : 400}" fill="${i === 0 ? C.bg : C.muted}">${t}</text>`;
  });
  s += `<rect x="1060" y="96" width="164" height="34" rx="10" fill="${C.s1}" stroke="${C.s2}"/>${pill(1076, 109, 90, C.muted, 0.5)}
  <rect x="256" y="148" width="968" height="40" rx="12" fill="${C.s2}"/>`;
  ['Name', 'Owner', 'Stage', 'Updated', 'Status'].forEach((h, i) => { s += `<text x="${[300, 560, 720, 880, 1080][i]}" y="173" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="${C.muted}" letter-spacing="1">${h.toUpperCase()}</text>`; });
  for (let r = 0; r < 11; r++) {
    const y = 200 + r * 50, hi = r === 2;
    s += `<rect x="256" y="${y}" width="968" height="46" rx="10" fill="${hi ? a : C.s1}" opacity="${hi ? 0.14 : 1}"/><rect x="274" y="${y + 15}" width="16" height="16" rx="4" fill="none" stroke="${C.muted}" opacity="0.6"/>
  <circle cx="324" cy="${y + 23}" r="14" fill="${a}" opacity="${0.3 + (r % 5) * 0.12}"/>${pill(350, y + 11, ri(120, 190), C.text, 0.8)}${pill(350, y + 27, ri(70, 120), C.muted, 0.45)}
  <circle cx="574" cy="${y + 23}" r="10" fill="${C.muted}" opacity="0.5"/>${pill(592, y + 19, ri(60, 90), C.muted, 0.6)}${pill(720, y + 19, ri(60, 100), C.gold, 0.5)}${pill(880, y + 19, 80, C.muted, 0.5)}
  <rect x="1076" y="${y + 12}" width="84" height="22" rx="11" fill="${statuses[r % 3]}" opacity="0.2"/><rect x="1090" y="${y + 20}" width="${40 + (r % 3) * 8}" height="6" rx="3" fill="${statuses[r % 3]}"/>`;
  }
  s += `<text x="256" y="772" font-family="Helvetica, Arial, sans-serif" font-size="13" fill="${C.muted}">Showing 1-11 of ${ri(40, 480)}</text>`;
  return wrap(p, 'list view', s);
}
function shotDetail(p) {
  const a = p.accent, ent = catBySlug[p.cats[0]].entity;
  let s = chrome(p, 1, `${ent} / #${ri(1000, 9999)}`);
  s += `<rect x="256" y="96" width="640" height="160" rx="16" fill="${C.s1}" stroke="${C.s2}"/><circle cx="318" cy="176" r="40" fill="${a}" opacity="0.85"/><text x="318" y="190" text-anchor="middle" font-family="Georgia, serif" font-size="38" font-weight="700" fill="${C.bg}">${xml(initials(p.name)[0])}</text>
  ${pill(380, 140, 220, C.text, 0.85)}${pill(380, 164, 150, C.muted, 0.55)}
  ${['Active', 'Priority', 'Renewal'].map((t, i) => `<rect x="${380 + i * 92}" y="196" width="80" height="28" rx="14" fill="${statuses[i]}" opacity="0.2"/><text x="${420 + i * 92}" y="215" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="${statuses[i]}">${t}</text>`).join('')}`;
  ['Activity', 'Notes', 'Files', 'History'].forEach((t, i) => { s += `<text x="${268 + i * 90}" y="292" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="${i === 0 ? 700 : 400}" fill="${i === 0 ? C.text : C.muted}">${t}</text>`; });
  s += `<rect x="268" y="302" width="64" height="3" rx="2" fill="${a}"/><rect x="256" y="306" width="640" height="1" fill="${C.s2}"/>`;
  for (let i = 0; i < 6; i++) {
    const y = 332 + i * 72;
    s += `<circle cx="282" cy="${y + 10}" r="8" fill="${i === 0 ? a : C.s2}" stroke="${a}" stroke-width="2"/>${i < 5 ? `<rect x="281" y="${y + 20}" width="2" height="48" fill="${C.s2}"/>` : ''}
  <rect x="312" y="${y - 8}" width="584" height="56" rx="12" fill="${C.s1}" stroke="${C.s2}"/>${pill(330, y + 4, ri(180, 330), C.text, 0.75)}${pill(330, y + 24, ri(100, 220), C.muted, 0.45)}${pill(820, y + 4, 56, C.muted, 0.4)}`;
  }
  // right column: donut + stats
  const segs = [[0.45, a], [0.3, C.gold], [0.15, C.sage], [0.1, C.ember]];
  let off = 0;
  s += `<rect x="920" y="96" width="304" height="300" rx="16" fill="${C.s1}" stroke="${C.s2}"/><text x="944" y="130" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="16" fill="${C.text}">Breakdown</text>`;
  const circ = 2 * Math.PI * 62;
  segs.forEach(([f, col]) => { s += `<circle cx="1072" cy="256" r="62" fill="none" stroke="${col}" stroke-width="26" stroke-dasharray="${(f * circ - 3).toFixed(1)} ${(circ - f * circ + 3).toFixed(1)}" stroke-dashoffset="${(-off * circ).toFixed(1)}" transform="rotate(-90 1072 256)"/>`; off += f; });
  s += `<text x="1072" y="266" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="26" fill="${C.text}">${ri(55, 98)}%</text>`;
  s += `<rect x="920" y="416" width="304" height="364" rx="16" fill="${C.s1}" stroke="${C.s2}"/><text x="944" y="450" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="16" fill="${C.text}">Details</text>`;
  for (let i = 0; i < 6; i++) {
    const y = 478 + i * 48;
    s += `${pill(944, y + 8, 70, C.muted, 0.55)}<rect x="1040" y="${y + 4}" width="160" height="16" rx="8" fill="${C.s2}"/><rect x="1040" y="${y + 4}" width="${ri(40, 160)}" height="16" rx="8" fill="${i % 2 ? a : C.gold}" opacity="0.8"/>`;
  }
  return wrap(p, 'detail view', s);
}

for (const d of [logoDir, shotDir]) {
  mkdirSync(d, { recursive: true });
  for (const f of readdirSync(d)) if (f.endsWith('.svg')) unlinkSync(resolve(d, f));
}
products.forEach((p, i) => {
  writeFileSync(resolve(logoDir, `${p.slug}.svg`), logoSvg(p, i));
  [shotDashboard, shotList, shotDetail].forEach((fn, k) => writeFileSync(resolve(shotDir, `${p.slug}-${k + 1}.svg`), fn(p)));
});

console.log(`SQL: ${sqlOut.join(' + ')}`);
console.log(`vendors=${vendors.length} categories=${categories.length} products=${products.length} reviews=${reviews.length} reviewers=${uRows.length} logos=${readdirSync(logoDir).length} shots=${readdirSync(shotDir).length}`);
{
  const dist = [0, 0, 0, 0, 0, 0];
  reviews.forEach((r) => dist[r.overall]++);
  console.log(`titles distinct=${titleCounts.size} max-frequency=${Math.max(...titleCounts.values())} rating distribution 1..5=${dist.slice(1).join('/')}`);
}
