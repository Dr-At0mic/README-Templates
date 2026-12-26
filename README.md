# README Templates

**Design a GitHub profile README that stands out, then publish it to your profile in one click.**

[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/Dr-At0mic/README-Templates?label=download)](https://github.com/Dr-At0mic/README-Templates/releases/latest)
![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20Linux-30363d)

<p align="center">
  <img src="assets/public/singularity.png" alt="The README Templates studio: profile fields on the left, a live preview of the animated Singularity template on the right" width="100%">
</p>

A desktop app for Windows and Linux that also [runs in your browser](https://dr-at0mic.github.io/README-Templates/). Pick a template, and it draws original artwork from your real GitHub activity. Tweak the text, see exactly how GitHub will show it in dark and light mode, and publish straight to your profile.

**[▶ Try it in your browser](https://dr-at0mic.github.io/README-Templates/)** · **[⬇ Download the latest release](https://github.com/Dr-At0mic/README-Templates/releases/latest)**

<a href="https://apps.microsoft.com/detail/9PKHWBM0FP7P"><img src="https://get.microsoft.com/images/en-us%20dark.svg" alt="Get it from Microsoft Store" width="200"></a>

---

## More than a template gallery

Most README generators hand you a block of markdown, and the rest is your job: create the special `username/username` repo, upload the images, paste and commit. Then do it all again for every account. README Templates does the whole job.

- **It publishes for you.** Connect your account and press **Publish**. The app creates or updates your profile repo with the README and all its artwork in a single commit, and tells you exactly what will change first. No copy-paste, no git.
- **Multiple accounts, no juggling.** Got a personal account and a work account, or a few more? Add them all and switch with one click.
  - Each account keeps its own key and its own edits.
  - **Publish** always goes to the account you're on, so you never post to the wrong profile.
  - No more signing out of GitHub, digging up tokens again, or redoing your edits.
- **READMEs for your projects too.** Choose a project template, pick one of your public repos, and the app fills in the sections from its current README and files. Publish commits to that repo.
- **Artwork from your real data.** Contributions, active days, streaks, languages and stars become the art itself. No third-party stats widgets that rate-limit or disappear: every image is a plain SVG committed to your own repo.
- **It can stay fresh by itself.** Tick **Refresh it every day** when you publish, and a small GitHub workflow in your profile repo redraws the README from your latest public activity. It uses GitHub's own token, never yours.
- **What you see is what GitHub shows.** The live preview renders the README the way GitHub does, in both dark and light themes.
- **The app keeps itself up to date.** It checks for new versions at launch, so new templates and fixes arrive with one click: **Check for updates → Install and restart**.
- **Try it without signing in.** With no account connected, it runs on built-in sample data, and nothing about you goes anywhere.
- **Save your details once.** Keep your name, links and options as **data presets**, switch between them, and pick a default that loads when the app opens.
- **Real badges for your links.** Add any of 54 social and support platforms, including Instagram, YouTube, LinkedIn, GitHub Sponsors, Buy Me a Coffee, Ko-fi and Patreon. Each becomes a clickable brand badge, and links you already list on GitHub fill in when you connect.
- **Thank your sponsors.** An optional sponsor wall groups your public sponsors into top, monthly and one-time, and shows your goal. It never shows private sponsors or amounts.
- **A themed GitHub Sponsors page too.** Every template has a second form for your Sponsors profile, with its own data and presets. GitHub can't publish that page for you, so upload the artwork, then copy and paste the text into your dashboard.

## Your token stays with you

You don't hand your GitHub access to anyone. There's **no server, no sign-up and no analytics**: the app runs entirely on your own computer, in its own window or in your browser. In the browser version, a key is kept only until you close the tab, unless you choose to save it on that device.

- **Direct to GitHub:** your token only ever goes from your machine to GitHub's own API (`api.github.com`), never to us or any third party. The desktop app is locked down to make sure of it: it can't contact any other address.
- **Your choice of storage:** for each account, save it on this device (encrypted with AES-256-GCM, using a device key the app can't export), keep it for this session only, or remove it. **Clear all saved keys** wipes everything at once.
- **Public data only:** the app reads only your public, non-fork repositories, so private repo names never end up in a public README.
- **Open source:** every line is in this repo, so you can check it yourself.

Read the full **[privacy policy](https://dr-at0mic.github.io/README-Templates/privacy/)**.

<details>
<summary>Technical details: how tokens are stored</summary>

- Tokens are encrypted with **AES-256-GCM**.
- The key is derived (HKDF-SHA-256) from a random per-device key, which IndexedDB holds as a **non-extractable** WebCrypto key, together with `VITE_VAULT_SECRET`.
- Each record is bound to its login, so records can't be swapped between accounts. Decrypted tokens only ever live in memory.
- Copying the app's storage files alone yields nothing usable.
- `VITE_VAULT_SECRET` is compiled into the app, so it isn't confidential. It works as a rotation lever: change it, and every saved token becomes unreadable.
- As with any app that runs web code, this can't protect against malicious script injected into the app itself. The desktop app's strict content security policy is there to prevent that.

</details>

## Templates

> **There are 19 templates for now, and more are coming soon.** Thanks to the built-in updater, new ones show up in the desktop app automatically. Have an idea for a style? [Open an issue](https://github.com/Dr-At0mic/README-Templates/issues) or [build one yourself](CONTRIBUTING.md#add-a-new-template).

<p align="center">
  <img src="assets/public/templates-gallery.png" alt="The Templates page: Pulsar, Phosphor, Islet, Familiar, Bento, Liftoff, Shōnen and Singularity cards with live previews, search, filters for profile, project, animated and static templates, and a Dark/Light toggle" width="100%">
</p>

### Phosphor · animated, terminal

Your avatar printed in characters on a glowing terminal, line by line, next to a system report of your real numbers: years on GitHub, languages, contributions, streak and stars. A second screen lists your projects and your year by month. Pick a green, amber, ice or rose screen, and swap the avatar for an astronaut if you'd rather not show it.

<p align="center">
  <img src="assets/public/phosphor.png" alt="The Phosphor template: a green terminal with a character-art astronaut beside a report of GitHub numbers, above a split screen of projects and contributions by month" width="100%">
</p>

### Islet · animated, isometric

Your year as a tiny island, one tile per day. Your busiest days are the snowy peaks and quiet days are the beach, with a flag on your best day. Featured projects become a lighthouse, a windmill, a cottage and an observatory, with roofs in their language's colour. It's daytime in the light theme, and the windows light up in the dark one.

<p align="center">
  <img src="assets/public/islet.png" alt="The Islet template: a small isometric island at night with snowy peaks, trees, a lighthouse, a windmill, a cottage and an observatory labelled with project names, above monthly towers and a language core sample" width="100%">
</p>

### Familiar · animated, pixel art

A creature raised by your work. Your main language picks the animal (ember fox, tide otter, moss fawn, dusk owl, stone tortoise or cloud moth), contributions grow it from egg to elder, and your current streak sets its mood. Break the streak and it falls asleep. Every rule is written on its care card, and you can name it.

<p align="center">
  <img src="assets/public/familiar.png" alt="The Familiar template: a pixel-art fox wearing a wreath and a scarf in front of a full moon in a forest clearing, above a care card showing five growth stages from egg to elder" width="100%">
</p>

### Bento · animated, clean dashboard

A tray of tiles, each with one fact and its own small picture: your year, best streak, weekly rhythm, languages, stars, contribution map and what you're working on now. Four colour schemes: sunrise, lagoon, orchard and graphite.

<p align="center">
  <img src="assets/public/bento.png" alt="The Bento template: rounded tiles with a name over warm hills, a contributions graph, a streak dial, weekday bars, language bubbles, a star and a year map, above four project tiles" width="100%">
</p>

### Liftoff · animated, for project repositories

A launch page for a tool, library or AI agent. A rocket trail arcs over still water beside the project's name and its real install command, the install steps become a flight plan, and the features become the payload. Everything you'd want to copy follows as normal text. The app reads your commands and features from your current README, and you can edit them.

<p align="center">
  <img src="assets/public/liftoff.png" alt="The Liftoff template for a sample project called sky-hop-tower: a long-exposure rocket trail over dark water beside the project name and a git clone command, a flight plan of install steps above the commands, and feature cards" width="100%">
</p>

### Professional · five animated templates for founders, executives and senior engineers

Restrained palettes, real typography and motion that settles, for a profile that has to work in front of a board, a client or a hiring committee. Each one has fields for your **title** and **organisation**, keeps your name, role and projects as plain text, and draws only numbers you can check on GitHub.

<p align="center">
  <img src="assets/public/professional.png" alt="The five professional templates: Annual Report, a navy report cover with a serif name, key figures and a monthly bar chart; Ticker, a market terminal with weekly candlesticks and a ticker tape; Intaglio, an engraved certificate with a guilloché medallion and a red seal; Departures, a split-flap board listing repositories as flights; and Swiss, a typographic poster with a red disc and an oversized figure" width="100%">
</p>

- **Annual Report:** your year as a shareholder report. A serif cover with your role in brass capitals, four key figures that roll into place like an odometer, and contributions per month as an audited bar chart with its average. Inside: a key-figures table and your languages as a portfolio donut. You can add up to three highlights, listed as text.
- **Ticker:** your year as a listed stock. The price is an activity index (contributions in the trailing 28 days), drawn as weekly candlesticks with a moving average, volume and a 12-month high, under a ticker symbol made from your login (or your own). Your repos and languages scroll past on the tape, the fundamentals sheet turns your stats into a terminal, and the closing bell signs off: *Past performance does not guarantee future commits.*
- **Intaglio:** an engraved certificate in the manner of a banknote. A guilloché medallion around your monogram, its outer ring swelling in your busiest months, your name in hatched engraved capitals, a citation built from your numbers, a serial number, and a vermilion seal that stamps down. Your year follows as a sheet of twelve bond coupons.
- **Departures:** a split-flap departures board. Every letter runs through the alphabet until it lands, your featured repos are the flights, and what you're working on now is boarding. The timetable shows your weekly rhythm, so visitors can see which day you ship most.
- **Swiss:** an International Typographic Style poster. A twelve-column grid, flush-left bold type, one red, and your contributions set as an oversized figure, with the year along the foot as 52 weekly bars.

### Block Party · animated, for project repositories

A README for one of your projects instead of your profile, set in an original world of studded bricks and blocky characters. Suggested in [issue 1](https://github.com/Dr-At0mic/README-Templates/issues/1) for game projects, and it works for any repo.
- **The opening shot:** the repo's name lands brick by brick while a world builds itself beside it, with a leaderboard of its real stars, forks and license. Pick the scene: **Concert** (a stage, a crowd and you on the mic) or **Game world** (a climb with checkpoints and a flag at the top).
- **Features and installation:** your features become an album tracklist or an open backpack, and your install steps become an obstacle course that your character runs. The same content follows as normal text.
- **Nine sections, all editable:** Project Overview, Features, Preview, Installation, Usage, Technologies Used, Project Structure, Contributing and License, plus anything else your README already has. The app fills them in from your current README, or from the repo's files if there isn't one. Empty sections are left out.
- **Your character:** choose the skin, hair, face and outfit, and the closing line.

<p align="center">
  <img src="assets/public/block-party.png" alt="The Block Party template for a sample project called sky-hop-tower: the name in studded bricks beside a blocky concert with a crowd and a leaderboard, a tracklist of features, install steps as numbered platforms, and the game-world scene with a tower climb and a backpack" width="100%">
</p>

### Burrow · animated, playful

Your year as the tunnels under a garden, with a mole digging through them.
- **Under the garden:** the tunnels are your contribution calendar, one column per week and one row per weekday, with a seed for every day (bigger on busier days) and crystals on your busiest days. The tunnel walls are generated from your username, so every burrow is different. A mole with a headlamp digs its way to a crystal, its lamp flares, and it finds the beetles hiding in the dark, which are your featured repos. Each one shows its stars, then curls up and rolls home to the nest. It's night in dark mode and morning in light mode.
- **The finds:** meet the beetles, one per project, then your numbers as the haul, biggest first, and your languages as crystals.
- **The end card:** the beetles parade home with the mole behind them, then the mole digs out your sign-off. *Thanks for digging!* You can set your role and the closing line.

<p align="center">
  <img src="assets/public/burrow.png" alt="The Burrow template: the name in rounded amber lettering in a night sky over a garden, with tunnels underground made from a year of contributions, seeds for days, glowing crystals, a mole with a headlamp and four beetles in their nest, above a list of beetles named after repositories and a table of numbers" width="100%">
</p>

### Breakdown · animated, cinematic VFX

- **The opening shot:** a city with one tower for every day of the last year, laid out like the contribution calendar and receding week by week toward a setting sun. It extrudes in date order while the timeline plays frames 1001 to 1365, one frame per day. Then the frame wipes through the render passes (wireframe, clay, normals, depth) to a backlit beauty pass at dusk, with lit windows, street lamps, blinking beacons on your busiest days and an anamorphic flare across the horizon. Your name is lettering in the scene, so every pass renders it too.
- **Comp script:** your work as a node graph. The year is the background plate, and your featured repos are Read nodes merged over it, each with a material-preview thumbnail in its language colour (one of them is a teapot). Then come a grade, a write and a viewer. Below it: a render log of the year's numbers, and your languages as a colour chart.
- **The end card:** the on-set lighting reference kit, with a grey ball, a chrome ball reflecting the shot's sunset and a colour chart. *Thanks for watching.* You can add your discipline, a showreel link, your toolkit (Nuke, Houdini, Blender…) and the closing line.

<p align="center">
  <img src="assets/public/breakdown.png" alt="The Breakdown template: a dusk city of dark towers with lit windows receding toward a setting sun under an anamorphic flare, the name in serif capitals in the sky, inside a compositing viewer with render-pass tabs and a timeline of daily contributions, above a node graph with shader-ball thumbnails" width="100%">
</p>

### Fathom · animated, cinematic nature

Your profile as a dive, one metre down for every contribution.
- **The opening shot:** the camera leaves the sunlit surface and sinks onto a living reef. The reef is your year: one coral per week, as tall as that week was busy, with a glowing polyp for every active day. Your featured repos swim past as fish, sized by stars. Bioluminescent plankton swirls together to light up your name, and a depth gauge settles at your depth in the ocean's real zones, from sunlit down to hadal.
- **Dive log:** your year drawn as one descent through those zones, with a bubble for every active day and the date you reached each new zone. Plus a logbook page with a dive-centre stamp, your languages as species spotted (with made-up Latin names), and your repos on sonar.
- **The end card:** back at the surface, beside a diver-down buoy and a message in a bottle. *Thanks for diving in.* You can name your dive site and write the closing lines.

<p align="center">
  <img src="assets/public/fathom.png" alt="The Fathom template: a deep-blue underwater scene with light shafts, jellyfish and fish labelled with repository names, the name glowing in the centre, a depth gauge reading 1,740 metres in the midnight zone, and a reef of glowing corals along the bottom, above a dive log chart" width="100%">
</p>

### ADHD · animated, cinematic

A cinema camera's monitor feed, trying to focus on you.
- **The opening shot:** autofocus hunts through a storm of interruptions (notifications, open tabs, a sticky note, a to-do list whose only finished item is "start a new side project"), then locks onto your name. The RGB split converges, an anamorphic flare fires, and everything else recedes. The out-of-focus lights behind it are your year, one per month.
- **Signal:** a browser with far too many tabs open, your projects among the rabbit holes. Inside: your last 365 days as a seismograph with your hyperfocus episodes marked, a clock with only two times on it (now, and not now), odometer counters, and your languages as dopamine sources.
- **The end card:** a film slate snaps shut. *Thanks for your attention. I know it's a limited resource.* You can write the loudest thought on the sticky note, and the closing lines.

<p align="center">
  <img src="assets/public/adhd.png" alt="The ADHD template: a camera monitor frame with REC and exposure readouts, the name locked in orange autofocus brackets with a red-cyan fringe and a lens flare, dimmed notifications, tabs and a sticky note around it, above a browser window showing a year of contributions as a seismograph" width="100%">
</p>

### Dollhouse · animated, kawaii

A pastel-pink doll's house where your profile lives.
- **The room:** your name drops in as glossy bubble letters, a doll floats down on heart balloons, a cool cat gets heart-shaped shades, and a kitten bursts out of a gift box wearing the lid. The fairy lights are your year: one heart bulb per week, brighter for busier weeks.
- **Dear diary:** your last year as a heart made of tiny hearts (one per day), your stats as die-cut stickers, and your top languages as nail-polish bottles.
- **Yours alone:** the doll and the cats are drawn from your username. You can name the cat, and choose the letters on the bead bracelet that signs off the page.

<p align="center">
  <img src="assets/public/dollhouse.png" alt="The Dollhouse template: a pink doll's-house room with the name in glossy bubble letters, fairy lights, a doll holding heart balloons, a kitten in a gift box and a cat in heart-shaped sunglasses, above a diary page of stickers" width="100%">
</p>

### Singularity · animated, cinematic sci-fi

A mission briefing with a black hole at its centre.
- **Hero:** the accretion disk is built from your contributions, one particle per day; busier days glow brighter and orbit closer.
- **Mission telemetry:** your year as an orbit trajectory, with readouts for years on GitHub, contributions, active days, streak, stars and followers.
- **Light theme:** printed as a photographic negative, the way astronomical sky surveys were.

*(Screenshot at the top of this page.)*

### Shōnen · animated, playful

Your profile as an anime opening.
- **Title card:** speed lines, an impact burst, and your name slamming in.
- **RPG character sheet:** built from your real stats (STR = contributions, AGI = active days, END = streak, INT = languages, CHA = stars), plus a class taken from your top language and a gloriously meaningless power level.

<p align="center">
  <img src="assets/public/shonen.png" alt="The Shōnen template: a manga-style title card with the name in a yellow impact burst, and a character sheet with power level and stat bars" width="100%">
</p>

### Pulsar · static, minimal

Your year as a ridgeline: twelve stacked lines, one per month, traced from your daily contributions, in the manner of the famous PSR B1919+21 pulsar plot. Your busiest month is drawn in amber, and your languages appear as geological strata.

<p align="center">
  <img src="assets/public/pulsar.png" alt="The Pulsar template: name and headline beside a ridgeline chart of twelve months of contributions, with a language strata chart below" width="100%">
</p>

**Every template:**
- uses original artwork, generated for you;
- ships dark and light versions that follow the viewer's GitHub theme;
- has real alt text, and keeps your name, bio and projects as plain text for search engines and screen readers;
- animates with pure CSS inside the SVG (no GIFs, no scripts), and respects *reduce motion* by showing the finished frame.

## Download

On Windows, the easiest way is the **[Microsoft Store](https://apps.microsoft.com/detail/9PKHWBM0FP7P)**. Or grab the latest build from **[Releases](https://github.com/Dr-At0mic/README-Templates/releases/latest)**:

| System | File | Install |
|---|---|---|
| Windows 10 / 11 | `README.Templates_x.y.z_x64-setup.exe` | Run it. Installs for your user only, no admin needed. |
| Windows (managed) | `README.Templates_x.y.z_x64_en-US.msi` | For company / Intune deployment |
| Ubuntu, Debian, Mint | `README.Templates_x.y.z_amd64.deb` | `sudo apt install ./README.Templates_*_amd64.deb` |
| Fedora, RHEL, openSUSE | `README.Templates-x.y.z-1.x86_64.rpm` | `sudo dnf install ./README.Templates-*.x86_64.rpm` |
| Any Linux distro | `README.Templates_x.y.z_amd64.AppImage` | `chmod +x README.Templates_*.AppImage`, then run it |

- **Windows SmartScreen:** the builds aren't code-signed yet, so Windows may say *"Windows protected your PC"*. Click **More info → Run anyway**.
- **Linux requirements:** a 64-bit distro with glibc 2.35 or newer, such as Ubuntu 22.04+, Debian 12+, Fedora 36+ or Mint 21+. The `.deb` and `.rpm` add **README Templates** to your app menu and a `readme-templates` command. The AppImage may need FUSE: `sudo apt install libfuse2t64`, or `libfuse2` on Ubuntu 22.04.
- **Linux blank or white window** (common in VMs): start the app with `WEBKIT_DISABLE_DMABUF_RENDERER=1 readme-templates`.

### Updates

The **Check for updates** button sits in the top bar.
- It checks quietly at launch, and changes to **Update available** when there's a new version.
- One click shows what's new, downloads the update, verifies it against the project's signing key (so a tampered file is refused), installs it and restarts the app.
- Your saved accounts and edits are kept.
- On Linux, updating a `.deb` or `.rpm` install asks for your password. The AppImage updates itself in place.
- The Microsoft Store version has no such button, because the Store keeps it up to date.

## How it works

1. **Pick a template** on the Templates page. It starts on sample data, so you can explore freely.
2. **Connect GitHub** (top right) with a personal access token, and the artwork redraws from your real profile in one query. Add more accounts the same way.
3. **Edit** your headline, intro, links and template options; the preview updates as you type.
4. **Publish.** The app checks your `username/username` repo and says whether it will create the repo, add a README or replace the existing one, then commits `README.md` and the artwork in one go. Prefer to do it by hand? **Copy** the markdown or download the files instead.

**Daily refresh:** when you publish a profile README, **Refresh it every day** adds two files to your profile repo: a workflow and its settings. Once a day the workflow runs this repo's [action](action.yml), redraws your README and commits only what changed. The settings file is public, so it holds only what your README already shows. If you edit `README.md` by hand, your text is left alone and only the artwork refreshes. To stop it, untick the option and publish again, or delete the workflow. The refresh counts public activity only, and GitHub may pause scheduled workflows in repos that go 60 days without activity.

**Project READMEs:** pick a project template, then choose the repo in the sidebar. Publishing replaces that repo's README and adds the artwork; the old version stays in git history, and the app warns you if the README changed on GitHub since it was loaded.

**Token:** a classic token with `public_repo` + `read:user`, or a fine-grained token with *Contents* and *Administration* write access to your profile repo. For project READMEs, a fine-grained token also needs *Contents* write access to those repos. Daily refresh needs one more permission: the `workflow` scope, or *Workflows* write access on a fine-grained token. The Connect dialog links straight to GitHub's token page.

## Run it from source

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/Dr-At0mic/README-Templates.git   # or your fork
cd README-Templates
npm install
cp .env.example .env    # then set VITE_VAULT_SECRET (the file explains how to generate one)
npm run dev             # http://localhost:5173
```

`npm run build:web` writes a static site to `dist/`. You can host it anywhere: GitHub Pages, Netlify, or any static server. This repo's [pages.yml](.github/workflows/pages.yml) publishes it to GitHub Pages on every push to `main`, once **Settings → Pages → Source** is set to **GitHub Actions**.

### Build the desktop app

The desktop app uses [Tauri v2](https://tauri.app), which runs on the system's own web engine (WebView2 on Windows, WebKitGTK on Linux), so installers are only a few MB. Install the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS first: Rust, plus the Visual Studio C++ build tools on Windows or the WebKitGTK dev packages on Linux.

```bash
npm run desktop:dev           # desktop window over the dev server (stop `npm run dev` first: both use port 5173)
npm run desktop:build         # installers for the OS you're on, in src-tauri/target/release/bundle/
npm run desktop:build:linux   # on Windows: build the Linux packages inside WSL Ubuntu
```

<details>
<summary>Linux packages from Windows (WSL)</summary>

`npm run desktop:build:linux` runs [scripts/build-linux.sh](scripts/build-linux.sh) inside WSL Ubuntu:
1. It mirrors the source to `~/.cache/readme-templates-linux`.
2. It builds there.
3. It copies the `.deb`, `.rpm` and `.AppImage` to `src-tauri/target/linux/`.

One-time setup inside WSL:

```bash
# as root (from Windows: wsl -d Ubuntu -u root)
apt-get install -y libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev \
  libayatana-appindicator3-dev librsvg2-dev xdg-utils rsync
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs
# as your user
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
```

A local Linux build only runs on distros with the same glibc as the machine that built it, or newer. Official releases are built on Ubuntu 22.04.

</details>

<details>
<summary>How the desktop app differs from the web version</summary>

- **Links** open in your default browser, so the studio window never navigates away.
- **Downloads** use the native Save dialog.
- **Accounts** are stored separately from your browser's: in `%LOCALAPPDATA%\com.readmetemplates.studio` on Windows and `~/.local/share/com.readmetemplates.studio` on Linux.
- **Locked down:**
  - The Content Security Policy allows only the app itself and `api.github.com`.
  - The app can't read files at all. It can only write to a file you just picked in the Save dialog.

</details>

## Releasing

Releases are built by GitHub Actions ([.github/workflows/release.yml](.github/workflows/release.yml)). The workflow builds the Windows and Linux packages, signs the update files, and publishes a GitHub release with the `latest.json` the update button reads.

```bash
# 1. bump "version" in package.json (the desktop app reads it from there) and in src-tauri/Cargo.toml,
#    and update .github/release-notes.txt
# 2. if a template changed, run: npm run build:action   (the daily refresh runs this bundle)
# 3. commit, then tag and push:
git tag v2.1.0
git push origin v2.1.0
```

The workflow needs these repository secrets (**Settings → Secrets and variables → Actions**):

| Secret | Value |
|---|---|
| `TAURI_SIGNING_PRIVATE_KEY` | Contents of the updater private key |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Its password |
| `VITE_VAULT_SECRET` | Any random string. Keep it the same across releases, or saved accounts stop decrypting after an update. |

**Publishing your own builds from a fork?** Generate your own key pair with `npx tauri signer generate -w ~/.tauri/readme-templates.key`. Then, in [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json), replace `plugins.updater.pubkey` with your public key, and point `endpoints` at your repo's releases. Otherwise your builds will look for updates from this repo. Never commit the private key; `*.key` is gitignored.

## Microsoft Store build

```powershell
npm run desktop:build:store
```

This writes an `.msix` to `src-tauri/target/msix/` for uploading in Partner Center. It needs Windows, the Windows SDK and `VITE_VAULT_SECRET`. The version comes from `package.json`: `1.5.0` becomes `1.5.0.0`. The file is unsigned on purpose, because the Store signs it, and the release workflow attaches a copy to each release.

## About the developer

README Templates is built by **Anandhu Suresh**, a full-stack software engineer.

- Website: [dr-at0mic.github.io](https://dr-at0mic.github.io/)
- GitHub: [@Dr-At0mic](https://github.com/Dr-At0mic)

## Support this project

The app is free and open source. If it helped your profile, you can back the work:

<p>
  <a href="https://github.com/sponsors/Dr-At0mic"><img src="assets/public/badge-github-sponsors.svg" alt="GitHub Sponsors" height="28"></a>
  <a href="https://buymeacoffee.com/anandhu.suresh"><img src="assets/public/badge-buy-me-a-coffee.svg" alt="Buy Me a Coffee" height="28"></a>
</p>

## Contributing

Contributions are welcome: bug reports, ideas, fixes, docs, and especially new templates. Read **[CONTRIBUTING.md](CONTRIBUTING.md)** for setup, the project layout, how to add a template, the template rules, and the pull request checklist.

Found a security problem? Please report it privately (see [Security issues](CONTRIBUTING.md#security-issues)) instead of opening a public issue.

## License

[MIT](LICENSE) © 2026 Anandhu Suresh. You're free to use, fork, modify and redistribute it. The artwork the app generates from your profile is yours.
