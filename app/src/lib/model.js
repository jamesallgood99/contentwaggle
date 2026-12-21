// Derived state for the demo: statuses, review dates, usage and signals.
// Every function is pure; App.jsx keeps the visitor's changes and passes them in.

export const DAY = 864e5;
export const toDate = (s) => new Date(`${s.length <= 10 ? `${s}T12:00` : s}`);
export const days = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY);
export const addDays = (s, n) => new Date(toDate(s).getTime() + n * DAY).toISOString().slice(0, 10);

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = (s) => { if (!s) return ''; const d = toDate(s); return `${MONTHS[d.getMonth()]} ${d.getDate()}`; };
export const fmtDateTime = (s) => { const d = toDate(s); const h = d.getHours(); return `${fmtDate(s)}, ${((h + 11) % 12) + 1}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
export const fmtSecs = (n) => (n >= 60 ? `${Math.floor(n / 60)}m ${String(n % 60).padStart(2, '0')}s` : `${n}s`);
export const ageText = (from, today) => { const d = days(from, today); if (d < 1) return 'today'; if (d < 60) return `${d}d`; if (d < 365) return `${Math.round(d / 30)}mo`; return `${(d / 365).toFixed(1)}y`; };

export const STATUS = {
  pending: { label: 'Pending approval', tone: 'flag' },
  scheduled: { label: 'Scheduled', tone: 'c' },
  live: { label: 'Live', tone: 'b' },
  review: { label: 'Review due', tone: 'hi' },
  obsolete: { label: 'Obsolete', tone: 'lo' },
};

/** Apply the visitor's overrides on top of the demo data, then work out dates and the effective status. */
export function assetView(a, { settings, today, edits = {} }) {
  const x = { ...a, ...(edits[a.id] ?? {}) };
  const interval = x.review_days ?? settings.review_days;
  const nextReview = x.last_reviewed ? addDays(x.last_reviewed, interval) : null;
  let status = x.status;
  if (status === 'scheduled' && x.go_live && x.go_live <= today) status = 'live';
  const reviewDue = status === 'live' && nextReview && nextReview <= today;
  return {
    ...x,
    interval,
    usesDefault: x.review_days == null,
    nextReview,
    status: reviewDue ? 'review' : status,
    baseStatus: status,
    overdueDays: reviewDue ? days(nextReview, today) : 0,
    dueSoon: status === 'live' && nextReview && !reviewDue && days(today, nextReview) <= settings.lead_days,
    visibleToReps: status === 'live' || reviewDue,
    sendable: (status === 'live' || reviewDue) && x.folder === 'external',
  };
}

export const allTags = (a) => [...a.tags.product, ...a.tags.stage, ...a.tags.competitor, ...a.tags.persona, ...a.tags.industry];

/** Opens, scans and redirects for one link, plus the visitor's simulated events. */
export function linkView(l, extra = {}) {
  const events = [...l.events, ...(extra[l.id] ?? [])].sort((a, b) => (a.at < b.at ? -1 : 1));
  const opens = events.filter((e) => e.kind === 'open');
  return {
    ...l,
    events,
    opens,
    scans: events.filter((e) => e.kind === 'scan'),
    redirects: events.filter((e) => e.kind === 'redirect'),
    lastOpen: opens.at(-1)?.at ?? null,
    forwarded: opens.some((e) => e.forward),
  };
}

/** Per-asset usage: internal viewers, links, prospect opens and average seconds per page. */
export function usage(asset, links, people) {
  const mine = links.filter((l) => l.asset === asset.id);
  const opens = mine.flatMap((l) => l.opens);
  const n = asset.pages.length;
  const totals = Array.from({ length: n }, (_, i) => opens.reduce((s, o) => s + (o.pages?.[i] ?? 0), 0));
  const avg = totals.map((t) => (opens.length ? Math.round(t / opens.length) : 0));
  const viewers = [...new Set((asset.internal_views ?? []).map(([u]) => u))].map((u) => people.find((p) => p.id === u)?.name);
  return {
    internal: (asset.internal_views ?? []).length,
    viewers,
    lastInternal: (asset.internal_views ?? []).map(([, d]) => d).sort().at(-1) ?? null,
    links: mine.length,
    opens: opens.length,
    scans: mine.reduce((s, l) => s + l.scans.length, 0),
    lastOpen: opens.map((o) => o.at).sort().at(-1) ?? null,
    avg,
    top: avg.length ? avg.indexOf(Math.max(...avg)) : -1,
  };
}

/** Stale claims from Hivemind fact changes, minus the ones the visitor resolved. */
export function staleFlags(facts, assets, resolved = {}) {
  const out = [];
  for (const f of facts) {
    f.flags.forEach((fl, i) => {
      const a = assets.find((x) => x.id === fl.asset);
      if (!a) return;
      const id = `${f.id}-${i}`;
      out.push({ id, fact: f, ...fl, asset: a, state: a.baseStatus === 'obsolete' ? 'retired' : (resolved[id] ?? 'open') });
    });
  }
  return out;
}

const CODE = 'abcdefghjkmnpqrstuvwxyz23456789';
export function newCode(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let s = '';
  for (let i = 0; i < 6; i++) { s += CODE[Math.abs(h) % CODE.length]; h = Math.imul(h ^ (i + 7), 16777619); }
  return s;
}

export const nameFromEmail = (email) => {
  const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
  return local.split(' ').filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || email;
};
export const companyFromEmail = (email) => {
  const d = (email.split('@')[1] ?? '').split('.')[0] ?? '';
  return d ? d[0].toUpperCase() + d.slice(1) : '';
};
export const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
