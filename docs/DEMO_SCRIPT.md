# SquadOrder — 3-Minute Demo Recording Script

**Setup before hitting Record:**
- Run `npm run dev` and open `http://localhost:3000/login` in **Tab 1** (390×844 mobile viewport or DevTools device frame).
- Keep **Tab 2** ready to paste the invite link so viewers see real-time cross-tab sync (or run everything in one tab using **Demo controls**).
- Make sure `Demo controls` starts collapsed so the screen stays clean.

---

### 0:00 – 0:25 | The Hook & Interactive Preview (`/login`)
- **Action:** Show `/login` while the interactive mini demo card auto-plays, then tap the chips (`Burger Point`, `Biryani House`, `Roll Corner`) to show the flying emoji & live split preview.
- **Say:** *"Every college hostel knows this pain: 4 friends want food from 3 different restaurants, one person collects orders on WhatsApp, pays the whole bill, and chases everyone for UPI transfers. SquadOrder fixes that."*
- **Action:** Enter a 10-digit phone number, tap **Send OTP**, read the incoming 6-digit OTP banner, enter it, enter your name -> watch the orange checkmark draw + confetti -> lands on `/home`. (Or tap **Continue with Google** to select/add a Google account.)

### 0:25 – 0:50 | Create Group & Invite by Link (`/create` & Tab 2 `/join/[code]`)
- **Action:** On `/home`, tap **Create group order**. Keep *"Hostel A gate"* and *20 min*, tap **Create and get link**. Show the QR code & WhatsApp share sheet, tap **Copy link**, then **Enter group room**.
- **Action:** Open **Tab 2** and paste the `/join/<CODE>` link. Keep name *Aman*, tap **Join group**. Briefly show Tab 1's lobby updating live with Aman's avatar!
- **Say:** *"One link, one campus drop point—Hostel A gate. Aman joins in a second tab and appears live in the room."*

### 0:50 – 1:25 | Multi-Restaurant Ordering & Live Shared Cart (`/browse`, `/r/[id]`, `/cart`)
- **Action:** In Tab 1 (Rahul), tap **Browse restaurants**, tap **Suggest for our group** briefly, then open **Burger Point** and add *Classic Crispy Veg Burger (Rs. 149)*.
- **Action:** In Tab 2 (Aman), browse to **Biryani House** and add *Hyderabadi Chicken Biryani (Rs. 199)*.
- **Action:** Back in Tab 1, open **Demo controls** → tap **Add friends (Aman, Sneha, Priya)** → tap **Make friends add items** → close Demo controls and open **Group cart**.
- **Say:** *"Everyone orders from whatever restaurant they want—Rahul gets burgers, Aman gets biryani, Sneha gets paneer rolls—and everything appears live in one cart grouped by restaurant, with minimum-order helpers so nobody gets stuck."*

### 1:25 – 1:55 | Group Discount & Fair Bill Split (`/split`)
- **Action:** Tap **Close cart** -> lands on `/split`. Point out *"Group discount 10% applied"*, the highlighted *"You pay Rs. ..."* card, and toggle **Split equally** vs **Split by items**.
- **Say:** *"Once the cart closes, SquadOrder unlocks a 10% group discount for 3+ friends and splits each restaurant's delivery and platform fees proportionally among only the people who ordered from it—exact to the paise."*

### 1:55 – 2:25 | Pay Your Share & Auto-Lock (`/pay` -> `/placed`)
- **Action:** Tap **Continue to pay**. On `/pay`, choose **Google Pay** and tap **Pay Rs. ...**. Switch to Tab 2 and tap **Pay Rs. ...** as Aman. Then open **Demo controls** → tap **All friends pay**.
- **Action:** Watch the app auto-lock and transition to `/placed`.
- **Say:** *"Nobody fronts the bill. Every friend pays only their own share via UPI. The cart locks only when everyone has paid, and then SquadOrder places one Swiggy order per restaurant, all to Hostel A gate."*

### 2:25 – 2:55 | Live Tracking, Pickup Alert & Save Squad (`/track` -> `/done`)
- **Action:** Tap **Track live orders**. Open **Demo controls**, switch speed to **x20** or tap **Next step** until *Burger Point* hits **Arrived** -> show the green *"Your food reached the gate. Come pick it up!"* banner.
- **Action:** Advance remaining orders to **Arrived** -> tap **View order summary** -> rate 5 stars and tap **Save squad**.
- **Say:** *"Each restaurant order shows its own ETA and steps. When food reaches Hostel A gate, everyone gets pinged—and next time, one tap on 'Reorder' spins up the whole squad again."*
