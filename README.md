# ha-intrusion-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-intrusion-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-intrusion-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-intrusion-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-intrusion-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-intrusion-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-intrusion-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-intrusion-card)](https://github.com/juju35/ha-intrusion-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-intrusion-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/icon.svg" alt="Intrusion Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-intrusion-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.crowdsec.net"><img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/crowdsec.png" alt="CrowdSec" height="56"></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://github.com/fail2ban/fail2ban"><img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/fail2ban.png" alt="Fail2ban" height="56"></a>
</p>

**Who is knocking at the door**, in Home Assistant: the addresses banned by **CrowdSec** and **Fail2ban**, how many hour after hour, the last ones with what they were after **in plain words**, where they come from. When nobody tries, the card says so.

It works on top of the CrowdSec integrations and of the Fail2ban sensors, together or alone, and finds them by itself.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-intrusion-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Intrusion Card](#intrusion-card) | `custom:intrusion-card` | The bans hour after hour, the last ones, what they look for, where they come from |
| [Intrusion Mini Card](#intrusion-mini-card) | `custom:intrusion-mini-card` | Calm or under attack, and what the attack is after, with a zoom to the full card |

| Intrusion Card | Intrusion Mini Card |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card.png" alt="Intrusion card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card.png" alt="Intrusion mini card" width="380"></picture> |

## Features

- Visual editor for both cards; options left at their default are kept out of the YAML
- Light and dark themes, `prefers-reduced-motion` honoured (everything stays still)
- French, English, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- No external dependency: the header and the icons are drawn in SVG

### Intrusion Card

- **The figures**: new in the last hour, and in force for each source
- **Banned per hour** over the last 24 hours, one colour per source, read from the history of the sensors
- **The last banned**: the address, what it was after (SSH passwords, a sign-in to Home Assistant, a known web flaw, a mailbox…), its country, its source and the time left, when the integration gives them
- **What they look for** and **where they come from**, folded
- A click opens the entity in Home Assistant. The card only reads: it bans nobody and unbans nobody
- The header follows the bans: a castle whose shield turns red while robots try the gate, green with a robot going away when it is calm

### Intrusion Mini Card

- The same header, and one line during an attack: what most of those of the last hour were after. Nothing under it when it is calm
- A detail button that unfolds the full card; a click anywhere outside folds it back

## Supported integrations

| Integration | What the cards show |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/crowdsec.png" alt="" width="20"> [CrowdSec by brott8](https://github.com/brott8/ha-crowdsec), and its forks that keep the `decisions` attribute | Every address in force and its time left; the countries once its geolocation is turned on |
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/crowdsec.png" alt="" width="20"> [CrowdSec by swater2k](https://github.com/swater2k/ha-crowdsec) | The counts, the ten last addresses with their country, and the scenarios and countries of the alerts of the last 24 hours. It does not give the time left |
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/images/fail2ban.png" alt="" width="16"> [Fail2ban](https://www.home-assistant.io/integrations/fail2ban/) | Every address in force, jail by jail. It gives neither the country nor the time left |

## Prerequisites

- Home Assistant 2026.11 or later
- One of the integrations above
- The [History](https://www.home-assistant.io/integrations/history/) integration, with the sensors above recorded: without it, no bans per hour

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-intrusion-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-intrusion-card` — Category: **Dashboard** (Lovelace)
3. Open **Intrusion Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you (`/local/community/ha-intrusion-card/intrusion-card.js`); the single file provides both cards.

### Manual

1. Download `intrusion-card.js` and the `intrusion-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-intrusion-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/intrusion-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **Intrusion Card** or **Intrusion Mini Card**. The mini card's editor also has the full card's options, used by its unfolded view. Every option is in the editor.

### Minimal

```yaml
type: custom:intrusion-card
```

```yaml
type: custom:intrusion-mini-card
```

### Full options

```yaml
type: custom:intrusion-card
title: Intrusions
show_title: true
show_subtitle: true
attack_from: 5
show_chart: true
show_bans: true
show_targets: true
show_countries: true
illustration: true
illustration_theme: auto
language: en
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `title` | both | `Intrusions`, in your language | Card title |
| `show_title` | both | `true` | Show the title in the header; the status pill stays |
| `show_subtitle` | both | `true` | Show the line under the title (addresses blocked) |
| `attack_from` | both | `5` | Bans in an hour from which the card tells an attack (red shield) |
| `show_chart` | both | `true` | The bans per hour |
| `show_bans` | both | `true` | The last banned |
| `show_targets` | both | `true` | What they look for |
| `show_countries` | both | `true` | Where they come from |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | Detail button at the top right: unfolds the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |

## Screenshots

### Animations

A 6-second loop. With `prefers-reduced-motion`, everything stays still.

Calm:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/banner.gif" alt="header animation, calm" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/banner-dark.gif" alt="header animation, calm, dark theme" width="400"> |

An attack:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/banner-attack.gif" alt="header animation, an attack" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/banner-attack-dark.gif" alt="header animation, an attack, dark theme" width="400"> |

### Intrusion Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card.png" alt="intrusion card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-dark.png" alt="intrusion card, dark theme" width="400"> |

Calm:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-calm.png" alt="intrusion card, calm" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-calm-dark.png" alt="intrusion card, calm, dark theme" width="400"> |

What they look for, unfolded (`show_chart: false`, `show_bans: false`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-targets.png" alt="intrusion card, what they look for" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-targets-dark.png" alt="intrusion card, what they look for, dark theme" width="400"> |

Where they come from, unfolded:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-countries.png" alt="intrusion card, where they come from" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-countries-dark.png" alt="intrusion card, where they come from, dark theme" width="400"> |

Classic header (`illustration: false`):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-classic.png" alt="classic header" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/card-classic-dark.png" alt="classic header, dark theme" width="400"> |

### Intrusion Mini Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card.png" alt="mini card" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-dark.png" alt="mini card, dark theme" width="380"> |

Calm:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-calm.png" alt="mini card, calm" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-calm-dark.png" alt="mini card, calm, dark theme" width="380"> |

Unfolded with its detail button (top right; click it again or anywhere outside the card to go back):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-zoom.png" alt="mini card unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-intrusion-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card unfolded, dark theme" width="400"> |

## How it works

### When an address was banned

Fail2ban's history lists its addresses, so each new one has its hour. The first CrowdSec integration keeps the number of bans in its history, not the addresses: a ban is counted each time that number grows, and the last addresses are matched with those moments. When a ban ends in the very minute another begins, the number does not move and the new one is missed in the bans per hour; the list stays right.

### The time left

It is the one CrowdSec gave at the last reading. CrowdSec does not say how long a ban was at first: the bar compares each address with the one that has the longest left.

### An address banned twice

An address banned by CrowdSec and by Fail2ban, or by two scenarios, is told and counted once in the total; each source keeps its own count.

### What they look for

The name of the scenario or of the jail is told in plain words when the card knows it, as it is otherwise. The name of a jail is the last word of the sensor's name.

### Trademarks

CrowdSec is a trademark of its owner; this project is affiliated neither with CrowdSec nor with Fail2ban. The addresses of the screenshots are those reserved for documentation, the figures are invented.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/intrusion-card.js and stamps the version of package.json
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests, and the browser layout tests (Chromium through Playwright)
npm run screenshots  # renders the cards with mock data (scripts/screenshots/mock.mjs) into screenshots/, and the animation GIFs (needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from. The **Screenshots** workflow renders the captures again on every pull request that changes the sources and commits them to its branch.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-intrusion-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `intrusion-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-intrusion-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
