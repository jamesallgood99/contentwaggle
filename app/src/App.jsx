import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from './components/ui.jsx';
import { PmmHome, Library, StaleClaims, Signals, Settings, AssetDrawer } from './components/Pmm.jsx';
import Folders from './components/Folders.jsx';
import { SalesLibrary, MyLinks } from './components/Sales.jsx';
import Viewer from './components/Viewer.jsx';
import SlackPanel, { buildSlack } from './components/Slack.jsx';
import Tour from './components/Tour.jsx';
import { assetView, linkView, staleFlags, newCode, nameFromEmail, companyFromEmail } from './lib/model.js';

const REPO_URL = 'https://github.com/jamesallgood99/contentwaggle';

const PMM_NAV = [
  { group: 'Start', items: [{ id: 'home', label: 'Home', hint: 'to do', icon: 'home' }] },
  { group: 'Content', items: [
    { id: 'library', label: 'Library', hint: 'all assets', icon: 'docs' },
    { id: 'folders', label: 'Watched folders', hint: 'Drive', icon: 'upload' },
    { id: 'stale', label: 'Stale claims', hint: 'Hivemind', icon: 'flag' },
  ] },
  { group: 'Signals', items: [
    { id: 'signals', label: 'Prospect signals', hint: 'opens', icon: 'adopt' },
    { id: 'slack', label: 'Slack', hint: 'your DMs', icon: 'talk' },
  ] },
  { group: 'Admin', items: [{ id: 'settings', label: 'Settings', icon: 'settings' }] },
];

const REP_NAV = [
  { group: 'Sell', items: [
    { id: 'library', label: 'Sales library', hint: 'live only', icon: 'docs' },
    { id: 'links', label: 'My links', hint: 'tracked', icon: 'send' },
    { id: 'slack', label: 'Slack', hint: 'alerts', icon: 'talk' },
  ] },
];

const HEADS = {
  home: ['Home', 'What needs you today: approvals, overdue reviews, stale claims and content that just went live. Only the owner of an asset gets its notifications.'],
  library: ['Library', 'Every asset in the two watched folders, with its owner, status, audience, age and next review. Click a row for details, usage and actions.'],
  folders: ['Watched folders', 'Drop a file into internal-only or external-access and watch ContentWaggle timestamp it, lock its permissions, summarize and tag it, and ask the owner to approve.'],
  stale: ['Stale claims', 'When Hivemind records a changed fact, ContentWaggle finds every live asset that still says the old thing and sends it to its owner for review.'],
  signals: ['Prospect signals', 'Every tracked link, what the prospect opened and for how long, the scanner clicks filtered out, and what was written to HubSpot.'],
  slack: ['Slack', 'What ContentWaggle sent you as direct messages.'],
  settings: ['Settings', 'Master notification rules, the tag taxonomy, storage connectors and integrations.'],
  repLibrary: ['Sales library', 'Live content only, filtered by tag. Internal-only assets are for your eyes; external ones go out as tracked links, one per prospect.'],
  links: ['My links', 'Every tracked link you sent, who opened it, and what they spent their time on. Open a link the way the prospect would to see the signal arrive.'],
};

const store = {
  get(k, fallback) { try { const v = localStorage.getItem(k); return v == null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};
const KEYS = ['cw.edits', 'cw.added', 'cw.resolved', 'cw.links', 'cw.events', 'cw.slack', 'cw.crm', 'cw.drops', 'cw.settings'];
const track = (name, params) => { try { window.gtag?.('event', name, params); } catch { /* analytics blocked */ } };

function usePersisted(key, initial) {
  const [v, setV] = useState(() => store.get(key, initial));
  const set = (next) => setV((prev) => { const val = typeof next === 'function' ? next(prev) : next; store.set(key, val); return val; });
  return [v, set];
}

export default function App() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [viewAs, setViewAs] = useState(() => store.get('cw.viewAs', 'u1'));
  const [view, setView] = useState(() => (store.get('cw.viewAs', 'u1') === 'u1' || store.get('cw.viewAs', 'u1') === 'u2' ? 'home' : 'library'));
  const [edits, setEdits] = usePersisted('cw.edits', {});
  const [added, setAdded] = usePersisted('cw.added', []);
  const [resolved, setResolved] = usePersisted('cw.resolved', {});
  const [extraLinks, setExtraLinks] = usePersisted('cw.links', []);
  const [extraEvents, setExtraEvents] = usePersisted('cw.events', {});
  const [extraSlack, setExtraSlack] = usePersisted('cw.slack', []);
  const [crm, setCrm] = usePersisted('cw.crm', { contacts: [], timeline: [] });
  const [drops, setDrops] = usePersisted('cw.drops', []);
  const [settingsEdit, setSettingsEdit] = usePersisted('cw.settings', {});
  const [openAsset, setOpenAsset] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetch('./data/contentwaggle.json')
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setLoadError('Could not load data/contentwaggle.json.'));
  }, []);
  // Deep links from the other PMM OS tools: ?as=u3&preview=a8, ?asset=a2, ?as=u3&competitor=Paystream, ?view=stale
  const [deep] = useState(() => { try { return Object.fromEntries(new URLSearchParams(window.location.search)); } catch { return {}; } });
  const [libraryFilter, setLibraryFilter] = useState(() => (deep.competitor ? { competitor: deep.competitor } : null));
  useEffect(() => {
    if (!data) return;
    const valid = (id) => data.people.some((p) => p.id === id);
    let as = deep.as && valid(deep.as) ? deep.as : null;
    if (deep.asset && !as) as = data.people.find((p) => p.id === viewAs)?.role === 'pmm' ? viewAs : 'u1';
    if (as) { setViewAs(as); store.set('cw.viewAs', as); }
    const pm = data.people.find((p) => p.id === (as ?? viewAs))?.role === 'pmm';
    if (deep.view) setView(deep.view);
    else if (as) setView(pm ? (deep.asset ? 'library' : 'home') : 'library');
    if (deep.asset && pm !== false) setOpenAsset(deep.asset);
    if (deep.preview) setViewer({ asset: deep.preview, internal: true });
    if (deep.as || deep.asset || deep.preview || deep.competitor) track('deep_link', { from: document.referrer ? new URL(document.referrer).hostname : 'direct' });
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { track('page_view_tab', { tab: view }); }, [view]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  const today = data?.meta.as_of;
  const settings = useMemo(() => (data ? { ...data.settings, ...settingsEdit } : null), [data, settingsEdit]);
  const people = data?.people ?? [];
  const me = people.find((p) => p.id === viewAs);
  const isPmm = me?.role === 'pmm';

  const assets = useMemo(() => {
    if (!data) return [];
    return [...data.assets, ...added].map((a) => assetView(a, { settings, today, edits }));
  }, [data, added, edits, settings, today]);
  const links = useMemo(() => (data ? [...data.links, ...extraLinks].map((l) => linkView(l, extraEvents)) : []), [data, extraLinks, extraEvents]);
  const prospects = useMemo(() => (data ? [...data.prospects, ...crm.contacts] : []), [data, crm]);
  const flags = useMemo(() => (data ? staleFlags(data.facts, assets, resolved) : []), [data, assets, resolved]);
  const slack = useMemo(() => (data ? buildSlack({ data, assets, links, flags, prospects, extra: extraSlack, today }) : []), [data, assets, links, flags, prospects, extraSlack, today]);

  if (loadError) return <div className="main"><div className="banner error">{loadError}</div></div>;
  if (!data) return <div className="main"><p className="note">Loading the demo…</p></div>;

  const nowStamp = () => { const d = new Date(); const z = (n) => String(n).padStart(2, '0'); return `${today}T${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
  const person = (id) => people.find((p) => p.id === id);
  const asset = (id) => assets.find((a) => a.id === id);
  const say = (to, text, extra = {}) => setExtraSlack((s) => [...s, { id: `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`, to, at: nowStamp(), text, ...extra }]);
  const edit = (id, patch) => setEdits((e) => ({ ...e, [id]: { ...(e[id] ?? {}), ...patch } }));

  // ---- PMM actions ----
  const actions = {
    approve: (id, goLive) => {
      const a = asset(id);
      const scheduled = goLive && goLive > today;
      edit(id, { status: scheduled ? 'scheduled' : 'live', approved: today, last_reviewed: today, go_live: scheduled ? goLive : undefined, review_days: a.review_days ?? a.interval });
      track('approve', { scheduled });
      setToast(scheduled ? `${a.title} is scheduled for ${goLive}. Reps won't see it until then.` : `${a.title} is live. Reps can find and send it now.`);
    },
    goLiveNow: (id) => { edit(id, { status: 'live', go_live: today }); say(asset(id).owner, `*${asset(id).title}* went live today, as scheduled. Reps can find it in the sales library now.`, { kind: 'live', asset: id }); setToast('Went live. The owner was told in Slack.'); },
    confirmReviewed: (id) => { edit(id, { last_reviewed: today }); setToast(`Review recorded. Next review in ${asset(id).interval} days.`); },
    setInterval: (id, n) => edit(id, { review_days: n }),
    reassign: (id, owner) => {
      const a = asset(id);
      const prev = a.owner;
      edit(id, { owner });
      say(owner, `You now own *${a.title}*. Its review schedule (every ${a.interval} days, next ${a.nextReview ?? 'on approval'}) and its notifications come to you from now on.`, { kind: 'reassign', asset: id });
      say(prev, `*${a.title}* was reassigned to ${person(owner).name}. You won't get its notifications any more.`, { kind: 'reassign', asset: id });
      setToast(`${person(owner).name} now owns ${a.title} and its notifications.`);
    },
    retire: (id, replacement) => {
      const a = asset(id);
      edit(id, { status: 'obsolete', retired: today, replaced_by: replacement || null });
      const open = links.filter((l) => l.asset === id).length;
      setToast(`${a.title} is retired.${open ? ` ${open} sent link${open > 1 ? 's' : ''} now show the “updated” page${replacement ? ' with the replacement' : ''}.` : ''}`);
    },
    moveFolder: (id) => {
      const a = asset(id);
      if (a.folder === 'external') {
        edit(id, { folder: 'internal' });
        const n = links.filter((l) => l.asset === id).length;
        setToast(`Moved to internal-only. Permissions tightened${n ? ` and ${n} prospect link${n > 1 ? 's' : ''} now show “no longer available”` : ''}.`);
      } else {
        edit(id, { folder: 'external', status: 'pending' });
        say(a.owner, `*${a.title}* moved to external-access. Please confirm it's safe to share with prospects before reps can send it.`, { kind: 'approve', asset: id });
        setToast('Moved to external-access. It needs the owner\'s approval again before reps can send it.');
      }
    },
    resolveFlag: (fid, state, assetId) => { setResolved((r) => ({ ...r, [fid]: state })); if (state === 'fixed') edit(assetId, { version: (asset(assetId).version ?? 1) + 1, last_reviewed: today }); setToast(state === 'fixed' ? 'Marked fixed. A new version was snapshotted and sent links now show it.' : 'Dismissed. The claim stays as written.'); },
    ingest: (drop) => {
      const id = `n-${drop.id}`;
      setAdded((a) => [...a, {
        id, title: drop.title, type: drop.type, folder: drop.folder, status: 'pending', file: drop.file, owner: drop.creator, creator: drop.creator,
        created: today, review_days: null, version: 1, summary: drop.summary, tags: drop.tags, pages: drop.pages, internal_views: [],
      }]);
      setDrops((d) => [...d, drop.id]);
      say(drop.creator, `New file in *${drop.folder === 'external' ? 'external-access' : 'internal-only'}*: *${drop.title}*. I wrote a summary and suggested tags. Approve it to make it visible to reps, or set a go-live date.`, { kind: 'approve', asset: id });
      track('ingest', { folder: drop.folder });
      return id;
    },
    saveSettings: (patch) => { setSettingsEdit((s) => ({ ...s, ...patch })); setToast('Master settings saved. Assets without their own schedule follow them.'); },
  };

  // ---- Rep actions ----
  const createLinks = (assetIds, email, name) => {
    const e = email.trim().toLowerCase();
    let contact = prospects.find((p) => p.email === e);
    let createdContact = false;
    if (!contact) {
      contact = { email: e, name: name?.trim() || nameFromEmail(e), title: '', company: companyFromEmail(e), owner: viewAs, in_crm: false, created_by_cw: today, deal: '' };
      setCrm((c) => ({ ...c, contacts: [...c.contacts, contact] }));
      createdContact = true;
    }
    const made = assetIds.map((aid) => ({
      id: `x${Date.now().toString(36)}${aid}`, code: newCode(`${aid}${e}${Date.now()}`), asset: aid, version: asset(aid).version, rep: viewAs, prospect: e, created: nowStamp(), events: [],
    }));
    setExtraLinks((l) => [...l, ...made]);
    setCrm((c) => ({ ...c, timeline: [...c.timeline, ...made.map((m) => ({ email: e, at: m.created, text: `Content shared by ${me.name}: ${asset(m.asset).title}` }))] }));
    track('links_created', { count: made.length, new_contact: createdContact });
    return { made, contact, createdContact };
  };

  const recordOpen = (link, ev) => {
    setExtraEvents((x) => ({ ...x, [link.id]: [...(x[link.id] ?? []), ev] }));
    const p = prospects.find((c) => c.email === link.prospect);
    const a = asset(link.asset);
    const who = p?.name ?? link.prospect;
    if (ev.kind === 'scan') { track('scan_filtered'); return false; }
    if (ev.kind === 'redirect') {
      say(link.rep, `${who} clicked your link to *${a.title}*, which has been retired. They were shown the current version instead.`, { kind: 'open', link: link.id });
      setCrm((c) => ({ ...c, timeline: [...c.timeline, { email: link.prospect, at: ev.at, text: `Opened a retired link: ${a.title} (shown the replacement)` }] }));
      return true;
    }
    const first = link.opens.length === 0;
    const throttled = !first && link.lastOpen && (new Date(ev.at) - new Date(link.lastOpen)) < settings.rep_alert_throttle_min * 6e4 && !ev.forward;
    if (!throttled) {
      say(link.rep, ev.forward
        ? `Someone new opened *${a.title}*, sent to ${who} (${ev.device}, ${ev.where}). It looks forwarded. Want to add them to the ${p?.deal || 'deal'} in HubSpot?`
        : `${who}${p?.company ? ` (${p.company})` : ''} ${first ? 'opened' : 'opened again'}: *${a.title}*.`, { kind: 'open', link: link.id, evAt: ev.at });
    }
    setCrm((c) => ({ ...c, timeline: [...c.timeline, { email: link.prospect, at: ev.at, text: `${ev.forward ? 'Possible forward opened' : 'Opened'}: ${a.title}` }] }));
    track('prospect_open', { forward: Boolean(ev.forward) });
    return !throttled;
  };
  const recordPages = (link, evAt, pages) => {
    setExtraEvents((x) => ({ ...x, [link.id]: (x[link.id] ?? []).map((e) => (e.at === evAt ? { ...e, pages } : e)) }));
    const a = asset(link.asset);
    const top = pages.indexOf(Math.max(...pages));
    if (pages[top] > 0) {
      setExtraSlack((s) => s.map((m) => (m.link === link.id && m.evAt === evAt
        ? { ...m, thread: [...(m.thread ?? []), `They spent the most time on page ${top + 1}, “${a.pages[top].h}” (${pages[top]}s), and saw ${pages.filter((p) => p > 0).length} of ${pages.length} pages.`] }
        : m)));
    }
  };

  const switchView = (v) => {
    setViewAs(v); store.set('cw.viewAs', v);
    const pm = people.find((p) => p.id === v)?.role === 'pmm';
    setView(pm ? 'home' : 'library'); setOpenAsset(null); setViewer(null);
    track('view_as', { as: pm ? 'pmm' : 'rep' });
  };
  const resetDemo = () => { KEYS.forEach(store.del); setEdits({}); setAdded([]); setResolved({}); setExtraLinks([]); setExtraEvents({}); setExtraSlack([]); setCrm({ contacts: [], timeline: [] }); setDrops([]); setSettingsEdit({}); setOpenAsset(null); setToast('Demo reset.'); };
  const dirty = KEYS.some((k) => store.get(k, null) != null);

  const nav = isPmm ? PMM_NAV : REP_NAV;
  const go = (v) => { setView(v); setOpenAsset(null); window.scrollTo?.(0, 0); };
  const mine = (a) => a.owner === viewAs;
  const todo = isPmm ? assets.filter((a) => mine(a) && (a.status === 'pending' || a.status === 'review')).length + flags.filter((f) => f.state === 'open' && mine(f.asset)).length : 0;
  const myUnread = slack.filter((m) => m.to === viewAs).length;
  const head = isPmm ? HEADS[view] : (view === 'library' ? HEADS.repLibrary : HEADS[view]);
  const ctx = { data, assets, links, people, prospects, flags, crm, settings, today, me, viewAs, person, asset, actions, slack, drops, setOpenAsset, go, setViewer };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="8" fill="var(--ink)" />
            <path d="M16 6.5 24.2 11.2v9.6L16 25.5 7.8 20.8v-9.6Z" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M11.5 16c0-2.2 2.2-2.2 4.5 0s4.5 2.2 4.5 0-2.2-2.2-4.5 0-4.5 2.2-4.5 0Z" fill="none" stroke="var(--honey)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <span className="brand-name">ContentWaggle</span>
        </div>
        <label className="view-as">
          <span>Viewing as</span>
          <select value={viewAs} onChange={(e) => switchView(e.target.value)}>
            <optgroup label="Product marketing">
              {people.filter((p) => p.role === 'pmm').map((p) => <option key={p.id} value={p.id}>{p.name}, {p.admin ? 'PMM lead (admin)' : 'PMM'}</option>)}
            </optgroup>
            <optgroup label="Sales">
              {people.filter((p) => p.role === 'rep').map((p) => <option key={p.id} value={p.id}>{p.name}, {p.title}</option>)}
            </optgroup>
          </select>
        </label>
        <nav className="nav" aria-label="Main">
          {nav.map((g) => (
            <React.Fragment key={g.group}>
              <div className="nav-group-label">{g.group}</div>
              {g.items.map((it) => (
                <button key={it.id} aria-current={view === it.id ? 'page' : undefined} onClick={() => go(it.id)}>
                  <Icon name={it.icon} />{it.label}
                  {it.id === 'home' && todo > 0 ? <span className="nav-count">{todo}</span>
                    : it.id === 'slack' && myUnread > 0 ? <span className="nav-count quiet">{myUnread}</span>
                      : it.hint && <span className="verb-hint">{it.hint}</span>}
                </button>
              ))}
            </React.Fragment>
          ))}
        </nav>
        <div className="side-card">
          <h4>Files stay in</h4>
          <div className="big">{data.meta.storage}</div>
          <div className="sub">{data.meta.root}: internal-only and external-access</div>
        </div>
        <div className="side-card">
          <h4>Context from</h4>
          <a className="big" href={data.meta.hivemind} target="_blank" rel="noreferrer">Hivemind</a>
          <div className="sub">Products, personas, competitors and the facts behind stale claim checks</div>
        </div>
        <div className="sidebar-foot">
          <span className="mode-pill demo">Demo data · {data.meta.company}</span>
          {dirty && <button className="btn small ghost" onClick={resetDemo}>Reset demo</button>}
          <a className="btn small ghost" href={REPO_URL} target="_blank" rel="noreferrer"><Icon name="github" />Source and PRD</a>
        </div>
      </aside>

      <main className="main">
        <div className="banner">
          <span>Demo data for a fictional company, as of {today}. Changes you make are saved in this browser only.</span>
        </div>
        {head && !openAsset && (
          <header className="page-head">
            <div><h1>{head[0]}</h1><p>{head[1]}</p></div>
          </header>
        )}

        {openAsset && isPmm && <AssetDrawer {...ctx} a={asset(openAsset)} onClose={() => setOpenAsset(null)} />}
        {!openAsset && isPmm && view === 'home' && <PmmHome {...ctx} />}
        {!openAsset && isPmm && view === 'library' && <Library {...ctx} />}
        {!openAsset && isPmm && view === 'folders' && <Folders {...ctx} />}
        {!openAsset && isPmm && view === 'stale' && <StaleClaims {...ctx} />}
        {!openAsset && isPmm && view === 'signals' && <Signals {...ctx} />}
        {!openAsset && isPmm && view === 'settings' && <Settings {...ctx} />}
        {!isPmm && view === 'library' && <SalesLibrary {...ctx} createLinks={createLinks} initialFilter={libraryFilter} onFilterUsed={() => setLibraryFilter(null)} />}
        {!isPmm && view === 'links' && <MyLinks {...ctx} recordOpen={recordOpen} nowStamp={nowStamp} />}
        {view === 'slack' && <SlackPanel {...ctx} messages={slack.filter((m) => m.to === viewAs)} />}
      </main>

      {viewer && <Viewer {...ctx} viewer={viewer} nowStamp={nowStamp} recordOpen={recordOpen} recordPages={recordPages} onClose={() => setViewer(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
      <Tour data={data} assets={assets} links={links} flags={flags} quiet={Boolean(deep.as || deep.asset || deep.preview || deep.competitor)} onGo={(as, v) => { if (as !== viewAs) switchView(as); go(v); }} />
    </div>
  );
}

