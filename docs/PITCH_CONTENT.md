# SquadOrder — Pitch Deck Content (5 Slides)

> Prototype built for **Swiggy Food for Thought 2.0**
> Note: Campus survey placeholders are explicitly marked `[fill after survey: ...]` so only real validated student data is inserted before presenting.

---

## Slide 1: Campus Insight
- **Target Segment:** Indian college hostel & PG students (ages 18–24), ordering late-night snacks, group dinners, and club event meals.
- **What Happens Today:**
  - Friends coordinate on WhatsApp, pick conflicting restaurants, and dump orders on one person's phone.
  - One student fronts Rs. 800–2,000+ and spends days chasing UPI splits.
  - Solo orders struggle to hit restaurant minimum order values, or pay full delivery fees separately.
  - Multiple delivery partners arrive at the hostel gate at staggered times with mismatched phone calls.
- **Campus Survey Placeholders:**
  - `[fill after survey: __% of surveyed students order food in groups at least once a week]`
  - `[fill after survey: __% say splitting fees/chasing UPI payments is their #1 frustration]`
  - `[fill after survey: __% want food from different restaurants during the same group meal]`
  - `[fill after survey: __% meet delivery partners at a shared hostel/campus gate]`

---

## Slide 2: Proposed Solution — SquadOrder
- **One Shared Link, Multi-Restaurant Freedom:** Organizer creates a group room with a single campus drop point (e.g., *Hostel A gate*) and countdown timer. Friends join via link or QR without forcing everyone onto one restaurant.
- **Automatic Fair Split & Pay-Your-Share Lock:**
  - Illustrative 10% group discount when 3+ friends order together.
  - Exact integer-paise fee splitting (*by items* per restaurant or *split equally*).
  - Each friend pays only their own share first; the cart locks only after everyone pays (with an organizer cutoff option for unpaid stragglers).
- **Honest Order Placement Architecture:** Because Swiggy processes one restaurant per order, SquadOrder places separate Swiggy orders per restaurant behind the scenes—all addressed to the **same drop point in the same time window**.
- **Campus Extras:** Late-night filter (open after 11 PM), Club Event mode (headcount + printable combined invoice), and 1-tap **Squads** for instant repeat ordering.

---

## Slide 3: User Journey & Experience
1. **Create & Share (`/create`):** Pick drop point (*Hostel A gate*), deadline (*20 min*), optional Late-Night / Event mode → get link, QR code, and WhatsApp share.
2. **Join & Browse (`/join/[code]`, `/browse`, `/r/[id]`):** Friends join from the link and pick dishes from any nearby restaurant; proximity tags highlight *"Nearby, arrives together"* (within 500 m) vs *"May arrive later"* (> 1.5 km).
3. **Live Shared Cart (`/cart`):** Items grouped by restaurant with friend avatars and minimum-order progress bars (*"Add Rs. 60 more or join Aman's order"*).
4. **Fair Split & Individual UPI Pay (`/split`, `/pay`):** Clear *"You pay Rs. X"* card, live payment progress bar (*"3 of 4 paid"*), and auto-lock.
5. **Track & Collect (`/placed`, `/track`, `/done`):** Per-restaurant ETAs converging on one drop point, gate arrival pickup alerts, rating, and **Save as Squad**.

---

## Slide 4: Business Impact
- **Higher Conversion & AOV:** Eliminates the single-payer friction and minimum-order drop-off that kills hostel group carts.
- **Viral Organic Acquisition:** Every group link invites 3–6 friends onto Swiggy in a single session, turning one organizer into a multi-user acquisition loop.
- **Density for Batching Efficiency:** Generating multiple orders to the *exact same campus gate in the same 15-minute window* gives Swiggy's dispatch engine natural pickup clustering opportunities (without promising or overriding rider routing in the UI).
- **Retention via Squads & Club Events:** Saved squads drive habitual late-night reorders; Event mode captures high-ticket college club & fest bulk orders.

---

## Slide 5: Execution Plan
- **Phase 1 — Campus Pilot (Weeks 1–4):**
  - Launch in **1 residential engineering campus** (e.g., 2–3 hostel blocks + 4 standardized gate drop points).
  - Partner with 10–15 high-velocity campus restaurants (including late-night kitchens).
  - Estimated pilot budget/cost: `[fill in campus marketing, illustrative discount pool, and engineering cost estimate]`.
- **Dependencies:**
  - Deep-link / checkout integration with Swiggy Food ordering APIs (or Swiggy MCP OAuth flow for authorized user carts).
  - Multi-party payment collection / UPI intent split escrow before final order placement.
  - Standardized campus gate geo-pins.
- **Key Risks & Mitigations:**
  - *Stragglers delaying lock:* Solved by deadline countdown + organizer *"Remove pending members and continue"* cutoff with automatic simulated refund adjustments.
  - *Staggered kitchen prep times:* Solved by honest per-order ETAs and proximity badges (`<= 500 m` vs `> 1.5 km`).
- **Success Metrics (North Star & Guardrails):**
  - **Group orders per week** per active hostel.
  - **Average Order Value (AOV):** Group order basket vs solo student baseline.
  - **Orders per delivery trip** (campus gate density in same 15-min window).
  - **Delivery cost per order** at campus gates.
  - **New / reactivated users acquired via group links.**
