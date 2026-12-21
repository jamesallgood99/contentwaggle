import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { linkUrl } from './Sales.jsx';
import { fmtSecs } from '../lib/model.js';

// The prospect's view of a tracked link, plus an internal preview of any snapshot.
// For a prospect open it logs the open, alerts the rep, writes to HubSpot and times each page.

function Slide({ a, i, company }) {
  const p = a.pages[i];
  return (
    <div className={`slide ${a.video ? 'video' : ''}`}>
      <div className="slide-brand">{company}</div>
      {a.video && <div className="slide-play"><Icon name="play" /></div>}
      <h2>{p.h}</h2>
      <ul>{p.body.map((b) => <li key={b}>{b}</li>)}</ul>
      <div className="slide-foot">{a.title} · {i + 1} / {a.pages.length}</div>
    </div>
  );
}

function Pager({ a, page, setPage }) {
  if (a.pages.length < 2) return null;
  return (
    <div className="pager">
      <button className="btn small" disabled={page === 0} onClick={() => setPage(page - 1)}>← Previous</button>
      <span className="dots">{a.pages.map((_, i) => <button key={i} aria-label={`Page ${i + 1}`} aria-current={i === page ? 'page' : undefined} onClick={() => setPage(i)} />)}</span>
      <button className="btn small" disabled={page === a.pages.length - 1} onClick={() => setPage(page + 1)}>Next →</button>
    </div>
  );
}

export default function Viewer({ viewer, data, links, assets, prospects, person, nowStamp, recordOpen, recordPages, onClose }) {
  const link = viewer.link ? links.find((l) => l.id === viewer.link) : null;
  const baseAsset = assets.find((x) => x.id === (link ? link.asset : viewer.asset));
  const gone = link && (baseAsset.status === 'obsolete' || baseAsset.folder === 'internal');
  const replacement = gone && baseAsset.status === 'obsolete' && baseAsset.replaced_by ? assets.find((x) => x.id === baseAsset.replaced_by) : null;
  const [showReplacement, setShowReplacement] = useState(false);
  const a = showReplacement ? replacement : baseAsset;
  const [page, setPage] = useState(viewer.page ?? 0);
  const [secs, setSecs] = useState(() => baseAsset.pages.map(() => 0));
  const [log, setLog] = useState([]);
  const evAt = useRef(null);
  const done = useRef(false);
  const secsRef = useRef(secs);
  secsRef.current = secs;
  const prospect = link && prospects.find((p) => p.email === link.prospect);
  const tracking = link && !gone;

  // Log the open once, the way the real viewer does after its script confirms a real browser.
  useEffect(() => {
    if (!link || done.current) return;
    done.current = true;
    const at = nowStamp();
    const prior = link.opens.at(-1);
    const who = prospect?.name ?? link.prospect;
    if (gone) {
      recordOpen(link, { at, kind: 'redirect', device: prior?.device ?? 'Mac · Chrome', where: prior?.where ?? 'Denver, CO', to: baseAsset.replaced_by ?? null });
      setLog([['Real browser confirmed', 'The viewer\'s script ran, so this is a person, not a link scanner'], ['Asset retired', replacement ? 'Showing the “updated” page with the current version' : 'Showing “no longer available”'], ['Rep told', `Slack DM to ${person(link.rep).name}`]]);
      return;
    }
    const forward = viewer.as === 'forward';
    const ev = { at, kind: 'open', device: forward ? 'Windows · Edge' : prior?.device ?? 'Mac · Chrome', where: forward ? 'Chicago, IL' : prior?.where ?? 'Denver, CO', pages: baseAsset.pages.map(() => 0), ...(forward ? { forward: true } : {}) };
    evAt.current = at;
    const alerted = recordOpen(link, ev);
    setLog([
      ['Real browser confirmed', 'The viewer\'s script ran, so this counts as an open, not a scanner click'],
      ['Open logged', `${forward ? 'New device and city: flagged as a likely forward' : link.opens.length ? 'Repeat open' : 'First open'} · ${ev.device} · ${ev.where}`],
      alerted ? ['Rep alerted', `Slack DM to ${person(link.rep).name}${forward ? ', suggesting a new contact for the deal' : ''}`] : ['Rep alert held back', 'Same prospect and asset within 30 minutes, so no second Slack DM. HubSpot still gets every open'],
      ['HubSpot updated', `Timeline event on ${who}: “Opened: ${baseAsset.title}”`],
    ]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Count visible, active seconds on the current page.
  useEffect(() => {
    if (!tracking) return undefined;
    const t = setInterval(() => { if (document.visibilityState === 'visible') setSecs((s) => s.map((v, i) => (i === page ? v + 1 : v))); }, 1000);
    return () => clearInterval(t);
  }, [page, tracking]);

  const close = () => { if (tracking && evAt.current) recordPages(link, evAt.current, secsRef.current); onClose(); };
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') setPage((p) => Math.min(a.pages.length - 1, p + 1)); if (e.key === 'ArrowLeft') setPage((p) => Math.max(0, p - 1)); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`Viewing ${a.title}`}>
      <div className="viewer-bar">
        <span className="url"><Icon name="lock" />{link ? linkUrl(data, link.code) : `Internal preview · ${a.title}`}</span>
        <button className="btn small" onClick={close}>{link ? 'Close and see the signal' : 'Close'}</button>
      </div>
      <div className="viewer-body">
        <div className="viewer-page">
          {link && !gone && <div className="viewer-from">Shared with you by {person(link.rep).name}, {data.meta.company}</div>}
          {gone && !showReplacement ? (
            <div className="gone">
              <Icon name="flag" />
              <h2>{replacement ? 'This content has been updated' : 'This content is no longer available'}</h2>
              <p>{replacement ? `“${baseAsset.title}” has been replaced with a newer version.` : `“${baseAsset.title}” is no longer shared outside ${data.meta.company}.`} Questions? Reply to {person(link.rep).name}'s email.</p>
              {replacement && <button className="btn accent" onClick={() => { setShowReplacement(true); setPage(0); }}>View {replacement.title}</button>}
            </div>
          ) : (
            <>
              <Slide a={a} i={Math.min(page, a.pages.length - 1)} company={data.meta.company} />
              <Pager a={a} page={page} setPage={setPage} />
            </>
          )}
        </div>
        <aside className="viewer-side">
          {link ? (
            <>
              <div className="kicker">Behind the scenes</div>
              <p className="note">What ContentWaggle did when {prospect?.name?.split(' ')[0] ?? 'they'} clicked. The prospect never sees this panel.</p>
              <ol className="pipeline small">
                {log.map(([h, t]) => <li key={h} className="done"><span className="pl-dot"><Icon name="check" /></span><div><b>{h}</b><small>{t}</small></div></li>)}
              </ol>
              {tracking && (
                <>
                  <div className="kicker" style={{ marginTop: 18 }}>Time on each page</div>
                  <div className="timers">
                    {baseAsset.pages.map((p, i) => <div key={i} className={i === page ? 'on' : ''}><span>{i + 1}. {p.h}</span><b>{fmtSecs(secs[i])}</b></div>)}
                  </div>
                  <p className="note">Only visible, active time counts. When you close, the rep's Slack alert gets a reply with the page they lingered on.</p>
                </>
              )}
            </>
          ) : (
            <>
              <div className="kicker">Internal preview</div>
              <p className="note">This is the approved snapshot, version {a.version}. Previews count as internal views, not prospect opens.</p>
              <p className="note">Owner: {person(a.owner).name}</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
