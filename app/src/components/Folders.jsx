import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';
import { StatusChip, Tags } from './Pmm.jsx';
import { fmtDate, allTags } from '../lib/model.js';

const FOLDERS = [
  { id: 'internal', name: 'internal-only', who: 'Employees only', perm: 'Locked to @acme.example. Never shareable outside the company.' },
  { id: 'external', name: 'external-access', who: 'Can go to prospects', perm: 'Also locked to employees. Prospects only reach it through ContentWaggle\'s tracked viewer.' },
];

function steps(drop, person, data) {
  const folder = drop.folder === 'external' ? 'external-access' : 'internal-only';
  const now = new Date();
  const time = `${((now.getHours() + 11) % 12) + 1}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() < 12 ? 'am' : 'pm'}`;
  return [
    ['Detected', `Drive webhook: new file in /${folder}`],
    ['Timestamped', `${fmtDate(data.meta.as_of)}, ${time}. Creator from Drive metadata: ${person(drop.creator).name}, who becomes the owner`],
    ['Permissions set', drop.folder === 'external' ? 'Locked to @acme.example employees. Prospects will only see the snapshot through tracked links' : 'Locked to @acme.example employees. It can never get a prospect link'],
    ['Snapshot rendered', `${drop.pages.length} page${drop.pages.length > 1 ? 's' : ''}, version 1. This is what reps and prospects will see`],
    ['Summarized and tagged', `Summary written and ${allTags(drop).length} tags suggested, using Hivemind's product, persona and competitor names`],
    ['Claims checked', drop.claims.length ? `${drop.claims.length} claim${drop.claims.length > 1 ? 's' : ''} pulled out and checked against Hivemind: no conflicts` : 'No checkable claims found'],
    ['Saved', 'Metadata and the Drive URL written to the database. Status: pending approval'],
    ['Owner asked', `Slack DM sent to ${person(drop.creator).name} to review and approve`],
  ];
}

export default function Folders({ data, assets, drops, actions, person, me, setOpenAsset }) {
  const [run, setRun] = useState(null); // { drop, n, id }
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);

  const start = (drop) => {
    clearInterval(timer.current);
    const total = steps(drop, person, data).length;
    setRun({ drop, n: 0, id: null });
    let n = 0;
    timer.current = setInterval(() => {
      n += 1;
      if (n >= total) {
        clearInterval(timer.current);
        const id = actions.ingest(drop);
        setRun({ drop, n, id });
      } else setRun((r) => ({ ...r, n }));
    }, 650);
  };
  const left = data.drops.filter((d) => !drops.includes(d.id));
  const list = run ? steps(run.drop, person, data) : [];

  return (
    <div className="folders">
      <div className="drive">
        <div className="drive-path"><Icon name="docs" />{data.meta.storage} / {data.meta.root}</div>
        {FOLDERS.map((f) => {
          const files = assets.filter((a) => a.folder === f.id && !a.source).sort((a, b) => (a.created < b.created ? 1 : -1));
          return (
            <div key={f.id} className={`folder f-${f.id}`}>
              <div className="folder-head">
                <span className="folder-ico"><Icon name={f.id === 'external' ? 'send' : 'lock'} /></span>
                <div><b>/{f.name}</b><small>{f.who} · {files.length} files</small></div>
              </div>
              <p className="note folder-perm">{f.perm}</p>
              {f.id === 'internal' && <p className="note folder-perm">Battlecards aren't files here: {assets.filter((a) => a.source).length} sync in from the <a href={data.meta.ci} target="_blank" rel="noreferrer">Competitive Intel Tracker</a> as internal-only assets.</p>}
              <ul className="files">
                {files.map((a) => (
                  <li key={a.id} className={run?.id === a.id ? 'fresh' : ''}>
                    <button onClick={() => setOpenAsset(a.id)}><span className="mono">{a.file}</span><small>{fmtDate(a.created)} · {person(a.creator).name}</small></button>
                    <StatusChip a={a} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="vstack">
        <div className="panel">
          <div className="panel-title">Drop a new file</div>
          <p className="note" style={{ marginBottom: 12 }}>In real use, people save files into the Drive folders as they always do. Here, pick one to drop in.</p>
          {left.length === 0 && !run && <p className="empty slim">Both demo files are in. Reset the demo to drop them again.</p>}
          <div className="vstack">
            {left.map((d) => (
              <div key={d.id} className="drop-card">
                <div><span className="mono">{d.file}</span><small>by {person(d.creator).name} → /{d.folder === 'external' ? 'external-access' : 'internal-only'}</small></div>
                <button className="btn accent small" disabled={run && !run.id} onClick={() => start(d)}><Icon name="upload" />Drop it in</button>
              </div>
            ))}
          </div>
        </div>

        {run && (
          <div className="panel" aria-live="polite">
            <div className="panel-title">Ingesting {run.drop.file}</div>
            <ol className="pipeline">
              {list.map(([h, t], i) => (
                <li key={h} className={i < run.n ? 'done' : i === run.n && !run.id ? 'now' : 'wait'}>
                  <span className="pl-dot">{i < run.n ? <Icon name="check" /> : i + 1}</span>
                  <div><b>{h}</b><small>{t}</small></div>
                </li>
              ))}
            </ol>
            {run.id && (
              <div className="callout-inline">
                <p><b>Waiting on {person(run.drop.creator).name}.</b> {run.drop.creator === me.id ? 'Check your Slack, or approve it here.' : `They got the Slack DM, not you: notifications only go to the owner.`}</p>
                <div className="sugg"><span className="ai-tag">Suggested tags</span><Tags a={run.drop} /></div>
                <button className="btn" onClick={() => setOpenAsset(run.id)}>Open it</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
