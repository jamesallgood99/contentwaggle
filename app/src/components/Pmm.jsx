import React, { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { STATUS, fmtDate, fmtDateTime, fmtSecs, ageText, usage, allTags, days, addDays } from '../lib/model.js';

// ---------- Small shared pieces ----------

export function StatusChip({ a }) {
  const s = STATUS[a.status];
  return <span className={`chip st-${s.tone}`}>{s.label}{a.status === 'review' ? ` · ${a.overdueDays}d over` : ''}</span>;
}
export function Audience({ folder }) {
  return folder === 'external'
    ? <span className="aud ext"><Icon name="send" />External</span>
    : <span className="aud int"><Icon name="lock" />Internal only</span>;
}
export function Tags({ a, max }) {
  const t = allTags(a);
  const shown = max ? t.slice(0, max) : t;
  return <span className="tags">{shown.map((x) => <span key={x} className="tag">{x}</span>)}{max && t.length > max && <span className="tag more">+{t.length - max}</span>}</span>;
}
export function PageBars({ a, avg, compact }) {
  const max = Math.max(1, ...avg);
  return (
    <div className={`pagebars ${compact ? 'compact' : ''}`}>
      {a.pages.map((p, i) => (
        <div key={i} className={`pb-row ${avg[i] === max && max > 1 ? 'top' : ''}`}>
          <span className="pb-label">{i + 1}. {p.h}</span>
          <span className="pb-track"><span style={{ width: `${(avg[i] / max) * 100}%` }} /></span>
          <span className="pb-val">{avg[i] ? fmtSecs(avg[i]) : '–'}</span>
        </div>
      ))}
    </div>
  );
}
function Kpi({ n, label, tone }) { return <div className={`kpi ${tone ?? ''}`}><b>{n}</b><span>{label}</span></div>; }

function ApproveBox({ a, actions, today, compact }) {
  const [date, setDate] = useState('');
  return (
    <div className={`approve ${compact ? 'compact' : ''}`}>
      <button className="btn accent" onClick={() => actions.approve(a.id)}><Icon name="check" />Approve, go live now</button>
      <span className="approve-or">or</span>
      <label className="approve-date">Schedule for <input type="date" min={addDays(today, 1)} value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button className="btn" disabled={!date} onClick={() => actions.approve(a.id, date)}>Schedule</button>
    </div>
  );
}

// ---------- Home ----------

export function PmmHome({ assets, links, flags, me, today, actions, setOpenAsset, go, person }) {
  const [mineOnly, setMineOnly] = useState(true);
  const pick = (a) => (mineOnly ? a.owner === me.id : true);
  const pending = assets.filter((a) => a.status === 'pending' && pick(a));
  const review = assets.filter((a) => a.status === 'review' && pick(a)).sort((x, y) => y.overdueDays - x.overdueDays);
  const stale = flags.filter((f) => f.state === 'open' && pick(f.asset));
  const wentLive = assets.filter((a) => a.go_live && a.baseStatus === 'live' && days(a.go_live, today) <= 7 && pick(a));
  const coming = [
    ...assets.filter((a) => a.status === 'scheduled' && pick(a)).map((a) => ({ a, date: a.go_live, what: 'Goes live' })),
    ...assets.filter((a) => a.baseStatus === 'live' && a.status !== 'review' && a.nextReview && days(today, a.nextReview) <= 30 && pick(a)).map((a) => ({ a, date: a.nextReview, what: 'Review due' })),
  ].sort((x, y) => (x.date < y.date ? -1 : 1));
  const recentOpens = links.flatMap((l) => l.opens.filter((o) => days(o.at.slice(0, 10), today) <= 7).map((o) => ({ l, o })));
  const live = assets.filter((a) => a.visibleToReps).length;

  return (
    <>
      <div className="kpis">
        <Kpi n={live} label="assets live for reps" />
        <Kpi n={assets.filter((a) => a.status === 'review').length} label="past their review date" tone={assets.some((a) => a.status === 'review') ? 'warn' : ''} />
        <Kpi n={flags.filter((f) => f.state === 'open').length} label="stale claims from Hivemind" tone={flags.some((f) => f.state === 'open') ? 'warn' : ''} />
        <Kpi n={recentOpens.length} label="prospect opens in the last 7 days" />
      </div>
      <div className="row home-toggle">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mineOnly} onClick={() => setMineOnly(true)}>My content</button>
          <button role="tab" aria-selected={!mineOnly} onClick={() => setMineOnly(false)}>Whole team</button>
        </div>
        <span className="note">{mineOnly ? `Showing what ${me.name} owns. Notifications only go to an asset's owner.` : 'Showing every owner\'s content.'}</span>
      </div>

      <section className="section">
        <div className="section-head"><h2>Needs your approval</h2><p>New files from the watched folders. Reps can't see them until they're approved.</p></div>
        {pending.length === 0 ? <p className="empty slim">Nothing waiting. Drop a file in a <button className="linklike" onClick={() => go('folders')}>watched folder</button> to see the flow.</p> : (
          <div className="vstack">
            {pending.map((a) => (
              <div key={a.id} className="panel todo-card">
                <div className="todo-top">
                  <div>
                    <button className="title-btn" onClick={() => setOpenAsset(a.id)}>{a.title}</button>
                    <div className="meta-line"><Audience folder={a.folder} /><span>{a.type}</span><span>Added {fmtDate(a.created)} by {person(a.creator).name}</span><span className="mono">{a.file}</span></div>
                  </div>
                  <StatusChip a={a} />
                </div>
                <p className="ai-summary"><span className="ai-tag">AI summary</span>{a.summary}</p>
                <div className="sugg"><span className="ai-tag">Suggested tags</span><Tags a={a} /></div>
                <ApproveBox a={a} actions={actions} today={today} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="two-col home-grid">
        <section className="section">
          <div className="section-head"><h2>Review due</h2><p>Past their review date, oldest first.</p></div>
          {review.length === 0 ? <p className="empty slim">Everything is inside its review window.</p> : (
            <div className="panel list">
              {review.map((a) => (
                <div key={a.id} className="list-row">
                  <div className="lr-main"><button className="title-btn" onClick={() => setOpenAsset(a.id)}>{a.title}</button><small>Every {a.interval} days · last reviewed {fmtDate(a.last_reviewed)} · {person(a.owner).name}</small></div>
                  <span className="chip st-hi">{a.overdueDays}d over</span>
                  <button className="btn small" onClick={() => actions.confirmReviewed(a.id)}><Icon name="check" />Still current</button>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="section">
          <div className="section-head"><h2>Stale claims</h2><p>Facts that changed in Hivemind.</p></div>
          {stale.length === 0 ? <p className="empty slim">No live asset contradicts Hivemind.</p> : (
            <div className="panel list">
              {stale.map((f) => (
                <div key={f.id} className="list-row">
                  <div className="lr-main"><button className="title-btn" onClick={() => setOpenAsset(f.asset.id)}>{f.asset.title}</button><small><s>{f.text}</s> · page {f.page} · {f.fact.source}</small></div>
                  <button className="btn small" onClick={() => go('stale')}>Review</button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="two-col home-grid">
        <section className="section">
          <div className="section-head"><h2>Coming up</h2><p>Go-live dates and reviews in the next 30 days.</p></div>
          {coming.length === 0 ? <p className="empty slim">Nothing scheduled.</p> : (
            <div className="panel list">
              {coming.map(({ a, date, what }) => (
                <div key={a.id + what} className="list-row">
                  <span className="date-chip"><b>{fmtDate(date)}</b><small>{days(today, date)}d</small></span>
                  <div className="lr-main"><button className="title-btn" onClick={() => setOpenAsset(a.id)}>{a.title}</button><small>{what} · {person(a.owner).name}</small></div>
                  {what === 'Goes live' && <button className="btn small ghost" onClick={() => actions.goLiveNow(a.id)} title="Skip ahead in the demo">Go live now</button>}
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="section">
          <div className="section-head"><h2>Went live</h2><p>Scheduled content that went live in the last 7 days.</p></div>
          {wentLive.length === 0 ? <p className="empty slim">Nothing went live this week. Try “Go live now” on a scheduled asset.</p> : (
            <div className="panel list">
              {wentLive.map((a) => (
                <div key={a.id} className="list-row">
                  <div className="lr-main"><button className="title-btn" onClick={() => setOpenAsset(a.id)}>{a.title}</button><small>Live {fmtDate(a.go_live)} · now in the sales library</small></div>
                  <StatusChip a={a} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

// ---------- Library ----------

export function Library({ assets, links, people, data, today, setOpenAsset }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState({ status: '', folder: '', owner: '', type: '', product: '', stage: '', competitor: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const rows = useMemo(() => assets.filter((a) => (!q || `${a.title} ${a.summary}`.toLowerCase().includes(q.toLowerCase()))
    && (!f.status || a.status === f.status) && (!f.folder || a.folder === f.folder) && (!f.owner || a.owner === f.owner) && (!f.type || a.type === f.type)
    && (!f.product || a.tags.product.includes(f.product)) && (!f.stage || a.tags.stage.includes(f.stage)) && (!f.competitor || a.tags.competitor.includes(f.competitor)))
    .sort((x, y) => x.title.localeCompare(y.title)), [assets, q, f]);
  const tx = data.taxonomy;
  return (
    <>
      <div className="filters">
        <input type="search" placeholder="Search titles and summaries" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={f.status} onChange={set('status')}><option value="">Any status</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select value={f.folder} onChange={set('folder')}><option value="">Any audience</option><option value="external">External</option><option value="internal">Internal only</option></select>
        <select value={f.owner} onChange={set('owner')}><option value="">Any owner</option>{people.filter((p) => p.role === 'pmm').map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select value={f.type} onChange={set('type')}><option value="">Any type</option>{tx.type.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={f.product} onChange={set('product')}><option value="">Any product</option>{tx.product.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={f.stage} onChange={set('stage')}><option value="">Any sales stage</option>{tx.stage.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={f.competitor} onChange={set('competitor')}><option value="">Any competitor</option>{tx.competitor.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <div className="table-wrap">
        <table className="data">
          <thead><tr><th>Asset</th><th>Audience</th><th>Status</th><th>Owner</th><th>Age</th><th>Next review</th><th>Internal views</th><th>Prospect opens</th></tr></thead>
          <tbody>
            {rows.map((a) => {
              const u = usage(a, links, people);
              return (
                <tr key={a.id} className="clickable" onClick={() => setOpenAsset(a.id)}>
                  <td><b>{a.title}</b><div className="sub-cell">{a.type} · v{a.version}</div></td>
                  <td><Audience folder={a.folder} /></td>
                  <td><StatusChip a={a} /></td>
                  <td>{people.find((p) => p.id === a.owner).name}</td>
                  <td>{ageText(a.created, today)}</td>
                  <td>{a.status === 'scheduled' ? <span className="sub-cell">Live {fmtDate(a.go_live)}</span> : a.status === 'obsolete' ? '–' : a.nextReview ? <span className={a.dueSoon ? 'due-soon' : ''}>{fmtDate(a.nextReview)}</span> : <span className="sub-cell">On approval</span>}</td>
                  <td>{u.internal || '–'}</td>
                  <td>{a.folder === 'external' ? (u.opens || (u.links ? '0' : '–')) : <span className="sub-cell">n/a</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No assets match these filters.</p>}
      </div>
      <p className="note" style={{ marginTop: 10 }}>{rows.length} of {assets.length} assets. Files stay in {data.meta.storage}; ContentWaggle stores the metadata, the URL and a snapshot of each approved version.</p>
    </>
  );
}

// ---------- Asset detail ----------

export function AssetDrawer({ a, onClose, links, people, flags, data, assets, today, actions, setViewer, person, settings }) {
  const [replacement, setReplacement] = useState('');
  const [confirmRetire, setConfirmRetire] = useState(false);
  if (!a) return null;
  const u = usage(a, links, people);
  const myFlags = flags.filter((f) => f.asset.id === a.id);
  const pmms = people.filter((p) => p.role === 'pmm');
  const sent = links.filter((l) => l.asset === a.id);
  return (
    <div className="drawer">
      <button className="btn ghost small back" onClick={onClose}>← Back</button>
      <header className="page-head drawer-head">
        <div>
          <h1>{a.title}</h1>
          <div className="meta-line"><StatusChip a={a} /><Audience folder={a.folder} /><span>{a.type}</span><span>Version {a.version}</span>{a.source ? <a href={a.source.url} target="_blank" rel="noreferrer">Synced from the {a.source.tool} ↗</a> : <span className="mono">{data.meta.storage} / {data.meta.root} / {a.folder === 'external' ? 'external-access' : 'internal-only'} / {a.file}</span>}</div>
        </div>
        <button className="btn" onClick={() => setViewer({ asset: a.id, internal: true })}><Icon name="play" />Preview snapshot</button>
      </header>

      {a.status === 'pending' && (
        <div className="panel callout">
          <b>Waiting for {person(a.owner).name} to approve.</b> Check the AI summary and tags below, then approve it or set a go-live date.
          <ApproveBox a={a} actions={actions} today={today} compact />
        </div>
      )}
      {a.status === 'obsolete' && (
        <div className="panel callout muted">
          <b>Retired {a.retired ? fmtDate(a.retired) : ''}.</b> Hidden from reps. {sent.length ? `${sent.length} link${sent.length > 1 ? 's' : ''} already sent now show an “updated” page` : 'No links were sent'}{a.replaced_by ? <> that points to <b>{assets.find((x) => x.id === a.replaced_by)?.title}</b>.</> : '.'}
        </div>
      )}

      <div className="drawer-grid">
        <div className="vstack">
          <div className="panel">
            <div className="panel-title">Summary <span className="ai-tag">AI</span></div>
            <p>{a.summary}</p>
            <div className="panel-title" style={{ marginTop: 16 }}>Tags</div>
            <dl className="tag-dl">
              {['product', 'stage', 'competitor', 'persona', 'industry'].map((g) => a.tags[g].length > 0 && (
                <React.Fragment key={g}><dt>{g === 'stage' ? 'Sales stage' : g[0].toUpperCase() + g.slice(1)}</dt><dd>{a.tags[g].map((t) => <span key={t} className="tag">{t}</span>)}</dd></React.Fragment>
              ))}
              <dt>Audience</dt><dd><span className="tag fixed">{a.folder === 'external' ? 'External access' : 'Internal only'} · set by folder</span></dd>
            </dl>
          </div>

          {myFlags.length > 0 && (
            <div className="panel">
              <div className="panel-title">Stale claims</div>
              {myFlags.map((f) => (
                <div key={f.id} className={`claim ${f.state}`}>
                  <div className="claim-top"><span className="chip neutral">Page {f.page}</span><small>{f.fact.source} · {fmtDate(f.fact.date)}</small>{f.state !== 'open' && <span className="chip st-lo">{f.state === 'fixed' ? 'Fixed' : f.state === 'retired' ? 'Asset retired' : 'Dismissed'}</span>}</div>
                  <p><s>{f.text}</s></p>
                  <p className="claim-new"><b>Hivemind:</b> {f.fact.fact}</p>
                  {f.state === 'open' && <p className="claim-sugg"><b>Suggested:</b> {f.suggest}</p>}
                  {f.state === 'open' && <div className="row"><button className="btn small accent" onClick={() => actions.resolveFlag(f.id, 'fixed', a.id)}>{a.source ? 'I fixed it in the CI Tracker' : 'I fixed it in Drive'}</button><button className="btn small ghost" onClick={() => actions.resolveFlag(f.id, 'dismissed', a.id)}>Dismiss</button></div>}
                </div>
              ))}
            </div>
          )}

          <div className="panel">
            <div className="panel-title">Snapshot of version {a.version}</div>
            <p className="note" style={{ marginBottom: 10 }}>{a.source ? `What reps see in ContentWaggle. The card is written and approved in the ${a.source.tool}; each approved change there arrives here as a new version.` : `What reps and prospects see. Edits in ${data.meta.storage} change nothing until the owner approves a new version.`}</p>
            <div className="thumbs">
              {a.pages.map((p, i) => <button key={i} className="thumb" onClick={() => setViewer({ asset: a.id, internal: true, page: i })}><small>{i + 1}</small><b>{p.h}</b></button>)}
            </div>
          </div>
        </div>

        <div className="vstack">
          <div className="panel">
            <div className="panel-title">Owner and review</div>
            <label className="field">Owner
              <select value={a.owner} onChange={(e) => actions.reassign(a.id, e.target.value)}>{pmms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              <small>The new owner gets its notifications and review schedule.</small>
            </label>
            <label className="field" style={{ marginTop: 12 }}>Review every
              <select value={a.usesDefault ? '' : a.interval} onChange={(e) => actions.setInterval(a.id, e.target.value ? Number(e.target.value) : null)}>
                <option value="">Master default ({settings.review_days} days)</option>
                {[30, 60, 90, 120, 180, 365].map((n) => <option key={n} value={n}>{n} days</option>)}
              </select>
            </label>
            <dl className="facts">
              <dt>Created</dt><dd>{fmtDate(a.created)} by {person(a.creator).name}</dd>
              {a.approved && <><dt>Approved</dt><dd>{fmtDate(a.approved)}</dd></>}
              {a.go_live && <><dt>Go-live</dt><dd>{fmtDate(a.go_live)}</dd></>}
              {a.last_reviewed && <><dt>Last reviewed</dt><dd>{fmtDate(a.last_reviewed)}</dd></>}
              {a.nextReview && a.status !== 'obsolete' && <><dt>Next review</dt><dd>{fmtDate(a.nextReview)}{a.status === 'review' ? `, ${a.overdueDays} days ago` : ''}</dd></>}
            </dl>
            <div className="row wrap" style={{ marginTop: 12 }}>
              {(a.status === 'review' || a.status === 'live') && <button className="btn small" onClick={() => actions.confirmReviewed(a.id)}><Icon name="check" />Confirm still current</button>}
              {a.status === 'scheduled' && <button className="btn small" onClick={() => actions.goLiveNow(a.id)}>Go live now</button>}
              {a.status !== 'obsolete' && a.status !== 'pending' && !a.source && <button className="btn small ghost" onClick={() => actions.moveFolder(a.id)}>Move to {a.folder === 'external' ? 'internal-only' : 'external-access'}</button>}
            </div>
            {a.status !== 'obsolete' && (
              !confirmRetire ? <button className="btn small ghost danger" style={{ marginTop: 8 }} onClick={() => setConfirmRetire(true)}>Retire…</button> : (
                <div className="retire-box">
                  <label className="field">Replacement for links already sent
                    <select value={replacement} onChange={(e) => setReplacement(e.target.value)}>
                      <option value="">None, show “no longer available”</option>
                      {assets.filter((x) => x.id !== a.id && x.sendable).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
                    </select>
                  </label>
                  <div className="row"><button className="btn small" onClick={() => { actions.retire(a.id, replacement); setConfirmRetire(false); }}>Retire it</button><button className="btn small ghost" onClick={() => setConfirmRetire(false)}>Cancel</button></div>
                </div>
              )
            )}
          </div>

          <div className="panel">
            <div className="panel-title">Usage</div>
            <div className="mini-kpis">
              <div><b>{u.internal}</b><span>internal views</span></div>
              {a.folder === 'external' && <><div><b>{u.links}</b><span>links sent</span></div><div><b>{u.opens}</b><span>prospect opens</span></div><div><b>{u.scans}</b><span>scans filtered</span></div></>}
            </div>
            {u.viewers.length > 0 && <p className="note" style={{ marginTop: 10 }}>Viewed internally by {u.viewers.join(', ')}{u.lastInternal ? `, last on ${fmtDate(u.lastInternal)}` : ''}.</p>}
            {u.opens > 0 && <><div className="panel-title" style={{ marginTop: 16 }}>Average time per page</div><PageBars a={a} avg={u.avg} /></>}
            {sent.length > 0 && (
              <ul className="sent-list">
                {sent.map((l) => <li key={l.id}><span>{l.prospect}</span><small>{person(l.rep).name} · {fmtDate(l.created)} · {l.opens.length ? `${l.opens.length} open${l.opens.length > 1 ? 's' : ''}` : l.scans.length ? 'scan only' : 'not opened'}{l.forwarded ? ' · forwarded' : ''}</small></li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Stale claims ----------

export function StaleClaims({ data, flags, actions, setOpenAsset, person }) {
  return (
    <div className="vstack">
      {data.facts.map((fact) => {
        const fs = flags.filter((f) => f.fact.id === fact.id);
        return (
          <div key={fact.id} className="panel fact">
            <div className="fact-head">
              <span className="fact-icon"><Icon name="flag" /></span>
              <div><b>{fact.fact}</b><small>{fact.url ? <a href={fact.url} target="_blank" rel="noreferrer">{fact.source} ↗</a> : fact.source} · recorded in Hivemind {fmtDate(fact.date)} · claim {fact.claim}</small></div>
            </div>
            <table className="data claims-table">
              <thead><tr><th>Asset and page</th><th>Still says</th><th>Suggested rewrite</th><th>Owner</th><th /></tr></thead>
              <tbody>
                {fs.map((f) => (
                  <tr key={f.id} className={f.state !== 'open' ? 'done' : ''}>
                    <td><button className="title-btn" onClick={() => setOpenAsset(f.asset.id)}>{f.asset.title}</button><div className="sub-cell">Page {f.page} · {f.asset.folder === 'external' ? 'external' : 'internal'}</div></td>
                    <td><s>{f.text}</s></td>
                    <td>{f.suggest}</td>
                    <td>{person(f.asset.owner).name}</td>
                    <td className="nowrap">
                      {f.state === 'open' ? <div className="row"><button className="btn small accent" onClick={() => actions.resolveFlag(f.id, 'fixed', f.asset.id)}>Fixed</button><button className="btn small ghost" onClick={() => actions.resolveFlag(f.id, 'dismissed', f.asset.id)}>Dismiss</button></div>
                        : <span className="chip st-lo">{f.state === 'fixed' ? 'Fixed' : f.state === 'retired' ? 'Retired, skipped' : 'Dismissed'}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
      <p className="note">How it works: at approval, ContentWaggle pulls the claims out of each snapshot (prices, feature names, competitor facts, lead messages). When Hivemind records a changed fact, matching claims are flagged for the asset's owner. It never edits content itself.</p>
    </div>
  );
}

// ---------- Prospect signals ----------

export function Signals({ links, assets, prospects, crm, person, data, setOpenAsset }) {
  const rows = [...links].sort((a, b) => (a.created < b.created ? 1 : -1));
  const opened = links.filter((l) => l.opens.length > 0).length;
  const timeline = [
    ...links.flatMap((l) => {
      const a = assets.find((x) => x.id === l.asset);
      return [
        ...(data.links.some((d) => d.id === l.id) ? [{ email: l.prospect, at: l.created, text: `Content shared by ${person(l.rep).name}: ${a.title}` }] : []),
        ...data.links.filter((d) => d.id === l.id).flatMap((d) => d.events.filter((e) => e.kind !== 'scan').map((e) => ({ email: l.prospect, at: e.at, text: e.kind === 'redirect' ? `Opened a retired link: ${a.title} (shown the replacement)` : `${e.forward ? 'Possible forward opened' : 'Opened'}: ${a.title}` }))),
      ];
    }),
    ...crm.timeline,
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  const created = prospects.filter((p) => p.created_by_cw);
  const status = (l) => (l.forwarded ? ['Forwarded', 'c'] : l.redirects.length ? ['Retired, redirected', 'lo'] : l.opens.length ? ['Opened', 'b'] : l.scans.length ? ['Scanner only', 'flag'] : ['Not opened', 'lo']);
  return (
    <>
      <div className="kpis">
        <Kpi n={links.length} label="tracked links sent" />
        <Kpi n={`${links.length ? Math.round((opened / links.length) * 100) : 0}%`} label="opened by a real person" />
        <Kpi n={links.reduce((s, l) => s + l.scans.length, 0)} label="security-scanner clicks filtered" />
        <Kpi n={links.filter((l) => l.forwarded).length} label="likely forwarded to someone new" />
      </div>
      <section className="section">
        <div className="section-head"><h2>Tracked links</h2><p>One link per asset per prospect. Opens count only when a real browser loads the viewer.</p></div>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Prospect</th><th>Asset</th><th>Sent by</th><th>Sent</th><th>Opens</th><th>Last open</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((l) => {
                const p = prospects.find((x) => x.email === l.prospect);
                const a = assets.find((x) => x.id === l.asset);
                const [s, tone] = status(l);
                return (
                  <tr key={l.id}>
                    <td><b>{p?.name ?? l.prospect}</b><div className="sub-cell">{[p?.title, p?.company].filter(Boolean).join(', ')}</div></td>
                    <td><button className="title-btn" onClick={() => setOpenAsset(a.id)}>{a.title}</button></td>
                    <td>{person(l.rep).name}</td>
                    <td>{fmtDate(l.created)}</td>
                    <td>{l.opens.length}</td>
                    <td>{l.lastOpen ? fmtDateTime(l.lastOpen) : '–'}</td>
                    <td><span className={`chip st-${tone}`}>{s}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="two-col">
        <section className="section">
          <div className="section-head"><h2>Written to HubSpot</h2><p>Timeline events on each contact, newest first.</p></div>
          <div className="panel list">
            {timeline.slice(0, 14).map((t, i) => {
              const p = prospects.find((x) => x.email === t.email);
              return <div key={i} className="list-row"><span className="date-chip"><b>{fmtDate(t.at)}</b></span><div className="lr-main"><span>{t.text}</span><small>{p?.name ?? t.email}{p?.company ? `, ${p.company}` : ''}</small></div></div>;
            })}
          </div>
        </section>
        <section className="section">
          <div className="section-head"><h2>Contacts ContentWaggle created</h2><p>When a rep sends to an email HubSpot doesn't know.</p></div>
          <div className="panel list">
            {created.map((p) => <div key={p.email} className="list-row"><div className="lr-main"><b>{p.name}</b><small>{p.email} · owner {person(p.owner).name} · created {fmtDate(p.created_by_cw)}</small></div></div>)}
          </div>
        </section>
      </div>
    </>
  );
}

// ---------- Settings ----------

export function Settings({ data, settings, actions }) {
  const [s, setS] = useState(settings);
  const num = (k) => (e) => setS({ ...s, [k]: Number(e.target.value) });
  return (
    <div className="vstack">
      <div className="panel">
        <div className="panel-title">Master notification settings</div>
        <p className="note" style={{ marginBottom: 12 }}>Every asset follows these unless its owner sets its own review schedule.</p>
        <div className="settings-grid">
          <label className="field">Default review interval<select value={s.review_days} onChange={num('review_days')}>{[30, 60, 90, 120, 180].map((n) => <option key={n} value={n}>{n} days</option>)}</select></label>
          <label className="field">Remind owners before a review<select value={s.lead_days} onChange={num('lead_days')}>{[7, 14, 21, 30].map((n) => <option key={n} value={n}>{n} days ahead</option>)}</select></label>
          <label className="field">Repeat while overdue<select value={s.overdue_repeat_days} onChange={num('overdue_repeat_days')}>{[1, 3, 7, 14].map((n) => <option key={n} value={n}>Every {n} day{n > 1 ? 's' : ''}</option>)}</select></label>
          <label className="field">Rep open alerts, same prospect and asset<select value={s.rep_alert_throttle_min} onChange={num('rep_alert_throttle_min')}>{[0, 15, 30, 60].map((n) => <option key={n} value={n}>{n ? `At most one every ${n} min` : 'Every open'}</option>)}</select></label>
        </div>
        <p className="note" style={{ marginTop: 12 }}>Delivery: {settings.delivery}. Permissions sweep: {settings.permission_sweep.toLowerCase()}.</p>
        <button className="btn primary" style={{ marginTop: 12 }} onClick={() => actions.saveSettings(s)}>Save settings</button>
      </div>
      <div className="panel">
        <div className="panel-title">Tag taxonomy</div>
        <p className="note" style={{ marginBottom: 12 }}>Admins manage these lists. Product, persona and competitor values sync from Hivemind; sales stages map to HubSpot deal stages.</p>
        <dl className="tag-dl">
          {Object.entries(data.taxonomy).map(([g, vals]) => <React.Fragment key={g}><dt>{g === 'stage' ? 'Sales stage' : g === 'type' ? 'Content type' : g[0].toUpperCase() + g.slice(1)}</dt><dd>{vals.map((v) => <span key={v} className="tag">{v}</span>)}</dd></React.Fragment>)}
        </dl>
      </div>
      <div className="two-col">
        <div className="panel">
          <div className="panel-title">Storage connectors</div>
          <div className="list">{data.connectors.map((c) => <div key={c.name} className="list-row"><div className="lr-main"><b>{c.name}</b><small>{c.detail}</small></div><span className={`chip ${c.state === 'Connected' ? 'st-b' : 'neutral'}`}>{c.state}</span></div>)}</div>
        </div>
        <div className="panel">
          <div className="panel-title">Integrations</div>
          <div className="list">{data.integrations.map((c) => <div key={c.name} className="list-row"><div className="lr-main"><b>{c.name}</b><small>{c.detail}</small></div><span className="chip st-b">{c.state}</span></div>)}</div>
        </div>
      </div>
    </div>
  );
}
