import React, { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { Audience, Tags, PageBars } from './Pmm.jsx';
import { fmtDate, fmtDateTime, fmtSecs, validEmail } from '../lib/model.js';

export const linkUrl = (data, code) => `https://view.${data.meta.domain}/${code}`;

function copy(text) { try { navigator.clipboard?.writeText(text); } catch { /* clipboard blocked */ } }

export function SalesLibrary({ data, assets, prospects, me, setViewer, createLinks, go, initialFilter, onFilterUsed }) {
  const [f, setF] = useState(() => ({ stage: '', product: '', competitor: '', persona: '', type: '', ...(initialFilter ?? {}) }));
  React.useEffect(() => { if (initialFilter) onFilterUsed?.(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState('');
  const [tray, setTray] = useState([]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const tx = data.taxonomy;
  const visible = useMemo(() => assets.filter((a) => a.visibleToReps
    && (!q || `${a.title} ${a.summary}`.toLowerCase().includes(q.toLowerCase()))
    && (!f.stage || a.tags.stage.includes(f.stage)) && (!f.product || a.tags.product.includes(f.product))
    && (!f.competitor || a.tags.competitor.includes(f.competitor)) && (!f.persona || a.tags.persona.includes(f.persona)) && (!f.type || a.type === f.type))
    .sort((a, b) => a.title.localeCompare(b.title)), [assets, f, q]);
  const hidden = assets.filter((a) => !a.visibleToReps).length;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (id) => { setResult(null); setTray((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id])); };
  const known = prospects.find((p) => p.email === email.trim().toLowerCase());
  const ok = tray.length > 0 && validEmail(email);
  const make = () => { const r = createLinks(tray, email, name); setResult(r); setCopied(false); };
  const block = result ? result.made.map((m) => `${assets.find((a) => a.id === m.asset).title}: ${linkUrl(data, m.code)}`).join('\n') : '';

  return (
    <div className="sales">
      <div>
        <div className="filters">
          <input type="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={f.stage} onChange={set('stage')}><option value="">Any sales stage</option>{tx.stage.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={f.persona} onChange={set('persona')}><option value="">Any persona</option>{tx.persona.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={f.competitor} onChange={set('competitor')}><option value="">Any competitor</option>{tx.competitor.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={f.product} onChange={set('product')}><option value="">Any product</option>{tx.product.map((t) => <option key={t}>{t}</option>)}</select>
          <select value={f.type} onChange={set('type')}><option value="">Any type</option>{tx.type.map((t) => <option key={t}>{t}</option>)}</select>
        </div>
        <p className="note" style={{ marginBottom: 12 }}>{visible.length} live assets. {hidden} more are pending, scheduled or retired, so you can't see them.</p>
        <div className="cards">
          {visible.map((a) => (
            <div key={a.id} className={`card ${tray.includes(a.id) ? 'picked' : ''}`}>
              <div className="card-top"><span className="card-type">{a.type}</span><Audience folder={a.folder} /></div>
              <h3>{a.title}</h3>
              <p className="card-sum">{a.summary}</p>
              <Tags a={a} max={5} />
              {a.source && <a className="src-link" href={a.source.url} target="_blank" rel="noreferrer">Live card in the {a.source.tool} ↗</a>}
              <div className="card-foot">
                <span className="note">Reviewed {fmtDate(a.last_reviewed)}</span>
                <div className="row">
                  <button className="btn small ghost" onClick={() => setViewer({ asset: a.id, internal: true })}><Icon name="play" />Preview</button>
                  {a.sendable
                    ? <button className={`btn small ${tray.includes(a.id) ? 'primary' : ''}`} onClick={() => toggle(a.id)}>{tray.includes(a.id) ? <><Icon name="check" />Added</> : <><Icon name="plus" />Add to send</>}</button>
                    : <span className="chip neutral" title="Internal-only content can't get a prospect link">Not sendable</span>}
                </div>
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && <p className="empty">Nothing live matches these filters.</p>}
      </div>

      <aside className="tray panel">
        <div className="panel-title"><Icon name="send" className="i16" /> Send to a prospect</div>
        {tray.length === 0 && !result && <p className="note">Add external assets from the library. Each one gets its own tracked link for this prospect.</p>}
        {tray.length > 0 && (
          <ul className="tray-list">
            {tray.map((id) => { const a = assets.find((x) => x.id === id); return <li key={id}><span>{a.title}</span><button className="btn ghost small" aria-label={`Remove ${a.title}`} onClick={() => toggle(id)}><Icon name="close" /></button></li>; })}
          </ul>
        )}
        <label className="field">Prospect's email
          <input type="email" placeholder="name@company.com" value={email} onChange={(e) => { setEmail(e.target.value); setResult(null); }} list="known-prospects" />
          <datalist id="known-prospects">{prospects.map((p) => <option key={p.email} value={p.email}>{p.name}</option>)}</datalist>
          <small>{result ? (result.createdContact ? 'Added to HubSpot just now.' : 'Already in HubSpot.') : !email ? 'Required, so every open can be traced to a person.' : known ? `${known.name}, ${known.company} · already in HubSpot` : validEmail(email) ? 'Not in HubSpot yet: ContentWaggle will create the contact, owned by you.' : 'Enter a full email address.'}</small>
        </label>
        {!known && validEmail(email) && <label className="field">Name <small>optional</small><input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="First and last name" /></label>}
        <button className="btn accent" disabled={!ok} onClick={make}><Icon name="send" />Create {tray.length > 1 ? `${tray.length} tracked links` : 'tracked link'}</button>

        {result && (
          <div className="result">
            <p><b>Done.</b> {result.createdContact ? `${result.contact.name} was added to HubSpot as a new contact, owned by ${me.name}, with a “content shared” activity.` : `Logged a “content shared” activity on ${result.contact.name} in HubSpot.`}</p>
            <pre className="email-block">{block}</pre>
            <div className="row">
              <button className="btn small" onClick={() => { copy(block); setCopied(true); }}>{copied ? <><Icon name="check" />Copied</> : 'Copy for your email'}</button>
              <button className="btn small ghost" onClick={() => go('links')}>Open as the prospect →</button>
            </div>
            <p className="note">Paste into your own email. When {result.contact.name.split(' ')[0]} opens a link, you get a Slack DM and HubSpot is updated.</p>
            <button className="btn small ghost" onClick={() => { setTray([]); setEmail(''); setName(''); setResult(null); }}>Start a new send</button>
          </div>
        )}
      </aside>
    </div>
  );
}

export function MyLinks({ data, links, assets, prospects, me, setViewer, recordOpen, nowStamp }) {
  const mine = links.filter((l) => l.rep === me.id).sort((a, b) => (a.created < b.created ? 1 : -1));
  const [scanned, setScanned] = useState({});
  if (mine.length === 0) return <p className="empty">You haven't sent any tracked links yet. Pick content in the sales library and add a prospect's email.</p>;
  return (
    <div className="vstack">
      {mine.map((l) => {
        const a = assets.find((x) => x.id === l.asset);
        const p = prospects.find((x) => x.email === l.prospect);
        const first = (p?.name ?? l.prospect).split(' ')[0];
        const gone = a.status === 'obsolete' || a.folder === 'internal';
        const avg = a.pages.map((_, i) => (l.opens.length ? Math.round(l.opens.reduce((s, o) => s + (o.pages?.[i] ?? 0), 0) / l.opens.length) : 0));
        return (
          <div key={l.id} className="panel link-card">
            <div className="link-top">
              <div>
                <b>{p?.name ?? l.prospect}</b>{p?.company && <span className="note"> · {[p.title, p.company].filter(Boolean).join(', ')}</span>}
                <div className="meta-line"><span>{a.title}</span><span className="mono">{linkUrl(data, l.code)}</span><span>Sent {fmtDate(l.created)}</span></div>
              </div>
              <div className="link-stat">
                {l.forwarded && <span className="chip st-c">Likely forwarded</span>}
                {gone && <span className="chip st-lo">{a.status === 'obsolete' ? 'Asset retired' : 'Now internal-only'}</span>}
                <span className={`chip ${l.opens.length ? 'st-b' : 'neutral'}`}>{l.opens.length ? `${l.opens.length} open${l.opens.length > 1 ? 's' : ''}` : 'Not opened'}</span>
              </div>
            </div>
            {l.events.length > 0 && (
              <ul className="events">
                {l.events.map((e, i) => (
                  <li key={i} className={`ev-${e.kind}`}>
                    <span className="ev-dot" />
                    <span>{fmtDateTime(e.at)}</span>
                    <span>{e.kind === 'scan' ? `Security scanner click filtered (${e.scanner}). No alert, nothing written to HubSpot.`
                      : e.kind === 'redirect' ? 'Clicked after the asset was retired. Shown the current version instead.'
                        : `${e.forward ? 'Opened by someone new' : 'Opened'} · ${e.device} · ${e.where}${e.pages ? ` · ${fmtSecs(e.pages.reduce((s, x) => s + x, 0))} total` : ''}`}</span>
                  </li>
                ))}
              </ul>
            )}
            {l.opens.length > 0 && !a.video && <div className="link-pages"><div className="panel-title">Time per page{l.opens.length > 1 ? ', average' : ''}</div><PageBars a={a} avg={avg} compact /></div>}
            <div className="row wrap link-actions">
              <span className="note">Try it:</span>
              <button className="btn small accent" onClick={() => setViewer({ link: l.id, as: 'prospect' })}><Icon name="play" />Open as {first}</button>
              {l.opens.length > 0 && !gone && <button className="btn small" onClick={() => setViewer({ link: l.id, as: 'forward' })}>Open as someone {first} forwarded it to</button>}
              <button className="btn small ghost" disabled={scanned[l.id]} onClick={() => { recordOpen(l, { at: nowStamp(), kind: 'scan', scanner: 'Mimecast URL Protect' }); setScanned({ ...scanned, [l.id]: true }); }}>Simulate a security-scanner click</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
