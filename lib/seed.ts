import 'server-only';
import { randomUUID } from 'node:crypto';
import type BetterSqlite3 from 'better-sqlite3';
import { encrypt, fingerprint } from './vault';
import { scoreStrength, generatePassword, DEFAULT_GEN } from './passwords';
import { syncAlerts } from './alerts';

const id = () => randomUUID().replace(/-/g, '');
const days = (n: number) => Date.now() - n * 86_400_000;

const PEOPLE = [
  { name: 'Aysel Mammadova', email: 'aysel@company.test', team: 'Engineering', role: 'admin' },
  { name: 'David Chen', email: 'david@company.test', team: 'Engineering', role: 'member' },
  { name: 'Lena Fischer', email: 'lena@company.test', team: 'Finance', role: 'member' },
  { name: 'Omar Farid', email: 'omar@company.test', team: 'Operations', role: 'member' },
  { name: 'Sara Quinn', email: 'sara@company.test', team: 'Engineering', role: 'member' },
  { name: 'Marco Rossi', email: 'marco@company.test', team: 'Finance', role: 'member' },
  { name: 'Nina Patel', email: 'nina@company.test', team: 'Operations', role: 'member' },
];

export function ensureSeeded(d: BetterSqlite3.Database) {
  const empty = (d.prepare('SELECT COUNT(*) c FROM employees').get() as { c: number }).c === 0;
  if (empty) seedDemo(d);
}

export function seedDemo(d: BetterSqlite3.Database) {
  const strong = () => generatePassword(DEFAULT_GEN);
  const reused = 'Sh4red-Server-Pw!'; // deliberately reused across two entries

  const empIds: string[] = [];
  const insEmp = d.prepare('INSERT INTO employees(id,name,email,team,role,created_at) VALUES(?,?,?,?,?,?)');
  for (const p of PEOPLE) {
    const eid = id();
    empIds.push(eid);
    insEmp.run(eid, p.name, p.email, p.team, p.role, days(120));
  }

  // [title, username, url, category, ownerIdx, secret, rotatedDaysAgo]
  const rows: [string, string, string, string, number, string, number][] = [
    ['AWS Root Account', 'root@company.test', 'console.aws.amazon.com', 'Infrastructure', 0, strong(), 20],
    ['GitHub Organization', 'company-bot', 'github.com/company', 'SaaS', 1, strong(), 12],
    ['Production Postgres', 'app_prod', 'db-prod.internal:5432', 'Database', 3, strong(), 8],
    ['Stripe Live', 'finance@company.test', 'dashboard.stripe.com', 'Finance', 2, strong(), 30],
    ['Cloudflare', 'ops@company.test', 'dash.cloudflare.com', 'Infrastructure', 3, strong(), 45],
    ['Datadog', 'observability@company.test', 'app.datadoghq.com', 'SaaS', 4, strong(), 16],
    ['SendGrid', 'mailer@company.test', 'app.sendgrid.com', 'Email', 1, strong(), 25],
    ['Figma Team', 'design@company.test', 'figma.com/company', 'SaaS', 4, 'DesignTeam2023', 60],
    ['Company Twitter', 'social@company.test', 'twitter.com/company', 'Social', 6, 'company2020', 90],
    ['Office Wi-Fi', 'guest', 'router.local', 'General', 6, 'office123', 200],
    ['Staging Server', 'deploy', 'staging.internal', 'Infrastructure', 1, reused, 40],
    ['Backup Server', 'backup', 'backup.internal', 'Infrastructure', 3, reused, 75],
    ['QuickBooks', 'marco@company.test', 'quickbooks.intuit.com', 'Finance', 5, strong(), 220],
    ['Zoom Business', 'meetings@company.test', 'zoom.us', 'SaaS', 0, 'Zoom!Meetings9', 35],
  ];

  const insEntry = d.prepare(
    `INSERT INTO entries(id,title,username,url,category,notes,secret_cipher,secret_fp,strength,owner_id,created_at,updated_at,rotated_at)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  );
  const insShare = d.prepare('INSERT INTO shares(id,entry_id,employee_id,can_reveal,created_at) VALUES(?,?,?,?,?)');
  const insAudit = d.prepare('INSERT INTO audit(actor,action,entry_id,entry_title,detail,ip,at) VALUES(?,?,?,?,?,?,?)');

  const entryIds: string[] = [];
  d.transaction(() => {
    rows.forEach((r, i) => {
      const [title, username, url, category, ownerIdx, secret, rotatedDays] = r;
      const eid = id();
      entryIds.push(eid);
      const created = days(rotatedDays + 5);
      insEntry.run(
        eid, title, username, url, category, '',
        encrypt(secret), fingerprint(secret), scoreStrength(secret),
        empIds[ownerIdx], created, days(rotatedDays), days(rotatedDays),
      );
      insAudit.run(PEOPLE[ownerIdx].name, 'create', eid, title, `entry created (${category})`, '203.0.113.10', created);

      // share the first several entries with a couple of teammates
      if (i < 9) {
        const a = empIds[(i + 1) % empIds.length];
        const b = empIds[(i + 3) % empIds.length];
        insShare.run(id(), eid, a, 1, days(rotatedDays - 1));
        if (i % 2 === 0) insShare.run(id(), eid, b, i % 3 === 0 ? 0 : 1, days(rotatedDays - 2));
      }
    });

    // backfilled "who viewed" history
    const actions: [string, string][] = [
      ['reveal', 'secret decrypted and shown'],
      ['view', 'entry opened'],
      ['reveal', 'secret decrypted and shown'],
    ];
    for (let dch = 9; dch >= 0; dch--) {
      const count = 2 + (dch % 4);
      for (let k = 0; k < count; k++) {
        const who = PEOPLE[(dch + k) % PEOPLE.length].name;
        const ei = (dch * 3 + k) % entryIds.length;
        const [act, det] = actions[(dch + k) % actions.length];
        insAudit.run(who, act, entryIds[ei], rows[ei][0], det, `203.0.113.${20 + ((dch + k) % 200)}`, days(dch) + k * 360000);
      }
    }
  })();

  syncAlerts(d);
}
