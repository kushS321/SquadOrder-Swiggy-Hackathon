# SquadOrder — Assumptions & Design Decisions

This document captures the reasonable assumptions made while building **SquadOrder** for the *Swiggy Food for Thought 2.0* student hackathon prototype.

## 1. Product & Domain Assumptions
- **Single-restaurant-per-order honesty**: Swiggy's checkout model accepts one restaurant per order. SquadOrder therefore places **one separate Swiggy order per restaurant** in the group cart after everyone has paid, all addressed to the same drop point. We never claim control over Swiggy's rider-dispatch/batching engine; instead we explain *"Delivered together to \<drop point\>"* and show per-order ETAs.
- **Simulated payments**: All UPI options (Google Pay, PhonePe, Paytm, Other UPI) and refunds are simulated client-side. No real money is processed.
- **Illustrative group discount**: A 10% group discount unlocks automatically when 3 or more paying members join the group order (`discountMinMembers = 3`). In production, Swiggy's offer engine would govern real coupon eligibility and caps.
- **Fee splitting defaults**: `"Split by items"` (default) allocates each restaurant's delivery fee (Rs. 30 default) + platform fee (Rs. 5 default) strictly among the members who ordered from that restaurant, proportional to their item subtotal at that restaurant using the **largest-remainder method** so paise sums are exact. `"Split equally"` pools all active restaurant fees and splits them evenly across paying members.
- **Non-ordering members**: Friends who join the room but add zero items are excluded from the split and from payment requirements.
- **Role permissions**:
  - Only the **Organizer** can close the cart, toggle split mode, remove pending/unpaid members during `PAYING`, or cancel the group order.
  - Only the **item owner** can add/increment/remove their own items while `OPEN`.
- **Cutoff & adjustment behavior**: When the organizer removes unpaid members during `PAYING`, those members' items are removed and the split is recomputed. Already-paid members see a clear simulated adjustment line (e.g., `"Refund Rs. X (simulated)"` if their share dropped, or share difference if shared fees rose). If removing items drops any restaurant below its `minOrder`, that restaurant is flagged on the screen.
- **Closed vs Paying transitions**: Closing the cart validates every active restaurant's `minOrder`. Once valid, the group moves `OPEN -> CLOSED` (showing the bill split on `/g/[code]/split`), and tapping *"Continue to pay"* transitions `CLOSED -> PAYING` onto `/g/[code]/pay`. Once all paying members pay, state automatically moves `PAYING -> LOCKED` and places orders (`LOCKED -> ORDERED -> DELIVERING -> DONE`).
- **No per-person budget limit**: Per the brief, no per-person spending cap is enforced. In Event mode, the "per-head budget" is an informational planning target displayed on the combined invoice summary only.

## 2. Technical & Auth Assumptions
- **Zero-setup Demo Mode**: With no environment variables, `LocalRepository` stores state in `localStorage` and synchronizes live across browser tabs on the same origin via `BroadcastChannel` (`squadorder-sync`) plus `storage` event fallback.
- **OTP & Google Auth**:
  - **Phone + OTP**: `POST /api/auth/send-otp` generates a random 6-digit OTP per request signed in an `HttpOnly` HMAC cookie (`sq_otp_token`). If `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` are configured in `.env.local`, it sends a real carrier SMS; otherwise in zero-setup demo mode it surfaces the generated OTP in a simulated SMS notification and `POST /api/auth/verify-otp` strictly accepts only that generated code (never a static hardcoded bypass). After OTP verification, users enter their display name and pick an avatar color.
  - **Continue with Google**: Without Google Cloud OAuth credentials in zero-setup mode, clicking **Continue with Google** opens an in-app Google Account Chooser where the user selects an account or adds their own Google name and Gmail address, signing in with that account's name.
- **Per-tab identity for multi-tab demo**: Storing the current signed-in user ID in `sessionStorage` (while group data lives in `localStorage` + `BroadcastChannel`) lets one person open Tab 1 as Rahul and Tab 2 as Aman in the same browser window without overwriting each other's session!
- **Fictional Campus Data**: Coordinates are centered around a fictional generic Indian campus (`25.6093° N, 85.1376° E`) with 10 fictional campus-adjacent restaurants and 4 drop points (Hostel A gate, Hostel B gate, Library gate, Main gate).
- **Currency**: All monetary values are stored internally as integer **paise** (`100 paise = Rs. 1`) to avoid floating-point rounding bugs, and formatted as `Rs. X` (or `Rs. X.XX` when non-zero paise exist).
