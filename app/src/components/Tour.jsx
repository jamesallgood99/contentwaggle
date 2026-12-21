import React, { useEffect, useState } from 'react';
import { Icon } from './ui.jsx';
import { fmtSecs } from '../lib/model.js';

// Product tour for the public demo, in the same shape as the other PMM OS tools: an intro and the
// four features worth seeing. Opens on a first visit or with ?tour; the ribbon button reopens it.
// Every number comes from the demo data.

const SEEN_KEY = 'contentwaggle-tour-seen';
const seen = () => { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ } };

function Intro({ assets }) {
  const modes = [
    ['upload', 'Watched folders', 'Drop a file in Drive; it\'s summarized, tagged and sent for approval'],
    ['clock', 'Lifecycle', 'Pending, scheduled, live, review due, obsolete'],
    ['flag', 'Stale claims', 'Hivemind facts change; old claims get flagged'],
    ['docs', 'Sales library', 'Live content only, by stage, persona and competitor'],
    ['send', 'Tracked links', 'One per prospect; opens go to Slack and HubSpot'],
    ['adopt', 'Page time', 'Which slide the buyer actually read'],
  ];
  return (
    <div className="cwt-intro">
      <div className="cwt-big"><b>{assets.length}</b><span>assets, two folders,<br />one source of truth</span></div>
      <ul className="cwt-modes">{modes.map(([i, n, w]) => <li key={n}><Icon name={i} /><b>{n}</b><span>{w}</span></li>)}</ul>
    </div>
  );
}

function Lifecycle() {
  const s = [['Pending approval', 'flag'], ['Scheduled', 'c'], ['Live', 'b'], ['Review due', 'hi'], ['Obsolete', 'lo']];
  return (
    <div className="cwt-flow">
      {s.map(([l, t], i) => <React.Fragment key={l}><span className={`chip st-${t}`}>{l}</span>{i < s.length - 1 && <span className="cwt-arrow">→</span>}</React.Fragment>)}
      <p className="note" style={{ gridColumn: '1 / -1', marginTop: 12 }}>Reps only ever see live content. Scheduled content stays hidden until its date.</p>
    </div>
  );
}

function Stale({ flags }) {
  const f = flags.find((x) => x.asset.id === 'a2') ?? flags[0];
  return (
    <div className="cwt-stale">
      <div className="cwt-fact"><Icon name="flag" /><span><b>Hivemind:</b> {f.fact.fact}</span></div>
      <div className="cwt-claim"><small>{f.asset.title}, page {f.page}</small><s>{f.text}</s><span>{f.suggest}</span></div>
      <p className="note">{flags.filter((x) => x.state === 'open').length} live assets contradict Hivemind right now.</p>
    </div>
  );
}

function Send() {
  return (
    <div className="cwt-send">
      <div className="cwt-field">elena.ruiz@brightwaterfoods.example</div>
      <div className="cwt-link"><Icon name="lock" />view.acme.example/k3v9qe</div>
      <ul>
        <li><Icon name="check" />One tracked link per asset, per prospect</li>
        <li><Icon name="check" />New contacts created in HubSpot automatically</li>
        <li><Icon name="check" />Security-scanner clicks filtered out</li>
      </ul>
    </div>
  );
}

function Signal({ assets, links }) {
  const l = links.find((x) => x.id === 'l1');
  const a = assets.find((x) => x.id === l.asset);
  const o = l.opens[0];
  const max = Math.max(...o.pages);
  return (
    <div className="cwt-signal">
      <div className="cwt-dm"><b>ContentWaggle</b> Elena Ruiz (Brightwater Foods) opened: <b>{a.title}</b>.<small>They spent the most time on page {o.pages.indexOf(max) + 1}, “{a.pages[o.pages.indexOf(max)].h}”.</small></div>
      <div className="cwt-bars">{a.pages.map((p, i) => <div key={i}><span>{i + 1}. {p.h}</span><i style={{ width: `${(o.pages[i] / max) * 100}%` }} /><b>{fmtSecs(o.pages[i])}</b></div>)}</div>
    </div>
  );
}

export default function Tour({ assets, links, flags, onGo, quiet }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).has('tour');
    if (q || (!seen() && !quiet)) setOpen(true);
    const onClick = (e) => { if (e.target.closest?.('[data-tour-open]')) { setI(0); setOpen(true); } };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') setI((x) => Math.min(steps.length - 1, x + 1)); if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1)); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  const close = () => { markSeen(); setOpen(false); };
  const steps = [
    { kicker: 'ContentWaggle', title: 'Sales enablement content that knows when it\'s stale, and who opened it', body: 'ContentWaggle is the enablement layer of the Product Marketing OS. Files stay in Google Drive. ContentWaggle tracks each one from drop to retirement, puts only current content in front of reps, and tells the team when a buyer actually reads it.', visual: <Intro assets={assets} /> },
    { kicker: '1 · Lifecycle', title: 'Drop a file in a folder. ContentWaggle does the rest', body: 'Two watched folders set the audience: internal-only or external-access. A new file is timestamped, locked down, snapshotted, summarized and tagged, and its creator gets a Slack DM to approve it or schedule a go-live date. Each asset has its own review schedule, and only its owner gets its reminders.', visual: <Lifecycle />, cta: ['Drop a file in a watched folder', 'u1', 'folders'] },
    { kicker: '2 · Stale claims', title: 'When a fact changes in Hivemind, old claims get flagged', body: 'Review schedules work on dates. Stale claim detection works on facts. A competitor raises prices or a launch changes the CFO message, and every live asset that still says the old thing goes to its owner with the page, the new fact and a suggested rewrite.', visual: <Stale flags={flags} />, cta: ['See the stale claims', 'u1', 'stale'] },
    { kicker: '3 · Tracked links', title: 'Reps send live content as tracked links, one per prospect', body: 'The sales library shows only live content, filtered by stage, persona and competitor. Internal-only assets can be read but never sent. A rep enters the prospect\'s email and gets a link for each asset; if HubSpot doesn\'t know the contact, ContentWaggle creates it.', visual: <Send />, cta: ['Send content as Sam Lee', 'u3', 'library'] },
    { kicker: '4 · Signals', title: 'Every open reaches the rep in Slack, with the page they read', body: 'When a prospect opens a link, the rep gets a Slack DM and HubSpot gets a timeline event. Page timing shows which slide they lingered on. A new device and city flags a likely forward to someone on the buying committee. Retired content shows the current version instead.', visual: <Signal assets={assets} links={links} />, cta: ['Open a link as the prospect', 'u3', 'links'] },
  ];
  if (!open) return null;
  const s = steps[i];
  return (
    <div className="tour">
      <div className="tour-backdrop" onClick={close} />
      <div className={`tour-dialog ${i === 0 ? 'is-intro' : ''}`} role="dialog" aria-modal="true" aria-label="Product tour">
        <div className="tour-bar"><span className="tour-kicker">{s.kicker}</span><button className="btn ghost small" onClick={close} aria-label="Close the tour"><Icon name="close" /></button></div>
        <div className="tour-visual" key={i}>{s.visual}</div>
        <div className="tour-copy">
          <h2>{s.title}</h2>
          <p>{s.body}</p>
          {s.cta && <button className="tour-cta" onClick={() => { close(); onGo(s.cta[1], s.cta[2]); }}>{s.cta[0]} →</button>}
        </div>
        <div className="tour-foot">
          <ol className="tour-steps">{steps.map((_, n) => <li key={n}><button aria-label={`Step ${n + 1}`} aria-current={n === i ? 'step' : undefined} onClick={() => setI(n)} /></li>)}</ol>
          <div className="tour-buttons">
            {i > 0 && <button className="btn" onClick={() => setI(i - 1)}>Back</button>}
            {i < steps.length - 1 ? <button className="btn primary" onClick={() => setI(i + 1)}>{i === 0 ? 'Show me' : 'Next'}</button> : <button className="btn primary" onClick={close}>Explore the demo</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
