# Foraging Conditions Card

[![Validate](https://github.com/PilcQ/foraging-conditions-card/actions/workflows/validate.yml/badge.svg)](https://github.com/PilcQ/foraging-conditions-card/actions/workflows/validate.yml)
[![Tests](https://github.com/PilcQ/foraging-conditions-card/actions/workflows/tests.yml/badge.svg)](https://github.com/PilcQ/foraging-conditions-card/actions/workflows/tests.yml)
[![Marketplace](https://img.shields.io/badge/Home%20Assistant-Marketplace-41BDF5.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=PilcQ&repository=foraging-conditions-card&category=plugin)
[![Release](https://img.shields.io/github/v/release/PilcQ/foraging-conditions-card)](https://github.com/PilcQ/foraging-conditions-card/releases)
[![License](https://img.shields.io/github/license/PilcQ/foraging-conditions-card)](LICENSE)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2025.3%2B-41BDF5?logo=homeassistant&logoColor=white)](https://www.home-assistant.io/)
[![Installations (integration)](https://img.shields.io/badge/dynamic/json?color=41BDF5&logo=home-assistant&label=installations%20%28integration%29&query=%24.foraging_conditions.total&url=https%3A%2F%2Fanalytics.home-assistant.io%2Fcustom_integrations.json)](https://analytics.home-assistant.io/)
[![Last commit](https://img.shields.io/github/last-commit/PilcQ/foraging-conditions-card)](https://github.com/PilcQ/foraging-conditions-card/commits/main)
[![Issues](https://img.shields.io/github/issues/PilcQ/foraging-conditions-card)](https://github.com/PilcQ/foraging-conditions-card/issues)
[![Stars](https://img.shields.io/github/stars/PilcQ/foraging-conditions-card?style=flat)](https://github.com/PilcQ/foraging-conditions-card/stargazers)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-pilcq-FFDD00?logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/pilcq)

A dashboard card for the [Foraging Conditions](https://github.com/PilcQ/ha-foraging-conditions) integration. It shows every mushroom and berry index in one place, so you can see at a glance whether it's worth heading out to the forest.

<p align="center"><img src="https://raw.githubusercontent.com/PilcQ/foraging-conditions-card/main/images/card.png" alt="Foraging Conditions card" width="420"></p>

## What it shows

- **Today in one line:** for example "Good day: Lingonberry 100, Chanterelle 91", or a better day later in the week when today is not one.
- **One row per group, best first** (chanterelle, bolete, milk caps, bilberry and more), each with a true-to-life drawing of the species, a coloured 0–100 bar and the best day of the coming week.
- **Out-of-season groups** are last and dimmed, or hidden if you prefer. When nothing is in season, a forest scene and what comes next take the place of the list; **Show groups** opens it.
- **Mushroom flush chip:** "Mushroom flush in 5 d", highlighted when a flush is close. Shown while mushrooms are in season.
- **Quick stats:** rain over 14 days, ground-frost nights and soil temperature.
- **14-day history:** daily rain with a scale, and ❄ under nights of ground frost. Tap a day for its rain and ground temperature.
- **"I found some!" button:** log what you found in two taps. The index gradually adapts to your own forest, and the card tells what the find did to it.
- **Reasons for a score:** tap a row to see what it is made of, such as rain, warmth and frost, the weakest first. **History** opens the sensor's graph.
- **Old weather is told:** if the weather could not be fetched for 12 hours, the card says which day it is from.
- Tap a number at the top to open its history.
- Visual editor, and text in English, Finnish, Swedish and German.

The card finds the integration's sensors by itself, so you don't need to list entities.

## Installation

> **Already included:** Foraging Conditions 0.4.0 and newer bundle this card and register it for you. You only need to install it separately if you want a newer card version before the next integration release.

### Marketplace

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=PilcQ&repository=foraging-conditions-card&category=plugin)

1. Install the [Foraging Conditions integration](https://github.com/PilcQ/ha-foraging-conditions) first.
2. Click the button above, or open **Settings → Marketplace** and search for **Foraging Conditions Card**.
3. Install it and reload your browser.

### Manual

1. Copy `foraging-conditions-card.js` to `config/www/`.
2. Under **Settings → Dashboards → ⋮ → Resources**, add `/local/foraging-conditions-card.js` as a JavaScript module.

## Configuration

Add the card from the card picker (search for **Foraging Conditions**) and use the visual editor, or in YAML:

```yaml
type: custom:foraging-conditions-card
```

| Option | Default | Description |
| --- | --- | --- |
| `device_id` | first one found | The forest to show, when you have the integration set up for more than one place |
| `title` | device name | Card title |
| `groups` | all, best first | List of groups to show, in this order, for example `[chanterelle, bolete, bilberry]` |
| `show_history` | `true` | Show the 14-day rain and frost bars |
| `hide_out_of_season` | `false` | Hide groups that are out of season instead of dimming them |
| `show_find_button` | `true` | Show the button for logging finds |

Group names: `chanterelle`, `bolete`, `autumn_mushrooms`, `milk_cap`, `morel`, `bilberry`, `lingonberry`, `cloudberry`.

When nothing is in season, the card takes little space:

<p align="center"><img src="https://raw.githubusercontent.com/PilcQ/foraging-conditions-card/main/images/out-of-season.png" alt="The card when nothing is in season: a forest scene and what comes next" width="420"></p>

The scene follows your local weather:

<p align="center"><img src="https://raw.githubusercontent.com/PilcQ/foraging-conditions-card/main/images/off-season-scenes.png" alt="Off-season scenes: frost and snow, cool and wet, hot and dry" width="760"></p>

## Logging your finds

Tap **I found some!**, then the species. The find is saved for today; choose another day first if you are logging an earlier trip (up to 30 days back). **Undo** takes back the last one, and the latest finds are listed below with a **Remove** button. The card says how the index changed, for example `Index 45 → 48`, or that the find does not affect it. When your finds have changed an index, its row says how much, for example `own finds +13`.

<p align="center"><img src="https://raw.githubusercontent.com/PilcQ/foraging-conditions-card/main/images/finds.png" alt="Logging a find: choose the day, tap the species, undo if needed" width="420"></p>

The finds are saved by the integration in your own Home Assistant. The button appears when the installed integration supports it. How the index adapts is explained in the [integration's README](https://github.com/PilcQ/ha-foraging-conditions#your-own-finds).

## Support

If the card helps you plan your forest trips, you can support its development:

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-pilcq-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://www.buymeacoffee.com/pilcq)

- Questions and bugs: [GitHub issues](https://github.com/PilcQ/foraging-conditions-card/issues)
- The integration behind the card: [PilcQ/ha-foraging-conditions](https://github.com/PilcQ/ha-foraging-conditions)
