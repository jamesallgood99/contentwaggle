import React from 'react';
import { Icon } from './ui.jsx';
import { fmtDateTime, fmtDate, fmtSecs, days } from '../lib/model.js';

/** Turn *bold* into <b>. */
export const rich = (t) => t.split(/(\*[^*]+\*)/g).map((s, i) => (s.startsWith('*') && s.endsWith('*') ? <b key={i}>{s.slice(1, -1)}</b> : s));

/** Every DM ContentWaggle would have sent from the demo data, plus what the visitor caused. */
export function buildSlack({ data, assets, flags, prospects, extra, today }) {
  const out = [];
  const pName = (email) => prospects.find((p) => p.email === email);
  for (const a of assets) {
    if (a.status === 'pending') out.push({ id: `ap-${a.id}`, to: a.owner, at: `${a.created}T09:00`, kind: 'approve', asset: a.id, text: `New file in *${a.folder === 'external' ? 'external-access' : 'internal-only'}*: *${a.title}*. I wrote a summary and suggested tags. Approve it to make it visible to reps, or set a go-live date.` });
    if (a.status === 'review') out.push({ id: `rv-${a.id}`, to: a.owner, at: `${today}T08:00`, kind: 'review', asset: a.id, text: `*${a.title}* is ${a.overdueDays} day${a.overdueDays === 1 ? '' : 's'} past its review date (every ${a.interval} days). Confirm it's current, upload a new version or retire it.` });
    if (a.status === 'scheduled') out.push({ id: `sc-${a.id}`, to: a.owner, at: `${a.approved}T09:30`, kind: 'scheduled', asset: a.id, text: `*${a.title}* is approved and scheduled to go live on ${fmtDate(a.go_live)}. It stays hidden from reps until then, and I'll tell you when it's live.` });
  }
  const owners = [...new Set(assets.map((a) => a.owner))];
  for (const o of owners) {
    const soon = assets.filter((a) => a.owner === o && a.dueSoon);
    if (soon.length) out.push({ id: `dg-${o}`, to: o, at: `${today}T07:30`, kind: 'digest', text: `Daily digest: ${soon.length} asset${soon.length > 1 ? 's' : ''} due for review in the next two weeks: ${soon.map((a) => `*${a.title}* (${fmtDate(a.nextReview)})`).join(', ')}.` });
  }
  for (const f of flags.filter((x) => x.state === 'open')) {
    out.push({ id: `st-${f.id}`, to: f.asset.owner, at: `${f.fact.date}T10:00`, kind: 'stale', asset: f.asset.id, text: `Stale claim in *${f.asset.title}*, page ${f.page}: “${f.text}”. Hivemind now says: ${f.fact.fact}` });
  }
  for (const l of data.links) {
    const a = assets.find((x) => x.id === l.asset);
    const p = pName(l.prospect);
    const who = p?.name ?? l.prospect;
    let seen = 0;
    for (const e of l.events) {
      if (e.kind === 'scan') continue;
      if (e.kind === 'redirect') { out.push({ id: `rd-${l.id}-${e.at}`, to: l.rep, at: e.at, kind: 'open', link: l.id, text: `${who} clicked your link to *${a.title}*, which has been retired. They were shown the current version instead.` }); continue; }
      const top = e.pages ? e.pages.indexOf(Math.max(...e.pages)) : -1;
      out.push({
        id: `op-${l.id}-${e.at}`, to: l.rep, at: e.at, kind: 'open', link: l.id,
        text: e.forward
          ? `Someone new opened *${a.title}*, sent to ${who} (${e.device}, ${e.where}). It looks forwarded. Want to add them to the ${p?.deal || 'deal'} in HubSpot?`
          : `${who}${p?.company ? ` (${p.company})` : ''} ${seen === 0 ? 'opened' : 'opened again'}: *${a.title}*.`,
        thread: top >= 0 ? [`They spent the most time on page ${top + 1}, “${a.pages[top].h}” (${fmtSecs(e.pages[top])}), and saw ${e.pages.filter((s) => s > 0).length} of ${e.pages.length} pages.`] : [],
      });
      seen++;
    }
  }
  return [...out, ...extra].sort((a, b) => (a.at < b.at ? 1 : -1));
}

const KIND = {
  approve: ['check', 'Needs approval'], review: ['clock', 'Review due'], scheduled: ['clock', 'Scheduled'], digest: ['book', 'Digest'],
  stale: ['flag', 'Stale claim'], live: ['launch', 'Went live'], reassign: ['people', 'Ownership'], open: ['adopt', 'Prospect signal'],
};

export default function SlackPanel({ messages, me, today, setOpenAsset, go }) {
  return (
    <div className="slack">
      <div className="slack-head">
        <span className="slack-bot"><Icon name="talk" /></span>
        <div><b>ContentWaggle</b><small>Direct message with {me.name}</small></div>
      </div>
      {messages.length === 0 && <p className="empty">Nothing yet. ContentWaggle only messages you about content you own or links you sent.</p>}
      <ol className="slack-list">
        {messages.map((m) => {
          const [icon, label] = KIND[m.kind] ?? ['talk', 'Note'];
          const age = days(m.at.slice(0, 10), today);
          return (
            <li key={m.id} className={`slack-msg k-${m.kind}`}>
              <span className="slack-ico"><Icon name={icon} /></span>
              <div>
                <div className="slack-meta"><b>ContentWaggle</b><span className="chip neutral">{label}</span><small>{age === 0 ? 'Today' : fmtDate(m.at)} · {fmtDateTime(m.at).split(', ')[1]}</small></div>
                <p>{rich(m.text)}</p>
                {(m.thread ?? []).map((t, i) => <p key={i} className="slack-thread">{t}</p>)}
                <div className="slack-actions">
                  {m.asset && me.role === 'pmm' && <button className="btn small" onClick={() => setOpenAsset(m.asset)}>{m.kind === 'approve' ? 'Review and approve' : 'Open asset'}</button>}
                  {m.link && me.role === 'rep' && <button className="btn small" onClick={() => go('links')}>See the link</button>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
