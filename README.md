# ContentWaggle

**Sales enablement content that knows when it's stale, and who opened it.**

ContentWaggle is the enablement layer of the Product Marketing OS. Files stay in Google Drive, in two
watched folders: internal-only and external-access. A new file is timestamped, locked down,
snapshotted, summarized and tagged, and its creator gets a Slack DM to approve it or schedule a go-live
date. Every asset has an owner and a review schedule. When a fact changes in
[Hivemind](https://github.com/jamesallgood99/hivemind), every live asset that still says the old thing
goes back to its owner. Reps see only live content and send it as tracked links, one per prospect. When
a buyer opens one, the rep hears about it in Slack, with the page they lingered on, and HubSpot gets the
event.

In a hive, the waggle dance is how a bee tells the others where the good stuff is.

**[Open the live demo](https://jamesallgood99.github.io/contentwaggle/)** · Built by
[James Allgood](https://www.linkedin.com/in/jamesallgood) · [Read the PRD](docs/PRD.md)

![Stale claims in ContentWaggle: three facts that changed in Hivemind, and the live assets that still state the old ones](docs/screenshot.png)

> Demo data only. Acme Corp and every person, prospect, competitor, customer and figure in this repo
> are fictional, and match the Hivemind demo.

## Why this exists

Enablement content drifts. A competitor raises prices, a launch changes the CFO message, pricing moves
to a platform fee, and the battlecard, the deck and the call guide keep saying last quarter's version.
Reps send outdated or internal-only material because they can't tell the difference. And nobody knows
which content buyers actually read.

Review dates help, but facts change on their own schedule. ContentWaggle checks content against the
facts the rest of the PMM OS already tracks.

## What's in the demo

Built on the same design system as the [GTM Simulator](https://jamesallgood99.github.io/gtm-simulator/),
with the same project ribbon and a guided tour on first visit. Use **Viewing as** at the top of the
sidebar to switch between the PMM team (Nora Patel, Theo Grant) and the sales team.

**As a product marketer**

| View | What it shows |
| --- | --- |
| **Home** | Your to-do list: files waiting for approval, reviews past due, stale claims, what's coming up and what just went live. Switch between your content and the whole team's |
| **Library** | Every asset with its audience, status, owner, age, next review, internal views and prospect opens. Open one to approve, schedule, reassign, change its review schedule, move it between folders, retire it with a replacement, and see time spent on each page |
| **Watched folders** | The two Drive folders. Drop a new file in and watch the pipeline: detected, timestamped, permissions set, snapshot rendered, summarized and tagged, claims checked, owner asked |
| **Stale claims** | Facts that changed in Hivemind, the live assets that still contradict them, and a suggested rewrite for each |
| **Prospect signals** | Every tracked link, opens and forwards, security-scanner clicks filtered out, and what was written to HubSpot |
| **Slack** | The DMs ContentWaggle sent you. Only an asset's owner gets its notifications |
| **Settings** | Master review and notification rules, the tag taxonomy, storage connectors and integrations |

**As a sales rep**

| View | What it shows |
| --- | --- |
| **Sales library** | Live content only, filtered by stage, persona, competitor, product and type. Internal-only assets can be read but not sent. Add external assets, enter a prospect's email, and get one tracked link per asset. Unknown emails become new HubSpot contacts |
| **My links** | Every link you sent and what happened to it. Open a link as the prospect, or as someone they forwarded it to, and watch the signal arrive. Simulate a security-scanner click to see it filtered |
| **Slack** | Open alerts, forward alerts, and a thread reply with the page the buyer spent the most time on |

Changes you make are saved in your browser. **Reset demo** clears them.

## How it works

- **Files stay in storage.** ContentWaggle stores metadata, the file URL and a snapshot of each approved
  version. Reps and prospects only ever see snapshots, so edits in Drive change nothing until the owner
  approves them, and ContentWaggle always knows which version a buyer saw.
- **Audience comes from the folder.** Both folders stay locked to employees. Prospects reach
  external-access content only through the tracked viewer, never a Drive share link.
- **Opens are real opens.** A link counts as opened only when a browser runs the viewer page, so email
  security scanners (Safe Links, Mimecast and the like) don't set off false alerts.
- **Retired content redirects.** Links to an obsolete asset show an "updated" page with its replacement.

The demo is a static React app with fictional data; there's no backend. The [PRD](docs/PRD.md) covers the
full product: connectors for Google Drive, Egnyte, SharePoint, Box and Dropbox, the data model, edge cases,
hosting and phasing.

## Run it locally

```bash
cd app
npm install
npm run dev
```

Pushes to `main` deploy to GitHub Pages through `.github/workflows/pages.yml`.

## Part of the Product Marketing OS

[Hivemind](https://github.com/jamesallgood99/hivemind) ·
[GTM Simulator](https://github.com/jamesallgood99/gtm-simulator) ·
[Pricing Lab](https://github.com/jamesallgood99/pricing-lab) ·
[Competitive Intel Tracker](https://github.com/jamesallgood99/competitive-intel-tracker) ·
[Prospecting Agents](https://github.com/jamesallgood99/acme-prospecting-agents) ·
[Full-Funnel Attribution](https://github.com/jamesallgood99/full-funnel-attribution) ·
[Win/Loss Engine](https://github.com/jamesallgood99/win-loss-engine) ·
[AI Search Visibility](https://github.com/jamesallgood99/ai-search-visibility) ·
[RampTime](https://github.com/jamesallgood99/ramptime) ·
ContentWaggle

MIT licensed.
