# Wanderbook Atlas

**Play live:** **https://mlenarz1983.github.io/wanderbook-atlas/**  
*(Big Screen / TV shortcut: https://mlenarz1983.github.io/wanderbook-atlas/?tv=1)*

Wanderbook Atlas is a free, cooperative storybook geography detective game where players of any age team up to chase globe-trotting culprits across all **50 US states** and **247 world destinations** with **1,235 real local landmarks**.

---

## Highlights

- **4-Level Mission Difficulty Slider:**
  1. **Across the USA** — All 50 US states on a dedicated illustrated US map with state-level clues.
  2. **Iconic World Tour** — 73 recognizable capitals and global landmarks across every continent.
  3. **Full World Atlas** — All 247 global & US destinations with a tighter Travel Clock.
  4. **Time-Warp Chase** — Deduce **both** where the culprit flew **and** which historical era (*Ancient World*, *Age of Sail & Silk*, or *Industrial & Modern Era*) they warped into.
- **Mixed-Age Friendly:** Each player keeps their own personal quiz difficulty tier (*Explorer 6–8*, *Navigator 8–11*, *Cartographer*, or *Master Scholar*) inside the same shared mission, with 2-step answer confirmation to prevent accidental taps.
- **Illustrated City Orientation Maps:** Every destination includes 5 unique, confirmed real local landmarks, a spatial storybook map, optional Google Maps peek links, an always-free Field Guide, and 3D Time-Flip Postcards.
- **Optional Two-Screen Mode:** Play solo or pass-and-play on one screen, or link a controller device (phone, tablet, or laptop) to a TV or second screen via a 6-character pairing code or QR code.

---

## Supported Devices & How to Install

Wanderbook Atlas works in any modern browser across **macOS, Windows, iOS/iPadOS, and Android**, and can be installed as a full-screen Progressive Web App (PWA) with automatic updates:

- **Android (Chrome / Edge):** Open the live link, tap the **Install App** button (or **⋮ → Add to Home screen → Install**).
- **iPhone & iPad (Safari):** Open the live link in Safari, tap **Share → Add to Home Screen**.
- **Mac (Safari / Chrome / Edge):** In Safari choose **File → Add to Dock**; in Chrome or Edge click the **Install** icon in the address bar.
- **Windows (Chrome / Edge):** Click **Install App** inside the app or the install icon in the browser address bar.

---

## Privacy & Offline Behavior

- **100% Client-Side & Private:** No accounts, logins, ads, cookies, or tracking. Player profiles, active cases, and your Passport collection are stored exclusively in your browser's `localStorage` (`wanderbook-atlas-save-*`) and can be exported/restored as a JSON file at any time.
- **Offline-Friendly with Automatic Updates:** A lightweight Service Worker caches the app shell using a network-first strategy for HTML and manifest files so new updates apply automatically whenever you're online while remaining playable if your connection drops.

---

## Known Limitations & Network Requirements

Single-screen play works completely locally once loaded. If your network uses a strict corporate or school firewall/allowlist, here are the external hosts used:

| Host | Purpose | Required? |
| --- | --- | --- |
| `mlenarz1983.github.io` | Static HTTPS app hosting (GitHub Pages) | Yes |
| `fonts.googleapis.com` & `fonts.gstatic.com` | Storybook typography (*Fraunces*, *Nunito*, *Courier Prime*) | Optional (falls back cleanly to system serif/sans fonts) |
| `0.peerjs.com` (`https` & `wss`) | Free WebRTC signaling relay for optional Two-Screen / TV pairing | Optional (only needed for wireless two-screen pairing) |
| `www.google.com` | Optional external *"Open in Google Maps"* landmark links (opens in a new tab) | Optional |

**WebRTC / Corporate Wi-Fi note:** Wireless Two-Screen pairing uses free WebRTC signaling (`0.peerjs.com`) and peer-to-peer data channels. Strict corporate/school firewalls or symmetric NATs may block WebRTC—if pairing cannot connect, you can always play in **Single-Screen mode** or mirror your screen via **AirPlay, Cast, or HDMI**.

**GitHub Pages note:** Hosted as a static site on GitHub Pages under `/wanderbook-atlas/` using relative `./` paths and an isolated Service Worker cache prefix (`wanderbook-atlas-`) so it never interferes with other apps hosted on the same domain.

---

## Local Development

```bash
npm install
npm run dev
```

Lint and build for production:

```bash
npm run lint
npm run build
```

## License

[MIT](./LICENSE)
