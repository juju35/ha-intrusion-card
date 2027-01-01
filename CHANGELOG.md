# Changelog

## 1.1.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.1 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.0.0 - 2026-12-24

### Features

- First version: `custom:intrusion-card` and `custom:intrusion-mini-card`, for two CrowdSec integrations and Fail2ban, found by themselves
- Addresses banned hour after hour over the last 24 hours, by source
- Last banned addresses with what they were after in plain words, their country and the time left
- What they look for and where they come from
- Illustrated castle header that follows the bans, by day and by night
