# Baton dev setup for Keshav

Nov 16, 2026 · from Aditi · updated Nov 26: in production with a public installation link, marketing page live

The backend works end to end on the demo site: the app page, the Rovo agent and Claude Desktop (MCP) all see the same handovers, the inventory covers issues, PRs, pages, teams and goals, and publish and reassign work. This gets you your own copy, on your own environment and demo site. Plan on about an hour.

| Piece | Status (Nov 23, updated Nov 26) |
| --- | --- |
| Teamwork Graph reads | Work. New activity is indexed within ~5 min. Real responses are saved in `app/test/fixtures/`. All graph reads go through the backend `graphQuery` resolver, as the user |
| Teams | Load (Nov 23). Through the browser bridge every team 403'd; through the backend they come back ([forum thread](https://community.developer.atlassian.com/t/teamwork-graph-atlassianuserinteams-returns-edges-but-every-node-fails-with-teamsv2-status-code-is-403/103977)) |
| Risk signals | All six can fire: Jira's updated date and sprint come from Jira's REST API, page link counts from a saved graph query |
| LLM | Forge LLMs (Claude on Atlassian) since Nov 27: no keys, no external calls. Groq was used until then |
| Rovo agent "Baton" | Works: start and list handovers in Ask Rovo |
| Claude Desktop (MCP) | Works, and sees the same handovers as Rovo |
| Publish to Confluence | Works, as the signed-in user, with @mentions and item links |
| Reassign Jira issues | Works, as the signed-in user |
| Bitbucket PRs in the graph | Work through the person's Jira issues (Nov 23). Bitbucket people have third-party IDs and no names, so Baton recognises the departing person by ID. A PR needs a Jira key to be found (section 8) |
| Custom UI | All five screens built in `app/ui/` and the whole flow run on the demo site with seed data (Nov 23): new handover, inventory, questions, Meera's answers, summary, publish, reassign (section 5) |
| LLM on seed data | Questions, one-liners and the summary worked on Groq (Nov 23); recheck on Forge LLMs (section 8) |
| Seed data | Seeded on Aditi's site (Nov 23): 59 issues, 12 pages, 6 PRs, both teams, 2 goals and the project. Priya owns the project (section 4) |
| Production and install link | Production is 5.0.0 (Nov 30; dev is 7.0.0). 4.0.0 added the goal and project scopes and 5.0.0 the Jira comment scope, so anyone installing from the link approves them on the install screen. Deployed to `production` (Nov 26; its unused `GROQ_API_KEY` was removed Nov 28) and shared: developer console → Baton → Distribution → "Sharing with anyone". Copy the installation link from that page. App details on the install screen: company Baton, support = GitHub issues, privacy policy below, stores personal data = Yes |
| Marketing page | Live at https://why-aditi.github.io/Baton/ (privacy policy at `/privacy/`). `.github/workflows/site.yml` republishes it on every push to `main` that touches `site/`. Its install buttons use the installation link (`installUrl` in `site/app/content.ts`) |

The repo has two apps. `app/` is the real Baton and is what you set up. `spike/` is the week-1 test page, now only useful for recording graph fixtures (section 7). Aditi's site is `one-atlas-ubvd.atlassian.net`; you'll get your own.

## 1. Before you start

**Aditi does these first:**

- [x] Push the repo to GitHub (`why-aditi/Baton`).
- [x] Add you as a collaborator on it.
- [x] Add you to the Developer Space that owns the app (developer.atlassian.com/console). Without this, `forge deploy` fails for you.
- [x] Send you the Groq API key through a password manager, not chat.
- [x] ~~Send you the Mistral API key~~ Not needed: Baton uses Forge LLMs (Nov 27).

**You need:**

- Node.js 22. Run `node -v` to check.
- An Atlassian account and an API token from id.atlassian.com/manage-profile/security/api-tokens.
- Chrome and Claude Desktop, for testing Rovo and MCP.

## 2. Install, deploy, install on your site

1. Install Node **22.23.4 or later** (22.x), then the Forge CLI, **pinned to 16.2.0**:
    ```
    npm install -g @forge/cli@16.2.0
    ```
    Older CLIs won't do: 14.2.0 rejects the manifest's `app.rovo` field.
2. Log in: `forge login` (your email + API token). **On Windows, run `forge` from PowerShell, not Git Bash.** The CLI calls Windows' `whoami` to protect its credentials file, and Git Bash's own `whoami` breaks that with "couldn't securely store your login credentials".
3. Get a Codegeist demo site: `forge site provision`. It takes several minutes; rerun the same command to check progress. Your site comes with Jira, Confluence, Rovo, Studio and sample data, and lasts 90 days, so it should still be alive for judging (Jan 5 – Feb 3).
4. Clone the repo, then:
    ```
    cd app
    npm install
    npm test
    ```
5. Create your own Forge environment, so your deploys don't overwrite Aditi's:
    ```
    forge environments create
    ```
    Name it `keshav` when asked. Check `forge environments --help` if the flags differ.
6. Nothing to set for the LLM: Baton uses Forge LLMs, so there are no API keys. (Before Nov 27 this step set `GROQ_API_KEY`; old environments can keep it, it's unused.)
7. Build the UI, then deploy, install in Jira and connect Confluence. `forge deploy` uploads `app/ui/build`, so build it first, every time the UI changes:
    ```
    cd ui && npm install && npm run build && cd ..
    ```
    The manifest declares Jira as the required product and Confluence as optional, so both install commands add to **one** installation (see section 6 for why that matters). Then:
    ```
    forge deploy -e keshav
    forge install -e keshav -p Jira -s <your-site>.atlassian.net --confirm-scopes
    forge install -e keshav -p Confluence -s <your-site>.atlassian.net --confirm-scopes
    forge install list
    ```
    `forge install list` should show one row: `Jira (required)` plus `Confluence`. If a deploy stops with "approval requested", rerun it with `--approve MAJOR_VERSION_RULE`; adding hosts or scopes counts as a major version.
8. Open Jira → Apps → **Baton**. It opens on the handover list. (The `/dev` resolver test page was removed on Nov 27; everything it was used for now has a screen, including **Delete handover**.)

Use `forge logs -e keshav -f` in a second terminal while testing.

## 3. Connect Rovo, MCP, Bitbucket

**Rovo agent.** Nothing to set up. On your demo site, click **Ask Rovo** (top right), open the agent picker, search "Baton" and ask "List open handovers". Baton shows up once; if you see it twice, the app is installed per product (section 6). People in its answers are profile chips linking to `<site>/jira/people/<accountId>`. The first time an account opens a Jira profile, Jira may show a one-time "What kind of work do you do?" screen first.

**MCP for Claude Desktop.**

1. admin.atlassian.com → your org → Apps → Sites → your site → **Connected apps**.
2. Search "Baton" and open **View app details**. It should say "Connected to Jira (Required), Confluence". If you see two separate Baton entries, the app was installed per product: see section 6.
3. Under **Tools → Expose tools to MCP-compatible apps**, click **Enable tools**, then **Enable**.
4. Claude Desktop → Settings → Connectors → **Add custom connector**. Name `Baton`, URL `https://mcp.atlassian.com/forge/83b0292d-c06a-4bec-9e04-426a67cb0280`. Sign in and pick **your** site.
5. You should see the five Baton tools. Ask "List open handovers". After any install change, **Disconnect** the connector and connect again.

**Bitbucket.** PRs are a big part of the demo, and whether they reach the graph is still pending. Demo orgs already include a Bitbucket Premium workspace (on Aditi's, `bitbucket.org/one-atlas-ubvd`). Two setup steps, both done on Aditi's site on Nov 22:

1. **Unblock it.** If every Bitbucket page shows "You're currently blocked from this page", the workspace has its own IP allowlist. It isn't in admin.atlassian.com's IP allowlists. On the block page, click **request disabling IP allowlisting**, follow the emailed link, then in Bitbucket → Workspace settings → **Access controls** make sure "Restrict access to certain IP addresses" is unticked.
2. **Link it to Jira.** Bitbucket → Workspace settings → Atlassian integrations → **Jira** → **Connect** next to your site, then **Grant access** on both prompts (Jira to Bitbucket, then Bitbucket to Jira). Jira → Settings → DVCS accounts should then list the workspace and its repos.

Then create a PR as a seeded user **with a Jira key in its title**. Baton finds PRs through the issues they mention, not through the person: the graph files Bitbucket people under third-party IDs, so `atlassianUserPullRequests` returns nothing for Bitbucket (section 8). The issue's Development panel shows the PR once Jira has it; on Aditi's site that took up to an hour after linking.

**The IP allowlist can come back.** It was off on Nov 22, blocking again the next morning, and off again by 09:35 that day (Nov 23). Check that Bitbucket opens right before running the seed. If it shows the block page, untick "Restrict access to certain IP addresses" under Workspace settings → Access controls and click **Update**. The red "you must add your current IP address" note under the box is only a warning about turning it back on.

## 4. Seed data (your workstream)

**The demo site's pre-loaded data doesn't show up in Teamwork Graph.** Alana Grant has 36 open issues in Jira, and the graph returns 0 for her. A new issue created via the API showed up within 5 minutes. So all Northwind Pay data must be created fresh, through the API or UI, by the real users.

The scripts live in `scripts/`; `scripts/README.md` has the full steps. They ran on Aditi's site on Nov 23:

- [x] **Write the seed scripts** (Nov 22, on `main`). `npm test` in `scripts/` passes against in-memory fakes of Jira, Confluence and Bitbucket.
- [x] **Jira projects and Confluence space** (Nov 23, on Aditi's demo site): `PAY` (Payments) and `NWPLAT` (Platform), both company-managed with a Task issue type that has Due date on its create screen, and the `NWP` space. The site already has a `PLAT` ("Platform Development"), so the seed maps the story's PLAT to `NWPLAT`: set `SEED_PLAT_KEY=NWPLAT` in `scripts/.env.seed`.
- [x] **`scripts/.env.seed` on Aditi's machine** (Nov 23, git-ignored): every setting except the 7 emails and tokens, including site `one-atlas-ubvd.atlassian.net`, space `NWP`, workspace `one-atlas-ubvd`, Bitbucket project `DEMO` (the workspace's only project; Premium workspaces need one for new repos) and `SEED_PLAT_KEY=NWPLAT`. On your own site, start from `.env.seed.example` and use your site's values.
- [x] **Invite the 7 users** (Nov 23): Meera, Arjun, Lin, Priya, Sam, Dana and Omar, as `+name` aliases of one Gmail address, with Jira, Confluence and Bitbucket access through group membership. Each has an API token for the site and a second one for Bitbucket, both in `scripts/.env.seed`.
- [x] **Bitbucket repo access** (Nov 23). The users could see the workspace but no repos, so the seed got a 403. Fixed by creating `payments-service` in project `DEMO` and giving the group `bitbucket-users-one-atlas-ubvd` Write on it. The users' Bitbucket tokens lack `read:workspace` and `read:project`; the seed doesn't need them.
- [x] **Ran `npm run seed`** (Nov 23, ~11:05): 59 Jira issues (`PAY-1` to `PAY-34`, `NWPLAT-1` to `NWPLAT-25`), 12 Confluence pages in `NWP`, and 6 PRs in `one-atlas-ubvd/payments-service` (`#1` to `#6`). The graph shows Meera's 14 open issues. The Bitbucket IP allowlist had switched itself back on and had to be turned off again first (section 3).
- [x] **Teams** (Nov 23): Payments (Meera, Arjun, Lin, Priya, Omar) and Platform (Meera, Priya, Sam, Dana), created as Priya through the public Teams API (`/gateway/api/public/teams/v1/org/<orgId>/teams/` on the site, Basic auth with her token). Aditi isn't in either.
- [x] **Goals and project in Atlassian Home** (Nov 23, in the browser): goals "Reduce failed payment retries by 30%" (`GGTRTEJK-34`, owner Meera) and "Close the books in 2 days" (`GGTRTEJK-35`, owner Priya), and the project "Retry service v2" (`GGTRTEJK-36`).
- [x] **Priya is the project's owner** (checked Dec 9): "Retry service v2" (GGTRTEJK-36) shows Priya Nair as owner. She also has **Projects: User** access now (admin.atlassian.com → Users → Priya → Grant access; the project people picker can't find people without it). The other seed users don't have Projects access, which is fine for the demo.
- [x] **PR people without names** (Nov 23). Six hours after seeding, PR authors and reviewers still came back with IDs and `name: null`. Baton now recognises the departing person by the ID on most PRs linked to their own issues, and counts the other, unnamed people as "someone else has context" without suggesting them as owners. On the site, Meera's 3 PRs show (2 hers, 1 she alone reviews).
- [x] **Demo video recorded** (Dec 9): 90 s, 1080p, built with the `/brag` skill (slim mode) from real screens of the demo site captured with Claude in Chrome, with a generated soundtrack on the cut grid. On YouTube (public): https://youtu.be/Mz75xo6W-gU, and on the site at `site/public/baton-demo.mp4` (README embeds its poster). It was recorded before Dec 23, so it has no "Stale" chip. Working files are in the git-ignored `brag-output/` (`work/build.py` renders the frames, `work/music.py` the soundtrack); rerun both to re-render after changes.
- [x] **Submitted to Codegeist 2026** (Dec 9): https://devpost.com/software/baton-rs4z0d. Team: Aditi and Keshav. Category: Apps for Software Teams. Bonus prize: **Best Agents** (Devpost allows only one). Judges get the production install link, testing steps, the App ID and a product-by-product technology explanation. You can edit it until **Dec 23, 1:30 am IST**.
- [x] **Tested the production install** (Dec 13) on `one-atlas-ubvd`, because each account gets only one Codegeist site. Installing with the CLI (`forge install -e production`), connecting Confluence in admin.atlassian.com, building a handover, publishing, the issue panel and the Rovo agent all worked; production was then uninstalled. **Not tested:** the final Install click through the link, which refuses a site that already has any environment of Baton. Keshav could do that on his own Codegeist site. The test found three bugs, fixed in dev 7.3.0 and production 5.2.0: suggested (unconfirmed) owners were @mentioned on the published page, a duplicate page title showed "Something went wrong", and the publish tab didn't say to connect Confluence.
- [x] **Published handovers no longer raise page risk scores** (Dec 13). Pages Baton publishes link to every item, so they counted as references: after a test publish, two Confluence pages went from 40 to 60. `countInboundLinks` now skips pages titled like Baton's handovers and pages the graph returns with `data: null`. The graph keeps links from trashed pages that way, and pages the user can't read look the same, so neither counts.
- [x] **`app.rovo` in the manifest** (Dec 14): tag `baton`, a description and keywords. Forge requires it with `rovo:skill` and `rovo:mcp` from Jan 5, 2027. `test/skills.test.ts` checks the limits (tag 8 characters, description 100, keywords 50 in total). It needs Forge CLI 16.1.0; 14.2.0 rejects the field. Live on dev 7.9.0 and production 5.4.0; both Rovo skills still answer on dev.
- [x] **Outside install test** (Dec 16, Sam from the forum's install swap): installed from the link with Confluence ticked, found 4 of 4 new work items. Fixed from the notes (dev 7.13.0, production 5.6.0): the header counts confirmed owners ("1 of 22 owners confirmed") and suggested owners are labelled; empty sources share one notice, errors stay separate; the summary is told which owners are confirmed; personal Confluence spaces show by name; someone who only created a Jira issue no longer counts as having context (on the seed only NWPLAT-2 moves, 20 to 40; PAY-1 stays 75); Review and publish says when owners changed since the summary was generated. Baton doesn't read descriptions, so dates written in them don't count: use Jira's Due date.
- [x] **Summary sections follow confirmed owners** (Dec 20). The model sometimes listed unconfirmed items under a confirmed owner, whose heading @mentions them on the page. `groupSectionsByOwner` now moves those items to the section of whoever confirmed them, or to "Still needs an owner". Production 5.7.0, dev 7.14.0, deployed with Forge CLI 16.2.0.
- [ ] Keshav can add a "Describe your contribution" note on the Devpost page.
- [x] **Update the agent's suggested question** (Nov 23, PR #20) "Who owns PAY-142 now?" in `app/manifest.yml` to the hero issue's real key (`PAY-1` on fresh projects).
- [x] **Re-recorded the graph fixtures** on the seed (Nov 23), with seeded Meera swapped for the fake ID the tests use. `ownedPages` and `pageInboundRefs` are still from Nov 22: they only run as the app.
- Teams: solved (Nov 23). From the app page, `@forge/bridge`'s `requestTeamworkGraph` gets a 403 on every team (the recorded `userTeams.app-403.json`). From the backend, `api.asUser().requestTeamworkGraph` returns them, which a forum reply suggested and the demo site confirmed. So the UI sends graph reads through the `graphQuery` resolver (section 7), and teams show up.
- Between demo runs: `npm run reset`, then delete the test handovers in Baton with **Delete handover** on each (`scripts/README.md` section 3).

## 5. Check it works

**Already done on Aditi's site** (Nov 23, through the real UI on the seed, Priya running the handover for Meera):

- [x] Build (`npm run build` in `app/ui/`), `forge deploy`, and Baton opens from Jira → Apps
- [x] New handover for Meera, then build the inventory: 22 items, including her 3 PRs, the runbook and her goal
- [x] Draft questions with Baton: 8, each linked to its items
- [x] Meera, signed in as herself, sees "your handover", answers 2 questions (saved as she types), and "I'm done answering" warns about the 6 blank ones, then shows "Thanks, you're done"
- [x] Priya sees "Ready to publish" and 2 of 8 answered; the regenerated summary names items in its risks and folds in Meera's answer
- [x] Publish to `NWP`: page "Handover: Meera Iyer (last day 2026-12-30)", created as Priya, 9 @mentions, item links
- [x] Reassign: PAY-9 went from Meera to Lin in Jira (then put back on Meera so the seed stays as it was)
- [x] Ask Rovo → Baton (listed once) → "List open handovers" shows the same handover. Meera showed as a bare profile URL instead of her name; fixed Nov 24 (section 8) and rechecked Nov 26 as Priya: she now shows as a "Meera Iyer" profile chip with her avatar
- [x] Claude Desktop → "List open handovers" (Nov 24, as Aditi) shows Meera's handover as published, plus Aditi's own test handovers (Jennifer Evans, Kevin Campbell, Alana Grant). It lists more than Rovo did because site admins see every handover; Priya isn't an admin. Cleared Nov 26, as Aditi: on the `/dev` page, `listHandovers` with `{}` for the `id`s, then `deleteHandover` with `{"id":"<id>"}` for each of the three. `listHandovers` now shows only Meera's handover. Only the person who started a handover, or a Jira admin, can delete it (as Priya, `/dev` lists only Meera's). Kevin's and Alana's old published pages in `EO` were moved to the Confluence trash on Nov 28

**On Keshav's own site** (done, reported Nov 26), all from Jira → Apps → **Baton** → `/dev` (the resolver test page, since removed) unless it says otherwise:

- [x] The Baton page loads
- [x] `listHandovers` with payload `{}` returns `{ "ok": true, "data": [] }`
- [x] `createHandover` with `{"subjectAccountId":"<someone's account ID>","subjectName":"<their name>","reason":"leaving","lastDay":"2026-12-20"}` returns the new handover
- [x] `updateSummary`, then `publishHandover` with `{"id":"<id>","spaceKey":"<a space key>"}`, returns the handover with a `confluencePageUrl`, and the page opens
- [x] Ask Rovo → Baton → "List open handovers" shows it
- [x] Claude Desktop → "List open handovers" shows the same handover
- [x] `forge logs -e keshav` shows `action caller via myself` for both

To find an account ID: open the person's Jira profile; the ID is the last part of the URL.

## 6. Gotchas we already hit

**Installs and platform**

- **The app must be one installation across Jira and Confluence** (the `compatibility` block in `app/manifest.yml`). Installed separately per product, each install has its own storage, and Forge runs Claude Desktop (MCP) calls through the Confluence one, so MCP saw no handovers. A Jira-only install doesn't work either: Confluence calls fail with `403 The app is not installed on this instance`. If you ever see two Baton entries under Connected apps, uninstall the Confluence one (`forge install list`, then `forge uninstall -i <id>`) and run the Confluence install again.
- **MCP calls carry no `accountId` in the payload**, unlike Rovo agent calls. The actions ask Jira's `/myself` instead, which works from both.
- **After a major version with new scopes, each person must allow access again** before Baton can act as them. In Jira the app page shows an "Allow access" prompt. Over MCP (Claude Desktop) and in Rovo there's no prompt: `/myself` returns "Authentication Required" and every tool fails with "Baton could not confirm who you are…" (seen Nov 30 after dev 7.0.0). Fix: open Baton in Jira once as that person and allow access; if MCP still fails, reconnect the connector. Before a demo, do this for every demo person after any scope change.
- **Never log a whole action payload.** It contains a signed `contextToken`.
- **Publish to Confluence as the user** (`asUser()`). As the app it can't see any spaces.
- **`@forge/resolver` import:** Forge CLI 14.2 wraps the default export one level too deep. Keep the unwrap at the top of `src/index.ts`.
- **No `noEmit` in `tsconfig.json`.** Forge's bundler then emits nothing and the deploy fails. `npm run typecheck` passes `--noEmit` itself.
- **Forge storage entities reject empty-string attributes.** The store drops them on write; keep that in mind if you add fields.
- **No `"type": "module"` in `package.json`.** It breaks the bundle.
- **Forge LLM models** are looked up at runtime with `list()` (Haiku-class for fast work, Sonnet-class for large), so don't hard-code model IDs.

**Teamwork Graph** (more in `app/test/fixtures/README.md`)

- **Graph queries need an operation name** of the form `company_operation`, e.g. `query baton_assignedWork(...)`, or they're rejected.
- **Don't select `edges.cursor`.** It comes back null and wipes out the whole edge. Paginate with `pageInfo.endCursor`; `first` is capped at 25.
- **Graph edges can be `null`** (rows the caller can't read). Skip them, don't crash.
- **`atlassianUserPullRequests` requires `since`** (e.g. `"P90D"`).
- **`roles` is unreliable on graph queries.** `atlassianUserGoalsAndProjects` breaks with any value, and `atlassianUserPullRequests` breaks too (Nov 22). Leave `roles` out and filter afterwards.
- **`JiraWorkItem` has no `title` field**; it's `summary`.
- **The saved pages query returns each page twice** (owns + created). Deduplicate by ARI.
- **Saved graph query keys are tied to the app ID**, so `src/graph/queryKeys.ts` works on your site too. Changing a query means registering a new one and getting a new key.

**Submission**

- **Multi-product apps can't have a free Marketplace listing.** It must be paid. That doesn't rule out the Marketplace bonus: the rules accept apps "published to the Marketplace or submitted for listing" (a listing link or the review ticket), but a paid listing needs partner and payment setup.
- **Judges install from a link.** With one installation across two products, the install guide must say to tick Confluence in the install dialog, or connect it afterwards (tested Dec 13, section 4).

## 7. The real app (`app/`)

`app/` holds the backend: scoring, the LLM calls, storage, the app page's resolvers, the five Rovo/MCP actions, and publish and reassign. The UI isn't built yet. `app/README.md` has the details, including the full resolver table.

**Run the tests** (no site or login needed): `npm test` and `npm run typecheck` in `app/`.

**The spike.** `app/manifest.yml` uses the spike's app ID, because saved graph query keys belong to the app ID, so deploying either one to an environment replaces the other. You only need the spike to re-record graph fixtures (its **Inspect types** and **Run raw query**); `app/test/fixtures/README.md` also describes a faster route from the browser. Redeploy `app/` afterwards.

**What's yours in `app/`:**

- **The Custom UI.** Started Nov 23 in `app/ui/` (React 18, Vite, `@atlaskit`), and the manifest's `resources` now points at `app/ui/build`. Built so far: the handover list, New handover (person search through Jira's user search as the user, reason, last day, an optional person to share with; creating it opens the handover and starts reading the graph), the handover page with Inventory and Questions tabs, and the departing person's answer screen. The Inventory tab is the split layout (risk-sorted list on the left; the selected item's score breakdown, owner choice and linked questions on the right), with the build-inventory progress panel, which reads the graph through `graphQuery`. The Questions tab drafts questions with Baton (or by hand), links each to items, saves them, and shows answers as they come in; when the LLM is down it says so and writing your own still works. The departing person sees only their questions, answers save a second after they stop typing (and when they leave the box), and "I'm done answering" moves the handover to Ready. The Review and publish tab has a checklist (confirmed owners, answers, summary, and a warning for high-risk items without an owner), the summary editor (generate with Baton, or write it yourself when the LLM is down), publishing to a Confluence space chosen from the user's spaces (unsaved summary edits are saved first, and a dialog confirms), and reassigning Jira issues with confirmed owners after a dialog that lists every change, with failed rows shown afterwards. Next: deploy to a site and run the flow end to end on seed data. `npm test` and `npm run build` in `app/ui/`. Designs picked on Nov 23: [UI directions](https://claude.ai/artifact/UazZ5o76sLqBHFL3smFZGy) (split detail) and [marketing pages](https://claude.ai/artifact/WYzrLVa7dcu8xntdvEUqHj) (developer dark).
- **Calling the backend.** Use `invoke(name, payload)` from `@forge/bridge`. Every resolver returns `{ ok: true, data }` or `{ ok: false, error: { code, message } }`. A `not_found` code also means "no access", so show the same empty state either way.
- **Routing.** Links from the Rovo agent go to `<site>/jira/apps/<appId>/<envId>/handover/<id>`. The UI should route on `/handover/<id>`.
- **Who sees what.** `getHandover` returns `{ role: 'editor', handover }` for the manager, recipients and Jira admins. For the departing person it returns a questions-only view (`role: 'subject'`). Render the knowledge-capture screen for `subject` and the inventory for `editor`.
- **Reading the graph.** The UI drives it, but every query runs on the backend as the user, because team lookups 403 through the browser bridge. Call `buildInventory({ request: backendGraphRequest(invoke), subjectAri, subjectName, ownedPagesQueryKey: PQ_USER_OWNED_PAGES, pageLinksQueryKey: PQ_PAGE_INBOUND_REFS, onProgress })` from `app/src/graph/inventory.ts`. `backendGraphRequest` is in `app/src/graph/proxy.ts`, `invoke` comes from `@forge/bridge`, and both keys are in `app/src/graph/queryKeys.ts`. Don't use `requestTeamworkGraph` from the bridge. The `graphQuery` resolver behind it runs only Baton's own queries, by name. It returns `{ items, teams, openAssigned, people, warnings }`: send everything except `warnings` to `saveInventory` with the handover `id`, and show `warnings` as banners. `subjectName` (the handover's `subjectName`) is what finds Bitbucket PRs: without it they're missed (section 8). `onProgress` reports each source (`assignedJira`, `reportedJira`, `pullRequests`, `pages`, `goalsAndProjects`, `teams`, then `details`) for the progress bar. It makes a few dozen graph calls, so expect several seconds.
- **The LLM can fail.** `generateQuestions` and `generateSummary` return `llm_unavailable` when both LLM providers fail or the hourly limit (20 calls per site) is hit. Show the error and keep the rest of the screen working. The inventory never depends on the LLM.
- **Publish.** `publishHandover({ id, spaceKey })` needs a summary, creates the Confluence page as the user, and moves the handover to Published. It returns the handover with `confluencePageUrl`. A missing space or a duplicate title come back as `bad_input` / `conflict` with a message you can show.
- **Reassign.** `reassignIssues({ id, itemAris })` assigns each Jira issue to its accepted owner, as the user, and returns `{ results: [{ ari, key, accountId, ok, error? }] }`. One failure doesn't stop the rest. Show the confirmation dialog listing every change **before** calling it, then show any failed rows.

**Gotchas for the UI:**

- **Run `npm run build` in `app/ui/` before every `forge deploy`.** The UI bundles `app/src/graph/` into itself, so a backend-only deploy ships the old inventory code. On Nov 23 a deploy without a rebuild found 0 PRs.
- **Don't build `Item`s by hand.** `buildInventory` sets every field scoring reads (status category, reviewers, due dates, container), and `saveInventory` adds Jira's updated date and sprint end. If you add a source of your own, follow `app/src/graph/normalize.ts`: a missing field doesn't error, the item just scores lower.
- **Item URLs must be `http` or `https`.** `saveInventory` rejects anything else, so a bad link can't reach the published page.
- **People are stored by account ID**, but collaborators and team members are user ARIs (`ari:cloud:identity::user/<accountId>`). Pass display names to `saveInventory` as `people: { accountId: name }`.
- **LLM results are cached.** Calling a generate resolver again returns the stored result unless the inputs changed. Pass `regenerate: true` for a "Regenerate" button.

## 8. Aditi's remaining work

So you know what's coming and what blocks you. Items marked **(affects you)** change what your UI or seed data can rely on.

**Done**

- [x] **Recorded what the graph returns** (Nov 22): `app/test/fixtures/`, findings in its README. Re-record once your seed lands.
- [x] **Deployed `app/` and tested Rovo and Claude Desktop** (Nov 22): both identify the caller and see the same handovers, now that the app is one installation.
- [x] **Publish and reassign backend** (Nov 22), tested live on the demo site. **(affects you)**
- [x] **`rovo:skill` exists** (Preview). `get-handover` and `find-owner` are wrapped as skills (below).
- [x] **Turn graph results into items.** `app/src/graph/normalize.ts`, one converter per query, tested against the fixtures. The queries are checked against the recorded schema in a test.
- [x] **One function that builds the inventory.** `buildInventory` in `app/src/graph/inventory.ts`; see "Reading the graph" in section 7. **(affects you)**
- [x] **Teams load** (Nov 23). Graph reads go through the backend `graphQuery` resolver: the browser bridge got a 403 on every team, the backend doesn't. Pass `request: backendGraphRequest(invoke)` to `buildInventory`. The dev-only `devGraphQuery` is gone. **(affects you)**
- [x] **Root README rewritten** (Nov 23) as the project's front page: pitch, flow, Mermaid architecture diagram, how Baton uses Teamwork Graph, install steps for judges, status. Covers the submission checklist's "README with an architecture image".
- [x] **Workload counts for owner ranking.** `buildInventory` counts open assigned work for up to 25 likely owners.
- [x] ~~Register `PQ_ITEM_COLLABORATORS`.~~ Not needed for now: `buildInventory` gets collaborators from page contributors and issue commenters instead. Revisit if that's too slow on real data.

**Bitbucket**

- [x] **Turn off the Bitbucket workspace's IP allowlist** (Nov 22), so Bitbucket is reachable.
- [x] **Link the Bitbucket workspace to the Jira site** (Nov 22).
- [x] **Test PRs:** repo `baton-pr-probe` with PR #1 (before linking) and PR #2, "SALES-31 Baton graph probe 2" (after linking).
- [x] **Bitbucket PRs in the graph** (Nov 23). The graph has them, but files authors and reviewers under third-party IDs (`ari:cloud:identity::third-party-user/…`), so "this person's PRs" (`atlassianUserPullRequests`) returns nothing. Asking each Jira issue for its linked PRs (`jiraWorkItemLinkedExternalPullRequests`) works. `buildInventory` does that for the person's issues, matches authors and reviewers to accounts by display name, and keeps only PRs the person wrote or reviews. **(affects you)**
  - **A PR is found only if a Jira key is in its title, branch or commits.** The seed puts one in every title.
  - **A PR Meera only reviews** is found only if it's linked to one of her own issues. The seed's "Meera reviews Arjun's PR" needs to carry one of her issue keys.
  - **Names never arrived on the seeded PRs** (Nov 23): authors and reviewers have IDs (`…/tp:<Bitbucket user ID>`) but `name: null`. Baton recognises the departing person by the ID on most PRs linked to their issues (`inferSubjectId` in `app/src/enrich/pullRequests.ts`) and counts the others as `unnamedOthers`. If a reviewer can't be matched, the PR gets no reviewers, so "No other reviewer" can't fire wrongly. Bitbucket's public user lookup doesn't resolve these IDs.
  - **Ruled out:** Bitbucket's API from the app (Forge refuses Bitbucket scopes alongside Jira and Confluence ones: "Workspace scopes can not be used with site scopes") and Jira's `/rest/dev-status` API ("Authentication Required" from Forge; it only takes a browser session).

**Code**

- [x] **Jira fallback.** `saveInventory` asks Jira's search API, as the user, for each issue's updated date and sprint end, so the "stale" and "sprint ends" signals now fire for Jira issues. If the lookup fails, it scores from the graph alone. Verified on the demo site (Nov 22): SALES-24, untouched since March 2025, got its date from Jira and the "Stale" reason.
- [x] **Page link counts** for the "widely referenced" signal (Nov 22). The graph's `content_entity_links_entity` relationship gives a page's incoming links: tested with three pages linking to one, two with native page links and one with a plain URL, and all three showed up within about 4 minutes. `buildInventory` runs the saved query `PQ_PAGE_INBOUND_REFS` per page and sets `inboundLinks`. (`entity_links_entity` returned nothing.)
- [x] **Pull request query without `roles`** (Nov 22). `roles` started failing even as `[CREATED, REVIEWED]`, so the query leaves it off and the converter keeps only PRs the person wrote or reviews.

**LLM**

- [x] ~~Write handovers back into Teamwork Graph~~ (spec stretch) **decided against, Nov 27.** Forge apps can only write to the graph as a `graph:connector`: a site admin has to create a data connection after install, object types are a fixed list with no "handover", and relationship types aren't documented in `@forge/teamwork-graph`. The published Confluence page is already a graph object with graph links to its items, so the README says that instead.
- [x] **Demo numbers on the site and README** (Nov 27): from the Nov 23 run in section 5 (22 items, 8 questions, 9 @mentions). The run wasn't timed, so there's no minutes figure; time one take while recording the video if you want it.
- [x] **What changed since publishing** (Nov 27): on a published handover, Review and publish → **What changed since publishing** → **Check what changed** reads the person's work again (`buildInventory`) and the `compareInventory` resolver compares it with the published items: new since publishing, no longer with them (and who took it), still with them (risk then → now). A published handover's items never change, so they are the published state; nothing new is stored. Checked live Nov 27: with PAY-9 reassigned away from Meera it listed PAY-9 under "No longer with Meera" and the other 21 as still with her. Baton doesn't fetch the new assignee, so a gone item now says "planned for <owner chosen in the handover>" (it used to say "→ Lin Chen" even though PAY-9 had gone to Aditi).
- [x] **Jira Automation action** (Nov 27): `automation:actionProvider` `baton-automation` offers `start-handover` to Jira Automation. `start-handover` now takes an optional `recipient` (name or account ID; the rule's account may be an automation account, so share it with a real manager), returns the existing handover instead of a second one while one is unpublished, and accepts Automation's `2027-01-10T00:00:00.0+0000` dates. Checked live Nov 27 (dev 5.1.0): **Start handover** is listed in the rule builder and "Connect" works, but the action's settings panel never loads (Automation's page throws an unhandled failed `Response`; Baton is never called, `forge lint` is clean). Unresolved: likely Automation's Preview support for Forge actions, or an input it won't accept; check the current docs or ask on the developer forum. **Nov 27, second try:** the action now has a settings form (`config.resource: main`; `AutomationConfig.tsx`, chosen in `main.tsx` when `moduleKey` is `start-handover`) with Person, Reason, Last day and Share with, saved through `view.submit`. Automation's contract for that form isn't documented anywhere we could reach, so on dev the form also shows **What Automation sent** and logs `Baton: Automation config context` to the browser console. After deploying: if the panel now loads and saves, finish the rule test below; if it doesn't, copy that console line (or the error) here so the form can match Automation's real contract. **Result (dev 5.4.0, retried at 20:41, more than 20 minutes after deploying):** still spins after Connect → Next. The `Baton: Automation config context` line never prints, so Automation never loads the form. It fails earlier, with the same unhandled failed `Response` from `automation-frontend`. That request runs inside Automation's own frame, so its URL and status aren't visible from the page. Next step: open DevTools on the rule builder, look in the Network tab for the failing request (likely a call that fetches the action's definition or connection), and post it with the forum draft. Open questions for the forum: whether a Custom UI resource (no `render: native`) works as an Automation `config`, and whether one `action` can be shared with `rovo:agent`. **Nov 28:** found the cause. The config iframe Automation creates has a `src` of `…/<appId>/<envId>/5.1.0/undefined/…`. Automation still serves app version **5.1.0** (the first version with the `actionProvider`, which had no `config`), even though dev is on 5.6.0 and the install is up to date. This held after deleting and re-adding the step, after a new connection, and about 20 hours on. Its iFrameResizer then logs "IFrame has not responded within 5 seconds" and the panel spins. No Baton form has actually been tried yet. The form is now UI Kit (#49: `config: { resource: automation-config, render: native }`, `src/frontend/automationConfig.tsx`, reusing `ui/src/automationConfig.ts`), matching the docs' examples. Asked on the forum: https://community.developer.atlassian.com/t/forge-action-in-jira-automation-config-panel-spins-forever-iframe-stuck-on-an-old-app-version-5-1-0-undefined/104302 . **Nov 28, fixed:** a major version did it. After the goal and project scopes made dev 6.0.0 (and the site upgraded), the step's form loaded (iframe `…/automation-config/…`). A manual-trigger rule on PAY-1 with Person `Sam Okafor`, Reason `leaving`, Last day `2027-01-10` and Share with `{{issue.reporter.accountId}}` created Sam's draft handover. `forge logs` showed `startHandover called` and **`action caller via myself`**, so Automation calls carry the user. The test handover and rule were deleted. Automation only picks up an action's definition on a **major** version, so later form changes need one too. Posted this answer on the forum thread (Nov 28). **Nov 30:** a reply on the thread (Rolf Eriksen) confirmed that saved values are in `extension.data.inputs` (Baton already reads them there). He also said Automation keeps **Next** disabled until the app calls `view.submit` once, and **Back** discards unsaved changes on purpose. The form now submits the saved values when it opens (#54). **Live since Nov 30:** the major version for the Jira comment scope (dev 7.0.0, prod 5.0.0) brought both form fixes to Automation. Checked on the demo site in a throwaway draft rule: Next is enabled as soon as the form opens, and fast typing keeps every character. Known issue in the 6.0.0 form: its fields were controlled, and fast typing lost characters ("{{issue.duedate}}" became "}"). Typing slowly works. They're uncontrolled since 6.1.0, which Automation will serve after the next major version. Typing `{{` may also open Automation's own smart-value lookup; the **{}** button next to each field inserts smart values. The disabled draft rule "Untitled flow – 2026-11-27 20:13:00" in PAY → Automation reproduces it. To try it: Jira → Project settings → Automation → Create rule → trigger **Issue created** (for example in an offboarding project) → action **Start handover** (under Baton), with Person `{{issue.assignee.accountId}}`, Reason `leaving`, Last day `{{issue.duedate}}`, Share with `{{issue.reporter.accountId}}`. Run it, then check the handover appears for the reporter. Watch `forge logs` for `action caller resolved via`: if it says `none`, Automation calls carry no user and the action needs another way to know who's asking.
- [x] **Issue panel badge** (Nov 27): `jira:issuePanel` `baton-issue-badge` shows, on any Jira issue in a handover you can edit, who's leaving, the risk and reasons, the new owner (accepted or suggested) and an Open handover button. Same UI bundle (`IssuePanel.tsx`, chosen in `main.tsx` from the module context) and the `issueHandovers` resolver. Checked live Nov 27 on PAY-1 (open it from the issue's apps button, "View app actions" → **Baton handover**): "In Meera Iyer's handover", High risk, the three reasons, "Suggested owner: Omar Haddad (not confirmed yet)" and Open handover. The icon is `app/ui/public/baton-icon.svg`.
- [x] **Move the LLM to Forge LLMs** (Nov 27), for Runs on Atlassian: `src/llm/forgeLlm.ts`, the `llm` module in the manifest, and no external fetch permissions. Groq and Mistral are gone, so the Mistral setup isn't needed.
- [x] **Check Forge LLMs live** (Nov 27): dev 5.1.0 and production 3.1.0 are both eligible for Runs on Atlassian (deploying the `llm` module needed `--approve MAJOR_VERSION_RULE` once, and the site install an `forge install --upgrade`). Regenerated Meera's summary on Forge LLMs: it names items by key and title, folds in her answers ("only 70% complete") and has no leaked item refs. Questions weren't regenerated, since that would replace Meera's answered set.
- [x] **Tried the three LLM calls on seed data** (Nov 23). Groq's JSON mode works and the questions are concrete. Fixed on the way: item refs (`I1`) leaked into the text, so bare refs now become the item's key or title; risks now name the item; and the one-liners were never requested, so the inventory build now asks for them after saving. **(affects you)**

**Scoring**

- [x] **Tuned the risk weights on seed data** (Nov 23). "Widely referenced page" went from +15 to +20: pages can't be mid-flight or due soon, so Meera's runbook (only she knows it, 4 pages link to it) was stuck at 55, Medium. It's now 60, High. Nothing else needed changing.

**Agent and MCP**

- [x] **Wrapped `get-handover` and `find-owner` as `rovo:skill`s** (Nov 26), for the Best Agents prize. `handover-briefing` (uses `get-handover`, and `list-handovers` when the name doesn't match) and `find-new-owner` (uses `find-owner`) live in `app/skills/*/SKILL.md`, and the agent lists both. `app/test/skills.test.ts` applies the same rules as Forge's validator (it now runs on Windows too: it had a `/d:/…` path and didn't handle CRLF line endings). Checked in Rovo Nov 26 as Priya: "What did Meera leave unfinished?" lists her top risks with reasons, owners and her answers; "Who owns PAY-1 now?" says Baton suggests Omar Haddad, not yet confirmed by the manager, previously Meera.
- [x] **Checked the agent's four suggested questions** in Rovo (Nov 26) and Claude Desktop (Nov 30, as Aditi): all four give correct, grounded answers. Desktop first failed with "Could not tell who is asking" after the scope changes; reconnecting the connector fixed it (see section 8). Follow-up: `get-handover` and `list-at-risk-items` now return each owner's `ownerStatus` (accepted, suggested or none), and the prompt and the briefing skill say "suggested" or "confirmed" (Rovo checked Nov 30: "Omar Haddad (suggested)", the runbook's owner "(confirmed)").
- [x] **Item links.** Bitbucket PR URLs contain `{uuid}`, which broke the Markdown links in Rovo (`[title] (url)` showed as raw text). The actions now percent-encode them and return a ready-made `itemLink` (`[title](url)`), which the prompt and both skills copy (Nov 26). Rovo turns links into smart cards; the Bitbucket card can't resolve on the demo site, so it shows the URL instead of the title. Jira issues and pages show their titles.
- [x] **Fix the agent's people links.** The actions return `personLink`, `currentOwnerLink` and `newOwnerLink`: a ready-made Markdown link, `[Meera Iyer](<site>/jira/people/<accountId>)`, and the agent prompt says to copy it exactly. (Nov 24: replaced the separate `*Url` fields, after Rovo showed Meera as a bare profile URL. Verified in Rovo Nov 26: the link renders as a name chip. For a second or two it shows the raw URL, then switches to the name.)
- [x] **Baton showing up twice in the Rovo picker.** That came from per-product installs; with one installation it shows once (Nov 22).

**Loose ends**

- [x] **Added the Jira comment graph scope** (Nov 30): `read:graph:issue-comment:jira`, for `jiraWorkItemComments` (who else commented on an issue). Graph scopes are per object type, and a missing one drops rows silently, so comments may have been missing before. `forge lint` validates scope names (it rejects made-up ones), so these names are real. A major version: dev 7.0.0, prod 5.0.0.
- [x] **Added the goal and project graph scopes** (Nov 28): `read:graph:goal:atlassian` and `read:graph:project:atlassian` (`forge lint` accepts them). A scope change is a major version: dev 6.0.0 needed `--approve MAJOR_VERSION_RULE` and `forge install --upgrade --confirm-scopes`. Checked live: a new handover for Priya counted "Goals and projects: 1" (her goal).
- [x] **Checked the storage size limit** (Nov 28). A handover is one custom-entity value, capped at 240 KiB ([limits](https://developer.atlassian.com/platform/forge/limits-kvs-ce/)). Heavy items cost about 1.5 KB each: 100 of them plus ten 5,000-character answers is about 194 KiB, so the real ceiling is about 140 items (the schema allows 500). `save` now refuses anything over 230 KiB with a clear message instead of a failed write (`test/storageSize.test.ts`). If real handovers get that big, store items as their own entities.
- [x] **Removed the dev-only page** (Nov 27): the `/dev` route and `app/ui/src/screens/DevPage.tsx`. Deleting a handover, the one thing still done there, is now a **Delete handover** button on the handover page. (The `devGraphQuery` resolver is gone: `graphQuery` replaced it and only runs Baton's own queries.)
- [x] **Category: Apps for Software Teams** (decided Nov 22). The spec recommended Business Teams, but the demo story (Northwind Pay engineers, PRs, Jira) is a software team's. Frame the video and Devpost text for dev teams: unreviewed PRs, the knowledge only one engineer has. **(affects you)**
- [x] **Marketplace bonus: dropped (Dec 9).** The plan was a free listing of a Jira-only copy, "Baton for Jira" (app ID `8b85bc25-1c0d-4132-9080-3b1a959012b2`, kept on the `marketplace` branch, never listed). It was blocked from Nov 30: Marketplace sign-in failed on the `SetCST` redirect in every browser tried, with no Atlassian incident, so no partner account could be created and the Dec 5 cut-off passed. Nothing else depends on it: the demo app (`83b0292d…`) and its install link are unchanged. The unused copy can be deleted in the developer console later. The copy app and the `marketplace` branch were deleted on Dec 20.

**Dates:** go/no-go Nov 23. MVP demo-able on her dev site by Dec 7: start a handover, build the inventory, capture answers. Feature freeze Dec 14.

## Open questions

- Why does the browser bridge get a 403 on teams when the backend doesn't? Worked around with `graphQuery`; worth a reply on the forum thread.
