# Play Store

## Overview
The app hub for Web OS. Browse installable mini-apps and games, filter by category, search instantaneously, install or uninstall apps, and manage your user profile.

## UI
- Compact sticky header with integrated search bar, profile avatar trigger, and clean animated section tabs (**For you**, **Apps**, **Games**).
- Built on Web OS semantic theme surfaces (`surface`, `surface2`, `surface3`, `ink`, `hairline`, `accent`) supporting both dark and light modes.
- **For you** alternates an editorial Featured Spotlight card, horizontal icon shelves (**Top rated** and categories), and a ranked **New & noteworthy** list with zero duplicate apps across sections.
- **Apps** includes an interactive category filter bar (**All**, **Health**, **Productivity**, **Finance**, **Lifestyle**, **Tools**) paired with full-width installable rows.
- **App Detail** shows the app hero, install/open/uninstall controls, a 4-column specifications bar, horizontal feature highlight cards, full description, and ratings distribution.
- **Account & apps** bottom sheet manages display name, 12 verified avatar emojis or custom image URL, installed apps, and quick access to **Store settings**.

## Buttons
| Button | Function |
| --- | --- |
| Profile avatar | Opens the Account & apps sheet (profile, avatar, Store settings, installed apps) |
| Install | Starts an animated install with live percentage progress |
| Open | Launches the installed app |
| Uninstall / Remove | Removes the app while keeping the user inside the Store |
| Category filters | Filters the Apps catalog by category |

## Routing
- `main` → `StoreApp`
- `settings` → `StoreSettings`

## State
Installed-app records persist in `installedApps`; profile persists in `device:settings`. Pure catalog filtering, curation, and rating utilities live in `storeModel.ts`.
