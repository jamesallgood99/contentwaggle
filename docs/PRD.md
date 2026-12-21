# ContentWaggle PRD

Dec 20, 2026 · @James Allgood

## Overview

ContentWaggle is the sales enablement layer of the Hivemind PMM OS. It tracks every piece of enablement content from creation to retirement, puts the right asset in front of reps, and tells the team when a prospect actually opens what they were sent.

In a hive, the waggle dance is how a bee tells the others where the good stuff is. ContentWaggle does the same job for a sales team: PMM drops content in a folder, ContentWaggle tells the field it exists, and every open by a prospect sends a signal back to the rep and to HubSpot.

**The problem it solves**

- PMMs lose track of which assets are current, which are stale and which should never leave the building.
- Reps send outdated or internal-only material because they can’t tell the difference.
- Nobody knows which content actually gets opened by buyers, so PMM can’t tell what’s working.
- Content lives in whatever storage the company already uses (SharePoint, Google Drive, Egnyte, Box or Dropbox), and none of those tools understands sales stage, competitor or product.

**Where it sits in the PMM OS**

Hivemind holds market and product context. ContentWaggle uses that context to suggest tags and summaries, and sends usage and open data back to Hivemind so the Competitive Intel Tracker, pricing and GTM Simulator tools can see which messages land with buyers. RampTime can point new hires at the live, approved content library instead of a stale folder.

## Goals, non-goals and success metrics

ContentWaggle succeeds when reps only send current, approved, external-safe content, and PMM can see what buyers open.

**Goals**

1. One source of truth for enablement content, without moving files out of the storage the company already uses.
2. Every asset carries an owner, a status, an audience (internal or external), tags and a review date.
3. Owners are told, without chasing, when content needs review, goes live or goes stale.
4. Reps find content by product, sales stage, competitor and type, and send it as a tracked link.
5. Every prospect open reaches the rep in Slack and lands on the contact in HubSpot.
6. PMM sees which assets are used internally and opened externally.

**Non-goals for v1**

- Editing or designing content. Authors keep using PowerPoint, Docs, Figma and so on.
- Interactive formats in the viewer (live spreadsheets, calculators). v1 shows these as a static snapshot or links to the source for internal use.
- CRMs other than HubSpot.
- Replacing the storage platform’s own permissions model for files outside the two watched folders.

**Success metrics**

| Metric | Target |
| --- | --- |
| Share of external sends that use a tracked ContentWaggle link | 90% within 90 days of rollout |
| Live assets past their review date | Under 10% at any time |
| Time from file drop to owner approval request | Under 10 minutes |
| Prospect open to rep Slack alert | Under 60 seconds |
| Prospect opens written to HubSpot | 100% of non-bot opens |
| Obsolete assets opened by prospects | Zero, because retired links redirect |

## Users and core jobs

Four roles use ContentWaggle; only PMMs and admins change content, and prospects never log in.

| Role | Where they work | Core jobs |
| --- | --- | --- |
| PMM (content owner) | PMM home page, Slack, email | Drop files in a watched folder, approve AI summaries and tags, set review schedules, retire or reassign content, see usage |
| Sales rep (AE, SDR, AM, CS) | Sales library, Slack | Find content by tag, preview it, generate tracked links for a prospect, get open alerts |
| Prospect | Tracked link in an email | Open the content with no login; see a pointer to the current version if the asset was retired |
| Admin | Settings | Connect storage, Slack, email and HubSpot; set master notification rules; manage the tag taxonomy and roles |

**Key rules**

- Every asset has exactly one owner. Only the owner gets that asset’s notifications.
- An admin or the current owner can reassign an asset. The new owner takes over its notifications and review schedule from that moment.
- Reps see only content that is live. Draft, pending-approval, scheduled and obsolete content is hidden from them.

## Content lifecycle

Content enters ContentWaggle by being dropped into one of two watched folders, and its folder sets its audience. The file never moves; ContentWaggle stores its metadata and URL and controls who can reach it.

**The two watched folders**

| Folder | Audience | Permissions ContentWaggle sets at the source |
| --- | --- | --- |
| internal-only | Employees only | Restricted to the company domain or employee group. Never shareable outside. |
| external-access | Can be sent to prospects | Restricted at the source too. Prospects reach it only through ContentWaggle’s tracked viewer, never a raw share link. |

**Ingestion: what happens when a file lands**

1. The connector detects the new file (webhook where the platform offers one, polling every 5 minutes where it doesn’t).
2. ContentWaggle timestamps it and records the creator from the storage platform’s file metadata.
3. Permissions are adjusted to match the folder (table above).
4. An AI pass reads the file, writes a 2–3 sentence summary and suggests tags, using Hivemind context for product names, personas and competitors.
5. A record is written to the database with the file URL, audience, creator, summary, suggested tags and status *Pending approval*.
6. The creator becomes the owner and gets a Slack DM or email (their choice) with the summary, the suggested tags, a review-schedule default and buttons to approve, edit or set a go-live date.
7. On approval ContentWaggle renders a read-only snapshot of that version (see Storage connectors), and the asset becomes *Live*, or *Scheduled* if the owner set a future go-live date.

**Statuses**

| Status | Meaning | Visible to reps |
| --- | --- | --- |
| Pending approval | Ingested, waiting for the owner | No |
| Scheduled | Approved with a future go-live date | No |
| Live | Approved and current | Yes |
| Review due | Live, but past its review date | Yes, with a “review due” flag shown to PMM only |
| Obsolete | Retired by the owner or admin | No; existing prospect links redirect |

```mermaid
stateDiagram-v2
    [*] --> Pending: file dropped in a watched folder
    Pending --> Live: approve, go live now
    Pending --> Scheduled: approve, future date
    Scheduled --> Live: go-live date
    Live --> ReviewDue: review date passes
    ReviewDue --> Live: confirmed current
    ReviewDue --> Obsolete: retire
    Live --> Obsolete: retire
```

Owners can also retire a live asset at any time, and a new version sends it back to the owner to re-confirm.

**Review schedules**

- Master settings set the default review interval (for example 90 days) and the reminder cadence.
- Each asset can override the interval (a battlecard every 30 days, a case study every 12 months).
- When an asset passes its review date, its owner is reminded. The owner confirms it is still current (the review clock resets), uploads a new version, or marks it obsolete.
- Scheduled content goes live automatically on its date, and the owner is told it went live.

**Moving files between folders**

Moving a file from external-access to internal-only changes its audience at once: permissions tighten and every open prospect link for it shows the “no longer available” page. Moving the other way puts the asset back into *Pending approval* so the owner confirms it is safe to share.

## Tagging system

Tags are a fixed taxonomy that admins manage, so reps can filter reliably; the AI suggests tags and the owner confirms them.

| Tag group | Values (examples) | Multi-select | Source |
| --- | --- | --- | --- |
| Product | Each product or module | Yes | Hivemind product list |
| Content type | Deck, one-pager, battlecard, case study, demo video, ROI calculator, whitepaper, email template | No | Admin list |
| Sales stage | Prospecting, discovery, demo, evaluation, proposal, negotiation, onboarding, renewal | Yes | Matched to HubSpot deal stages |
| Competitor | Each tracked competitor | Yes | Competitive Intel Tracker |
| Persona | Buyer, champion, economic buyer, technical evaluator | Yes | Hivemind personas |
| Industry or segment | Verticals and company sizes | Yes | Admin list |
| Audience | Internal-only or external-access | No | Set by folder, not editable |

**Rules**

- Admins add, rename or retire tag values. Renaming updates every tagged asset.
- Product, Competitor and Persona values sync from Hivemind so the whole PMM OS uses the same names.
- Sales stage values map to HubSpot deal stages, so the sales library can show “content for this deal’s stage” later.
- An asset needs at least a product, a content type and a sales stage before it can be approved.

## PMM home page and notifications

The PMM home page is a to-do list first and a library second: it opens on what needs the PMM’s attention today.

**Home page sections, top to bottom**

1. **Needs your approval**: newly ingested assets you own, with the AI summary and suggested tags, approvable inline.
2. **Review due**: your live assets past their review date, oldest first, with confirm, replace and retire actions.
3. **Went live**: your scheduled assets that went live in the last 7 days.
4. **Coming up**: your scheduled assets and the next 30 days of review dates.
5. **All content**: the full library with filters for owner, status, audience, tags and age. The “my content” filter is on by default; a team view shows everyone’s.
6. **Usage**: per asset, internal views and the people who viewed it, tracked links sent, prospect opens, and the last open date.

**Notifications**

- Only the asset’s owner gets its notifications. Reassigning an asset moves future notifications to the new owner.
- Each owner picks Slack DM, email or both.
- Master settings (admin) control the defaults: review reminder lead time (for example 14 days before due), repeat reminders while overdue (for example weekly), and whether to send a daily digest or individual messages.

| Event | Who is told | Default channel |
| --- | --- | --- |
| New file ingested, needs approval | Owner (the creator) | Slack DM |
| Review date coming up | Owner | Daily digest |
| Review overdue | Owner, repeating until resolved | Slack DM |
| Scheduled asset went live | Owner | Slack DM |
| Asset reassigned | New owner and previous owner | Slack DM |
| File moved between folders or deleted at the source | Owner | Slack DM |
| Prospect opened a tracked link | The rep who sent it (see Prospect viewer) | Slack DM |

## Sales library and tracked-link sending

Reps see only live content, filtered by tags, and every external send goes out as a tracked link tied to one prospect’s email.

**Browsing**

- Filter by product, sales stage, competitor, content type, persona and industry. Filters combine.
- Each card shows the title, type, summary, tags, last-reviewed date and an “internal only” badge where it applies.
- Internal-only assets open for reading but have no “get link” action, so they can’t be sent.
- Reps preview any asset in the browser without downloading it. Previews count as internal views.

**Sending content**

1. The rep ticks one or more external assets into a send tray.
2. The rep enters the prospect’s email address (and, optionally, more recipients, each tracked separately).
3. ContentWaggle creates one unique tracked link per asset per recipient and records the rep, the prospect and the time.
4. The rep copies the links, or a ready-made block with titles and links, into their own email. v1 doesn’t send email itself; reps keep using their own inbox.
5. If the prospect’s email isn’t a HubSpot contact yet, ContentWaggle creates the contact, owned by the rep, and logs a “content shared” activity on it.

**Later (not v1)**

- A Gmail and Outlook sidebar that does the same without leaving the inbox.
- “Suggested for this deal”: pick a HubSpot deal and see content matched to its stage and competitors.

## Prospect viewer, open tracking, HubSpot and Slack

A prospect open counts only when a real browser loads ContentWaggle’s viewer page; that one rule keeps tracking accurate and stops email scanners from setting off false alerts.

**What the prospect sees**

- The link points to ContentWaggle’s own domain (for example `view.contentwaggle.app/abc123`), never to the storage platform.
- The viewer page shows the asset with the company’s branding and a download button where the owner allows downloads. No login.
- The viewer shows the approved snapshot, page by page, so the source file in Drive is never exposed and stays locked to employees.

**What happens on an open**

1. The viewer page loads and runs a small script that confirms a real browser (not a link scanner) opened it.
2. ContentWaggle logs the open: link, asset, prospect, rep, time, first or repeat open, and approximate location and device.
3. The rep gets a Slack DM within 60 seconds: who opened what, whether it’s a first or repeat open, and which pages they spent the most time on (for example “3 min on the pricing slide”). Page detail follows in a thread reply once the viewer closes the page.
4. HubSpot is updated: a timeline event on the contact (“Opened: \[asset title\]”), the contact’s “last content opened” property, and the open count. If the contact is missing, ContentWaggle creates it first.
5. The open shows up in the asset’s usage on the PMM home page.

**Bot and scanner filtering**

- A request that never runs the viewer script (Outlook Safe Links, Mimecast, Proofpoint and similar) is logged as a scan, not an open, and triggers no alert.
- Known scanner IP ranges and user agents are also filtered.
- Opens by the sending rep or other employees (matched on company SSO or email domain) count as internal views, not prospect opens.

**Repeat opens**

Every open is logged. To avoid noise, the rep’s Slack alert for the same prospect and asset is limited to one every 30 minutes; HubSpot gets every open.

**Retired or restricted content**

If an asset is obsolete, has moved to internal-only, or was deleted at the source, its links show a short “this content has been updated” page. Where the owner linked a replacement asset, the page offers it, served as a new tracked link for the same prospect and rep.

## Storage connectors and internal access tracking

Every storage platform plugs in through one connector interface, so the rest of ContentWaggle never knows which platform holds a file. Build order: Google Drive, then Egnyte, then SharePoint, Box and Dropbox.

**Files stay in storage; ContentWaggle serves snapshots**

The storage platform stays the single source of truth, and authors keep editing there. When an owner approves a version, ContentWaggle renders a read-only snapshot of it (PDF pages as images, or a transcoded video) and keeps it with the version record. Reps and prospects only ever see snapshots.

- **Version pinning:** ContentWaggle always knows exactly which version a prospect saw. Edits in Drive change nothing until the owner approves them.
- **Page-level tracking:** because ContentWaggle serves each page, it can time how long a viewer spends on each one.
- **Simpler permissions:** both watched folders can stay locked to employees; nothing outside the company ever touches the source.
- **Resilience:** a moved or deleted source file doesn’t break a link already sent.

An Upload button in ContentWaggle writes the file into the right watched folder, so people who prefer uploading still keep Drive as the source of truth.

Rendering: Google Docs, Slides and Sheets export to PDF through the Drive API; Office and other files convert to PDF on a worker (LibreOffice); videos are transcoded for streaming.

**What every connector must do**

| Capability | Used for |
| --- | --- |
| Watch a folder for new, changed, moved and deleted files | Ingestion and status changes |
| Read file metadata (creator, created and modified dates, size, type) | Timestamp and owner |
| Read file content | AI summary and tag suggestions |
| Set and read permissions | Locking each folder’s files to the right audience |
| Stream or sign a short-lived download | Serving files in the prospect viewer and rep preview |
| Read the activity or audit log | Internal access tracking |

**Internal access tracking**

Internal views come from two sources, merged per asset:

1. **Views inside ContentWaggle** (rep previews, PMM views). Always available, because ContentWaggle serves them.
2. **Views directly in the storage platform**, pulled from each platform’s activity or audit API on a schedule.

The second source depends on the customer’s plan with each storage vendor; some vendors only expose audit logs on business or enterprise tiers. The connector reports what it can see, and the usage view labels assets where direct-storage views are unavailable instead of showing zero.

**Open item:** confirm the exact activity API and plan requirement for each platform during the connector spike before committing to it in the UI.

## Data model

Six core tables hold everything; files themselves stay in the customer’s storage.

| Table | Key fields |
| --- | --- |
| assets | id, title, storage platform, source file id, source URL, folder (internal-only or external-access), status, owner id, creator id, summary, created at, approved at, go-live at, review interval (days, null = master default), next review at, replaced by asset id, version |
| tags and asset\_tags | tag group, value, synced-from (Hivemind or admin); join table of asset id and tag id |
| users | id, name, email, Slack id, role (PMM, rep, admin), notification channel, HubSpot owner id |
| tracked\_links | id, short code, asset id, rep id, prospect email, HubSpot contact id, created at, expires at (optional), state (active, redirected, revoked) |
| events | id, type (ingested, approved, went live, reviewed, retired, reassigned, internal view, link created, prospect open, scan filtered), asset id, user or link id, timestamp, details (JSON) |
| settings | master review interval, reminder lead time, overdue repeat interval, digest or individual, rep alert throttle, connector and integration credentials |

Three more tables support snapshots and the features below: **asset\_versions** (asset id, version, source revision id, snapshot location, page count, approved by, approved at), **page\_views** (link or user id, version id, page number, seconds on page, timestamp) and **claims** (asset id, version id, claim text, claim type such as price, feature name or competitor fact, Hivemind fact id).

**Rules the model enforces**

- An asset in internal-only can never have an active tracked link.
- Reassigning an asset changes owner id only; history stays in events, so past approvals and reviews keep their original names.
- The events table is append-only. Usage numbers on the PMM home page are computed from it.

## Edge cases and rules

| Situation | What ContentWaggle does |
| --- | --- |
| A file is dropped outside the two watched folders | Ignores it. Only the two folders are managed. |
| Someone shares an external-access file directly from the storage platform | The next permissions sweep (hourly) restores the restriction and tells the owner. |
| A file is moved from external-access to internal-only | Permissions tighten, all its tracked links show the “updated” page, owner is told. |
| A file is moved from internal-only to external-access | Goes back to *Pending approval*; owner must confirm it is safe to share. |
| A file is deleted at the source | Asset becomes obsolete; links show the “updated” page; owner is told. |
| A file is edited in place | Existing links keep showing the approved snapshot. The owner is asked to approve the new version; on approval a new snapshot is rendered, the summary and tags are refreshed, and existing links move to it. |
| The creator has left the company | Asset is assigned to the admin’s fallback owner, who is told. |
| A prospect forwards a link to a colleague | Opens still count against the original prospect, flagged as “possible forward” when the device and location differ sharply. v1 doesn’t ask for an email at the viewer. |
| The rep who sent a link leaves | Open alerts go to the HubSpot contact owner instead. |
| HubSpot is unavailable | Opens queue and retry; nothing is lost. |
| An owner never approves a new file | It stays hidden from reps; reminders repeat on the overdue schedule. |

## Differentiating features

The first two ship in v1; stale claim detection is the feature only a PMM OS can offer, because ContentWaggle checks content against facts Hivemind already tracks. All seven are buildable with today’s APIs and models; the hard parts are accuracy and trust, not plumbing.

| Feature | What it does | How it works | Hard part | Phase |
| --- | --- | --- | --- | --- |
| Stale claim detection | Flags every live asset that still states an old price, feature name or competitor fact | At approval an LLM pulls claims from the snapshot text into the claims table. When Hivemind records a changed fact, matching claims are found by fact id and semantic search, and owners get a “stale claim” review with the page and the new fact | False positives; v1 flags for human review and never edits content. Image-only slides need OCR | 1 |
| Page-level engagement | Shows time spent on each page or slide, per prospect | The viewer reports which page is visible and for how long (visibility and focus events, heartbeat every 5 s) to page\_views | Background tabs and idle time; count only visible, active time | 1 |
| Buying-committee detection | Spots when a link reaches new people and suggests adding them to the HubSpot deal | Repeat opens from a new device, network or location are flagged as a likely forward. An optional “enter your email to keep reading” prompt on forwarded opens turns a guess into a named contact | Without the email prompt it is a probability, not an identity; shown to reps as “likely forwarded” | 2 |
| Ask the library in Slack | A rep asks in plain words and gets matching assets with tracked links | Slack bot over the asset summaries, tags and claims (search plus LLM ranking). If the rep names a prospect email, links come back already tracked | Ranking quality; it shows its top three with tags so the rep can judge | 2 |
| Content-to-revenue attribution | Shows which assets were opened on won vs. lost deals and influenced pipeline | Prospect opens are linked to HubSpot contacts, and contacts to deals; reporting joins opens to deal outcomes. Feeds the Full-Funnel Attribution tool and the Win/Loss Engine | Correlation, not causation; needs a few months of data before the numbers mean much | 3 |
| Content gap map | Shows where content is missing by product, sales stage and competitor, weighted by demand | A grid of the tag taxonomy against live assets, weighted by how often each competitor or objection comes up in Gong and Granola calls via Hivemind | Depends on Hivemind’s call coverage | 3 |
| Deal rooms | One tracked page per deal holding several assets | A deal-level page built from tracked links, with each visitor’s views rolled up per person | Mostly UI work; reuses the viewer and tracking | 4 |

## Hosting

The app runs on a managed platform; DreamHost Shared Unlimited keeps the website and DNS. Shared hosting can’t run ContentWaggle, because DreamHost doesn’t allow persistent background processes on shared plans, and ContentWaggle needs them for folder watching, webhooks and snapshot rendering.

| Component | Runs on | Why |
| --- | --- | --- |
| Web app (PMM home, sales library, settings, webhooks) | Render or Railway web service | Always-on Node.js with HTTPS and git-push deploys |
| Prospect viewer and tracked links | Same web service | Must answer every link click and webhook within seconds |
| Background worker (folder watching, reminders, snapshot rendering, HubSpot and Slack queue) | Render or Railway worker | Long-running jobs, LibreOffice and ffmpeg in a container |
| Database | Supabase or Neon Postgres | Managed backups; no server to maintain |
| Snapshots | Object storage (Supabase Storage, Cloudflare R2 or S3) | Cheap, served straight to the viewer |
| Marketing page and DNS | DreamHost Shared Unlimited | Stays where jamesallgood.com already lives |

**Domains**

DNS stays at DreamHost. CNAME records point an app subdomain (for example contentwaggle.jamesallgood.com) and a viewer subdomain (for example view.jamesallgood.com) at the hosting platform, so prospects and recruiters only ever see jamesallgood.com addresses.

**Portfolio demo**

- The Acme Corp sample content is preloaded as ready-made snapshots, so the demo runs on free or low-cost tiers.
- Live conversion of uploaded PowerPoint, Word and video files needs a paid worker with about 4 GB of memory; turn it on only when needed.
- Demo HubSpot and Slack workspaces receive the open alerts, so visitors can trigger a “prospect open” and watch the signal arrive.

## Phasing and open questions

Ship the full loop on one storage platform first, then widen to the others.

1. **Phase 1, the core loop on Google Drive**: two watched folders, ingestion with AI summary and tags, owner approval by Slack, statuses and review schedules, snapshots on approval, PMM home page, sales library, tracked links, viewer with scanner filtering, page-level engagement, Slack alerts, HubSpot contact creation and timeline events, and stale claim detection. Matches the shared project ribbon and UX of the other PMM OS tools.
2. **Phase 2, more storage and smarter sending**: Egnyte connector, internal access from storage audit logs, usage view per asset, replacement links for retired content, buying-committee detection, Ask the library in Slack.
3. **Phase 3, the rest of the stack and the revenue story**: SharePoint, Box and Dropbox connectors; content-to-revenue attribution; content gap map; usage data flowing back into Hivemind.
4. **Phase 4, in the rep’s workflow**: deal rooms, Gmail and Outlook sidebar, “suggested for this deal” from HubSpot deal stage.

**Open questions**

- [ ] Should prospects be able to download files, or view only? Default per asset, or one company-wide setting?
- [ ] Should tracked links expire by default (for example after 90 days), or only when content is retired?
- [ ] Does a rep’s own preview of an external asset count toward its usage, or only PMM and prospect views?
- [ ] What branding does the viewer page carry: the customer’s logo only, or a small “powered by ContentWaggle”?
- [ ] Which demo company and sample content should the portfolio demo use (the Acme Corp set from the other tools)?
