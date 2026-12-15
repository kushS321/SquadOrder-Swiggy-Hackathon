# SquadOrder

> Prototype built for **Swiggy Food for Thought 2.0**

**SquadOrder** is a mobile-first group food ordering web app for college students. One friend shares a link; everyone picks dishes from **any** restaurant; the app applies an illustrative group discount, splits fees fairly using exact integer-paise arithmetic, collects each friend's share before locking, and places separate Swiggy orders per restaurant all to one campus drop point.

---

## Quick Start (Zero Setup Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. No environment variables or database setup required:
- Sign in on `/login` with any 10-digit Indian mobile number: `/api/auth/send-otp` generates a unique 6-digit OTP per request (delivered via simulated SMS notification in demo mode, or real SMS if Twilio env vars are set in `.env.local`), verifies strictly against that OTP, and lets you enter your name.
- Or tap **Continue with Google** to choose/add a Google account (name + Gmail) and sign in with that account's name.
- Use the floating **Demo controls** button (visible in development mode) or open two browser tabs on the same origin to test real-time cross-tab synchronization via `BroadcastChannel`.

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Build production bundle |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint checks |
| `npm test` | Run Vitest domain unit tests (`split`, `stateMachine`, `nearby`, `suggest`) |

---

## Optional Configuration

Copy `.env.example` to `.env.local` if you want to enable optional integrations:

### 1. Swiggy MCP Server (Server-Side Only)
All Swiggy calls run inside Next.js Route Handlers (`app/api/swiggy/*`):
- `SWIGGY_MODE=mock` (default) uses `MockSwiggyProvider` with 10 seeded campus restaurants.
- `SWIGGY_MODE=mcp` enables `McpSwiggyProvider` using `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) against `SWIGGY_MCP_URL` and `SWIGGY_MCP_TOKEN`.
- Missing or unreachable MCP capabilities automatically fall back to `MockSwiggyProvider`, and `SWIGGY_ALLOW_REAL_ORDERS=false` keeps order placement safely simulated. See [docs/MCP_NOTES.md](docs/MCP_NOTES.md).

### 2. Supabase Persistence & Realtime (Optional)
- Create a Supabase project and run [supabase/schema.sql](supabase/schema.sql).
- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
- When unset, the app automatically uses `LocalRepository` (`localStorage` + `BroadcastChannel`).

---

## Project Structure

```text
app/
  login/, home/, create/, join/[code]/, notifications/, squads/, orders/, profile/
  g/[code]/            # Group lobby + state-driven routing guard
    browse/            # Restaurant discovery, filters & group suggestions
    r/[restaurantId]/  # Restaurant menu with veg dots & steppers
    cart/              # Live shared cart grouped by restaurant + min-order helpers
    split/             # Exact paise split breakdown + byItems/equal toggle
    pay/               # Individual simulated UPI payment + organizer cutoff rule
    placed/            # Multi-restaurant order confirmation to shared drop point
    track/             # Per-order live status steps + gate pickup alerts
    done/              # Group savings summary, star rating & Save as Squad
    event/             # Club bulk-order headcount & printable combined invoice
  api/swiggy/          # Server-side Swiggy MCP / Mock route handlers
components/
  ui/                  # Reusable design system primitives
  domain/              # PhoneShell, RestaurantCard, MenuItemRow, DemoControls, Guard
lib/
  domain/              # Pure TypeScript logic (money, split, stateMachine, nearby, suggest)
  repo/                # Repository interface, LocalRepository, SupabaseRepository
  swiggy/              # SwiggyProvider, MockSwiggyProvider, McpSwiggyProvider
  seed/                # Fictional campus restaurants, users, drop points, demo group
  store/               # Zustand store synced across tabs
tests/                 # Vitest unit tests
supabase/schema.sql    # Optional Postgres + Realtime schema
docs/                  # Assumptions, MCP notes, Demo script, Pitch content, Survey, Screenshots
```
