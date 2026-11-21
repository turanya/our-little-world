# Our Little World

A cozy, 2D pixel-art romantic adventure RPG set on the historical **BPUT (Biju Patnaik University of Technology, Rourkela)** campus and **Hanuman Vatika**, built with **React**, **Vite**, and **Phaser 3**, packaged as an installable **Progressive Web App (PWA)**.

---

## Characters

- **Rocky (Main Playable Character)**: 5'11" athletic build, Indian brown skin, straight black hair, glasses. Starts at **CUPGS** and can customize his full outfit (9 Tops, 8 Bottoms, 4 Footwear, 7 Presets) at his personal hostel almirah inside **Himalaya Hall**.
- **Anya (Non-Playable Character — NPC)**: 5'6" proportions, fair skin, round face, thin silky black hair almost reaching her waist, brown elbow-length shirt, beige baggy trousers. Follows a campus schedule (`CUPGS`, `BPUT Park`, `BPUT Canteen`) or walks alongside Rocky in **Walk-Together Mode** after June 5, 2023. Reacts contextually to Rocky's chosen wardrobe outfits.

---

## Explorable Locations

- **BPUT Campus (`3328 x 2048 px`)**: Abhigyan Chowk, BPUT Main Gate, BPUT Park (with drifting leaves), Administrative Building, Netaji Subhash Auditorium, Examination Block, Hackathon Venue, VC Residence Office, Guest House, New Faculty Quarters (Block A & B), and Ganga Hall of Residence (Girls' Hostel — strictly non-enterable).
- **CUPGS Interior**: Main corridor, Classroom A (recreating the Chapter 1 seating arrangement with Anya's 3 friends on the front bench and Rocky's 2 friends behind), Classroom B, stairwell, and notice boards.
- **BPUT Canteen Interior**: Serving counter, chai station, food display, dining hall, and subtle student chatter.
- **Himalaya Hall of Residence (Boys' Hostel)**: Corridor, Common Room, **Rocky's personal hostel room** (rest at bed to advance time of day, switch outfits at wardrobe, check phone at study desk), and the **permanently sealed connecting door** facing Ganga Hall.
- **Hanuman Vatika (Chapter 4)**: Respectful, peaceful temple gardens with sandstone walkways, shrine courtyard, Hanuman Puja pavilion, lotus pond, marigold beds, and quiet garden bench.
- **Plutone Mall (Chapter 5)**: Explorable shopping mall destination featuring grand entrance doors, Plutone Cinemas (ticket counter, concessions, Moana 2 inspired ocean adventure posters, Auditorium 3), vibrant Food Court (Tasty Bites & Fresh Delights counters, dining tables, booths), and central atrium with digital directory totem and planters.

---

## Story Chapters & Features

- **Chapter 1 — First Encounters**: Memories 1–3 across CUPGS Classroom A, BPUT Park, and BPUT Canteen / Himalaya Hall (*December 6, 2022*).
- **Chapter 2 — The Midnight Proposal (December 11, 2022 • 12:00 AM)**: Interactive late-night message scene via the original **NightLine** pixel-art messaging UI, unlocking Memory 4.
- **Chapter 3 — June 5, 2023**: Campus catch-up lead-in and proposal initiated by Anya via **NightLine**, marking **June 5, 2023** as the official beginning of their relationship and unlocking Memory 5.
- **Chapter 4 — First Date at Hanuman Vatika**: Peaceful exploration of Hanuman Vatika in the context of Hanuman Puja, unlocking Memory 6 (*Date not specified*).
- **Chapter 5 — Plutone Mall Date (Moana 2 & Food Court)**: Date at Plutone Mall where Rocky and Anya watch Moana 2 at Plutone Cinemas and enjoy something tasty at the food court, unlocking Memory 7 (*Date not specified*).
- **Rocky's Wardrobe & Full Outfit Customization**: Interactive wooden almirah located in Rocky's bedroom in Himalaya Hall. Features 9 Tops, 8 Bottoms, 4 Footwear, and 7 Complete Presets (Everyday Casual, College Casual, Oxford Blue Formal, White Formal, Cozy Hoodie, Traditional Indian Kurta, Smart Casual) — all 100% free and unlocked from the beginning (zero coins, purchases, or locks). Live 4-direction character preview, dynamic in-game Phaser pixel-art generation preserving Rocky's physical identity, and playful contextual reactions from Anya.
- **Magical Firefly Quest Navigation System (`[G]`)**: Tiny, living glowing companion fireflies that guide Rocky towards his active quest destination along walkable paths. Respects solid walls, obstacles, and restricted hostel zones; waits patiently if Rocky stops or lags behind; gently guides him back if he wanders off-path; and performs a graceful celebratory spiral at the destination. Toggleable via `[G]` key or on-screen `[✨ Guide: ON/OFF]` HUD button.
- **Campus Walk-Together Mode (`[F]`)**: Unlocked after June 5, 2023 (`relationship_official === true`). Walk together across BPUT Park, CUPGS, and BPUT Canteen with obstacle-aware follow-path AI that strictly respects restricted hostel zones.
- **Dynamic Atmosphere & Procedural Web Audio Soundscapes**: Morning (birdsong & breeze), Afternoon (golden sunlight & campus air), and Evening (amber dusk, glowing lamp posts & crickets), plus soft phone chimes — all synced with `[N]` mute toggle.
- **Journal, Scrapbook Timeline & Side-Effect-Free Memory Replay (`[J]`)**: Track quests across Chapters 1–5, replay any of the 7 memories without mutating progress, view the Relationship Timeline (clearly distinguishing confirmed dates from undated memories), and optionally attach your own real couple photos locally.
- **Safe Continue / New Journey, Cross-Device Backup & Offline PWA**: Title screen protects existing saves with explicit confirmation before resetting; Journal supports exporting/importing complete JSON backups including scrapbook photos; installable on phones and laptops with offline support after first load.

---

## Local Development, Production Build & Preview

```powershell
# 1. Navigate to the project directory
cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world

# 2. Install dependencies
npm install

# 3. Start the local development server (http://localhost:3000)
npm run dev

# 4. Build optimized production bundle (output in dist/)
npm run build

# 5. Preview the production build locally (http://localhost:4173)
npm run preview
```

> **Subpath Base Override**: By default, `vite.config.js` builds with relative base `./`, which works on both root domains and subpaths. To target a fixed subpath explicitly, set `VITE_BASE_PATH` before building (e.g., `$env:VITE_BASE_PATH="/our-little-world/"; npm run build`).

---

## Controls

| Action | Keyboard | Mobile / Touch |
| :--- | :--- | :--- |
| **Main Menu Selection** | `W`/`S` or Arrows + `Enter`/`Space` | Tap button |
| **Move Rocky** | `W`, `A`, `S`, `D` or Arrow Keys | On-screen Pixel D-Pad |
| **Interact / Enter / Exit / Talk / Rest** | `E` | On-screen `[E]` Button |
| **Dialogue Choices / Advance** | `W`/`S` or Arrows + `E`/`Space`/`Enter` | Tap choice button / Tap screen |
| **Phone Scene Choices / Close** | `1` / `2`, `Enter`, `Esc` | Tap choice button / `[X]` |
| **Open / Close Journal & Scrapbook** | `J` (`Esc` to close) | Tap `JOURNAL [J]` button |
| **Toggle Walk-Together Mode (Post-Ch.3)** | `F` (or talk to Anya) | Journal status pill / talk to Anya |
| **Toggle BPUT Minimap** | `M` | — |
| **Toggle Sound & Ambient Audio** | `N` | — |
| **Toggle Virtual Controls (Desktop)** | `T` | Auto-enabled on touch devices |
| **Camera Zoom (In / Out / Reset)** | Scroll Wheel / `+`/`-` or `Z`/`X` / `0` / `C` | On-screen HUD `[-]` `1.0x` `[+]` / 2-finger pinch |
| **Phone Chat Text Size** | Header `Aa` button | Tap `Aa` button (1x / 1.15x / 1.3x) |
| **Toggle Firefly Guidance** | `G` | Tap on-screen `[✨ Guide: ON/OFF]` pill |

---

## Deployment Instructions

*(Current status: **Live on Vercel** & **Pushed to GitHub**: [https://github.com/turanya/our-little-world](https://github.com/turanya/our-little-world)).*

### Option A — Simplest 1-Minute Deploy: Netlify Drop (No Git Required)

This is the recommended, zero-risk method to get a shareable HTTPS link in under 2 minutes without creating a Git repository or revealing code:

#### Step-by-Step Netlify Drop Checklist:
1. **Ensure Production Build is Ready**:
   ```powershell
   cd C:\Users\spyan\.gemini\antigravity\scratch\our-little-world
   npm run build
   ```
   *(A release-ready `dist/` directory is already generated and verified).*
2. **Open Netlify Drop**:
   - In Chrome, Edge, or Firefox, navigate to **[https://app.netlify.com/drop](https://app.netlify.com/drop)**.
   - *(Optional)* Log in or create a free Netlify account so your site never expires and you can customize its URL.
3. **Upload the `dist/` Folder**:
   - Open File Explorer to:
     `C:\Users\spyan\.gemini\antigravity\scratch\our-little-world`
   - Drag and drop the **`dist`** folder (the folder itself, containing `index.html`, `sw.js`, `assets/`, `icons/`, etc.) directly onto the upload circle on the Netlify Drop page.
4. **Instant Live Deployment**:
   - In ~15 seconds, Netlify uploads the static bundle and gives you a live HTTPS link (e.g., `https://brave-curie-123456.netlify.app`).
5. **(Optional) Customize Your Link Name**:
   - In Netlify, go to **Site configuration → General → Change site name**.
   - Pick a memorable name (e.g., `our-little-world-rourkela.netlify.app`).
6. **Verify on Laptop**:
   - Open the URL in Chrome / Edge.
   - Press any key or click once to unlock Web Audio.
   - Start a journey or continue, press `J` for Journal, `F` for Walk-Together (after Ch. 3).
7. **Verify on Phone (Physical Device QA)**:
   - Send the link to your phone (via message or QR code).
   - In Android Chrome: tap menu (`⋮`) → **Add to Home screen** / **Install app**.
   - In iOS Safari: tap Share (`⎙`) → **Add to Home Screen**.
   - Launch from your home screen: verify full-screen landscape view, pixel D-pad, `[E]` button, and smooth 60fps performance.
8. *(Alternative Git Deploy: If you ever want automatic git deploys, connect a GitHub repository — `netlify.toml` is pre-configured with `npm run build`, `publish = "dist"`, PWA no-cache headers, and SPA redirects).*

### Option B — Vercel (Zero-Config Static Hosting)
1. Push this project folder to a GitHub/GitLab/Bitbucket repository (or install Vercel CLI and run `vercel --prod`).
2. Import the repository in [https://vercel.com/new](https://vercel.com/new) — `vercel.json` is preconfigured for Vite (`npm run build` -> `dist`, `sw.js` no-cache headers, and SPA rewrites).

### Option C — GitHub Pages (Automated GitHub Actions)
1. Initialize Git (`git init`), commit the project, and push to a GitHub repository on the `main` branch.
2. In your GitHub repository settings, go to **Settings → Pages → Source** and select **GitHub Actions**.
3. The included `.github/workflows/deploy-pages.yml` workflow will automatically build (`VITE_BASE_PATH="./"`) and deploy `dist/` to `https://<username>.github.io/<repo-name>/`.

---

## Installing as a Phone / Desktop App (PWA)

Once hosted on HTTPS (Netlify, Vercel, or GitHub Pages):
- **Android (Chrome / Edge)**: Open the deployed link -> tap the browser menu (`⋮`) -> **Add to Home screen** / **Install app**. The game launches full-screen in landscape orientation where supported and works offline after the first load.
- **iPhone / iPad (Safari)**: Open the deployed link in Safari -> tap the **Share** button -> **Add to Home Screen** -> tap **Add**.
- **Desktop (Chrome / Edge)**: Open the link -> click the **Install** icon in the address bar.

---

## Backup & Restore Instructions

Your story progress (`our_little_world_save_v1`) and optional personal scrapbook photos (`our_little_world_scrapbook_v1`) stay private in your browser's `localStorage`.
1. Press **`J`** (or tap **`JOURNAL [J]`**) and open **`SAVE & DATA`**.
2. **Export Backup**: Click **`EXPORT BACKUP`** to download `our-little-world-backup-YYYY-MM-DD.json` (contains chapters, quests, memories, flags, outfit, time period, and attached scrapbook photos + captions).
3. **Import Backup**: Click **`IMPORT BACKUP`**, pick your `.json` file, inspect the **Backup Preview**, and click **`CONFIRM RESTORE`** (or **`CANCEL`** to leave your current save untouched).

---

## Sharing Safely

- **Private Saves by Default**: Each person's browser keeps its own separate local save and scrapbook photos — sharing the hosted game link does **not** expose your personal progress or photos.
- **Never Commit Exported Backups**: If you host via a public GitHub repository, never commit exported `our-little-world-backup-*.json` files (they contain your personal photos/captions). Share backup files only privately between your own devices.
- **Private Link Hosting**: For extra privacy, use an unlisted Netlify/Vercel URL (or a private repo connected to Netlify/Vercel instead of a public GitHub Pages repo).

---

## Manual QA Checklist (Laptop & Phone Testing)

Use this step-by-step checklist when verifying your live deployment on both a laptop browser and a physical phone:

### 1. Laptop Browser QA (Chrome, Edge, Firefox, Safari)
- [ ] **First Launch & Audio Unlock**: Load the page, tap or press any key to unlock Web Audio. Verify soft ambient soundscape (morning birdsong, afternoon sunlight, or evening dusk crickets). Toggle sound on/off with `[N]`.
- [ ] **Main Menu**: Choose **NEW JOURNEY** on a fresh browser; verify prompt warning appears only when a saved journey already exists.
- [ ] **Campus Movement & Controls**: Move Rocky using `WASD` or Arrow keys. Verify smooth camera follow and collision with campus buildings, trees, fences, and hostel boundary.
- [ ] **Campus Exploration**:
  - [ ] **CUPGS**: Walk to the main doorway, press `[E]` to enter. Walk into Classroom A and verify the front/back bench seating arrangement. Exit back through the same door.
  - [ ] **BPUT Park**: Walk east across the campus road to BPUT Park. Verify drifting autumn leaves and park benches.
  - [ ] **BPUT Canteen**: Enter the canteen, verify food display counter, chai station, picnic tables, and subtle background chatter. Exit back to campus.
  - [ ] **Himalaya Hall (Boys' Hostel)**: Enter Himalaya Hall. Walk down the corridor to Rocky's personal room.
    - [ ] **Wardrobe**: Press `[E]` at wardrobe to swap Rocky between Casual (T-shirt/track pants) and Formal (Oxford blue shirt/trousers).
    - [ ] **Bed (Time of Day)**: Press `[E]` at bed to rest. Watch the in-game clock advance: `Morning` → `Afternoon` → `Evening` → `Morning`. Notice evening streetlamps softly glowing outside.
    - [ ] **Sealed Connecting Door**: Walk to the end of the hostel corridor. Inspect the sealed door facing Ganga Hall. Verify Rocky cannot enter Ganga Hall.
  - [ ] **Hanuman Vatika (Chapter 4)**: Enter Hanuman Vatika. Explore sandstone pathways, Hanuman Puja pavilion, lotus pond, and garden bench.
- [ ] **Story Progression & NightLine Phone Messenger**:
  - [ ] Complete Chapters 1–3 quests. In Chapter 2 and Chapter 3, interact with Rocky's phone/desk to trigger the **NightLine** chat interface. Send replies and experience the midnight proposal and June 5, 2023 proposal.
- [ ] **Walk-Together Mode (`[F]`)**:
  - [ ] After June 5, 2023 (`relationship_official === true`), press `[F]` or talk to Anya to invite her to walk together.
  - [ ] Walk around BPUT Park and CUPGS; verify Anya follows smoothly at ~38px.
  - [ ] Walk toward Himalaya Hall; verify Anya respectfully stops at the hostel boundary and will never enter boys' hostel grounds.
- [ ] **Journal & Scrapbook (`[J]`)**:
  - [ ] Press `[J]` to open Journal. Check Quests, Memories, Scrapbook Timeline, and Save & Data tabs.
  - [ ] Replay any memory in read-only mode without resetting quest progress.
  - [ ] In Scrapbook, attach a couple photo to a memory slot. Verify it displays cleanly.
  - [ ] In Save & Data, click **EXPORT BACKUP** to download `our-little-world-backup-YYYY-MM-DD.json`.
  - [ ] Click **RESET PROGRESS** (confirm reset), then click **IMPORT BACKUP**, select the downloaded JSON, inspect the Backup Preview, and click **CONFIRM RESTORE**. Verify your chapters, memories, and attached photos are 100% restored.

### 2. Physical Mobile Phone QA (Android & iOS)
- [ ] **Visual Layout & Scaling**: Open the link on your phone in landscape orientation. Check that the canvas scales crisply to the viewport without clipping or blurred pixel art.
- [ ] **Touch Virtual Controls**:
  - [ ] Verify the pixel-art on-screen D-pad moves Rocky smoothly in all 4 directions.
  - [ ] Verify the dedicated on-screen `[E]` action button triggers interactions, dialogue advancement, and scene transitions.
  - [ ] Verify the top `JOURNAL [J]` button opens the Journal cleanly.
- [ ] **Mobile Journal & Phone Modal**:
  - [ ] Open the Journal; verify all 4 tabs (Quests, Memories, Scrapbook, Save & Data) render in a responsive 2x2 grid with zero horizontal overflow.
  - [ ] Replay a NightLine phone conversation; verify the simulated smartphone UI fits within the phone's screen with comfortable tap targets.
- [ ] **PWA Installation & Offline Play**:
  - [ ] **Android (Chrome)**: Tap `⋮` → **Add to Home screen** / **Install app**. Launch from the home screen icon and verify standalone full-screen landscape experience.
  - [ ] **iOS (Safari)**: Tap Share (`⎙`) → **Add to Home Screen**. Launch from home screen.
  - [ ] **Offline Verification**: Turn on Airplane Mode (or disable Wi-Fi/cellular) and reload the installed app. Verify the game loads and plays completely offline thanks to the service worker app-shell cache.

---

## Future Chapters & Architectural Readiness

### Chapter 5: Long Distance (Kerala ↔ Odisha)
- **Story Context**: Navigating a long-distance relationship between Kerala and Odisha after graduation in May 2026.
- **Strict Authenticity Rule**: **Zero fictional memories, conversations, or dates have been authored.** The technical framework is pre-wired and dormant, ready to accept real details when you are ready.
- **What Real Information Will Be Needed**:
  1. **Timeline & Dates**: Specific dates or date ranges representing key long-distance moments (e.g., first trip visit, departure date, special milestones).
  2. **Conversation Transcripts / Themes**: Real message snippets or voice call memories for the **NightLine** chat system.
  3. **Locations / Environments**: If any physical meetups or campus visits occurred, or if scenes take place via the phone interface while Rocky is at his study desk.
  4. **Scrapbook Memories**: Titles, date labels, and summary paragraphs for new memory replay cards and scrapbook photo slots.
- **Pre-Built Integration Hooks**:
  - `CHAPTER_5_META` configuration hook ready in `StoryManager`.
  - Prefixed quest IDs (`q_ch5_*`) for seamless Journal integration.
  - Event trigger hook `ch5_long_distance` in `PhoneMessengerModal.jsx`.
  - Reserved timeline slot in `ScrapbookStorage.js` distinguishing post-graduation events.

---

## Troubleshooting & Known Limitations

- **Game doesn't show a new update right away**: When a newer version is deployed, an **"A newer version of Our Little World is ready — REFRESH"** banner appears at the bottom; click **REFRESH** (or reload once) to activate the new build safely without losing saves.
- **Audio doesn't play immediately on page load**: Mobile and desktop browsers require one tap or key press before Web Audio unlocks. Press any key or tap the screen, and check that `[N]` SFX is set to `ON`.
- **Scrapbook photo storage quota**: Attached photos are downscaled client-side (`640px` max edge), but very large backups may hit strict mobile browser `localStorage` limits (~5 MB); story saves still restore cleanly if photo storage is full.
- **Automated Visual / Mobile QA Limitation**: Automated Chrome DevTools visual inspection was unavailable in the build environment (`DevToolsActivePort` not enabled). Run through the Manual Production & Mobile QA Checklist in [DEVELOPMENT_LOG.md](file:///C:/Users/spyan/.gemini/antigravity/scratch/our-little-world/DEVELOPMENT_LOG.md) when testing live on phones and laptops.

See [DEVELOPMENT_LOG.md](file:///C:/Users/spyan/.gemini/antigravity/scratch/our-little-world/DEVELOPMENT_LOG.md) for complete milestone history, test results, and architecture details.
