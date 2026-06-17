# PassVault Business PRO

A **secure password manager for business teams**. Employees' credentials are sealed with
**AES-256-GCM** before they ever touch disk, shared with teammates under explicit grants,
generated to cryptographic strength, and every reveal is written to an immutable audit
trail. Weak, reused and stale passwords are surfaced as security alerts.

The UI is **Keyhold** — a cool indigo-noir console with a warm amber "key" accent, a
master–detail vault, a key-bitting strength meter, and a deadbolt that collapses the
sidebar. Light and dark themes are both first-class.

> Runs entirely locally with zero configuration. On first launch the vault is seeded with a
> realistic demo company (employees, credentials, shares, alerts and access history) so every
> feature is explorable immediately.

---

## Features

### Vault
- **AES-256-GCM envelope encryption** for every secret — plaintext is never stored.
- **Master–detail vault**: searchable, category-filtered credential list beside a live
  detail pane.
- **Audited reveal**: decrypting a password is an explicit, logged action ("who viewed").
- Per-entry metadata — username, URL, owner, category, notes, last-rotated timestamp.

### Generation & strength
- **Cryptographically strong generator** (Web Crypto, class-guaranteed, rejection-sampled)
  with a length slider and character-class recipe.
- **Strength scoring** (entropy + pattern heuristics) shown as a key-bitting meter, with a
  live entropy readout.

### Team sharing
- Share any credential with teammates, with **reveal** or **metadata-only** access.
- A **Shares** overview of who can see what, and a **Team** roster with ownership counts.

### Security monitoring
- **Alerts** for weak, **reused** (keyed-HMAC fingerprint, no plaintext compared) and
  **stale** passwords — acknowledgeable inline.
- **Dashboard**: vault-health ring, strength distribution, credentials-by-category chart,
  recent-access feed and weak-password call-outs.
- **Audit log**: append-only, filterable record of every reveal, create, share and rotation.

### Experience
- Light + dark themes (persisted, initialised from `prefers-color-scheme`).
- **Deadbolt-collapse sidebar**, resizable table columns, password show/hide toggles,
  toast notifications, and a **confirm modal on every destructive action and on sign-out**.

---

## Tech stack

| Layer        | Choice                                                            |
|--------------|-------------------------------------------------------------------|
| Framework    | **Next.js 15** (App Router, Server Components + Server Actions)    |
| Language     | **TypeScript**                                                    |
| Storage      | **SQLite** via `better-sqlite3` (WAL), single file under `data/`  |
| Crypto       | Node `crypto` — **AES-256-GCM** vault + HMAC-SHA256 fingerprints  |
| Auth         | scrypt-checked passcode + HMAC-signed session cookie              |
| Charts       | **Chart.js**                                                      |
| Styling      | Hand-built CSS design system (no UI framework)                    |

No external services, no API keys — everything runs offline.

---

## Getting started

### Prerequisites
- Node.js 20+ (developed on Node 24).

### Run

```bash
npm install
npm run dev     # http://localhost:5080
# or a production build:
npm run build && npm start
```

Open <http://localhost:5080> and unlock with the admin passcode.

| Credential     | Default value     |
|----------------|-------------------|
| Admin passcode | `open-the-vault`  |

### Configuration

Copy `.env.example` to `.env.local` to override defaults:

```ini
PORT=5080
PASSVAULT_PASSCODE=open-the-vault
APP_SECRET=change-me-to-a-long-random-string   # signs the session cookie
WEAK_THRESHOLD=50                              # alert below this strength (0–100)
STALE_DAYS=180                                 # rotation staleness window
# VAULT_KEY=base64-32-byte-key                 # else generated to data/.vault-key
```

`.env*`, `data/` and any vault key are git-ignored and never committed.

---

## Security model

- **At rest** — every password is AES-256-GCM encrypted with a random per-record nonce; the
  32-byte master key comes from `VAULT_KEY` or is generated to `data/.vault-key` (mode 0600)
  on first boot.
- **Reuse detection without plaintext** — a keyed HMAC-SHA256 fingerprint flags duplicate
  passwords without ever storing or comparing clear text.
- **Reveal is a privileged, audited action** — decryption happens only through a server route
  that records the access (actor, entry, IP, time).
- **Sessions** — scrypt-hashed passcode check; HMAC-signed, HTTP-only, 12-hour cookie.
- Demo seed data uses ordinary example passwords only — no real-secret formats.

---

## Project structure

```
.
├── app/
│   ├── layout.tsx              # root: fonts, theme bootstrap, toast/modal host
│   ├── login/                  # passcode unlock (Server Action)
│   ├── (app)/                  # authed shell + pages
│   │   ├── layout.tsx          # requireAuth + AppShell
│   │   ├── page.tsx            # Dashboard (bento, health ring, charts)
│   │   ├── vault/              # master–detail vault
│   │   ├── generator/ shares/ team/ alerts/ audit/ settings/
│   ├── api/reveal/route.ts     # audited decryption endpoint
│   └── actions.ts              # Server Actions (CRUD, share, ack, login/logout)
├── components/                 # AppShell, EntryForm, RevealField, charts, UI host…
├── lib/
│   ├── db.ts                   # SQLite + schema + self-seeding on first open
│   ├── vault.ts                # AES-256-GCM + fingerprint
│   ├── passwords.ts            # isomorphic generator + strength scoring
│   ├── auth.ts  entries.ts  alerts.ts  audit.ts  dashboard.ts  seed.ts
└── app/globals.css             # the "Keyhold" design system
```

---

## License

Apache License 2.0 — see [LICENSE](LICENSE).
