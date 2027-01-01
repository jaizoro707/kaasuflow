# Kaasu Flow

**100% offline, private Liquid Glass personal money tracker** packaged as a single-file HTML web app, installable **PWA**, Android **APK**, and Google Play **AAB** (`com.kaasuflow.app`).

- **Current Version:** `v1.0.20` (`versionCode: 21`)
- **Zero backend / Zero cloud / Zero build step:** Everything lives in a single self-contained [`index.html`](index.html) and persists locally in `localStorage`.
- **Android SDK:** `minSdkVersion 24` · `targetSdkVersion 35`

---

## Features

### Core Money Tracking
- **3 Wallets:** `Cash`, `Credit Card`, `Bank` (with wallet-specific filtering and balances)
- **Transactions:** Expense, Income, and **Wallet-to-Wallet Transfers**, plus 1-tap **Undo** toast on delete
- **Built-in & Custom Categories**
  - **Expense:** Food, Grocery, Travel, Petrol, Bills, Shopping, Medicines, Entertainment, Education, Other
  - **Income:** Salary, Freelance, Business, Gift, Refund, Interest, Rental, Other
  - Users can add/delete custom categories with emoji & color chips
- **Live Search, Filter & Sort:** Filter by type (`Expense`, `Income`, `Need`, `Want`, `Transfer`) or category; cycle sort order (`Newest`, `Oldest`, `High → Low`, `Low → High`)
- **Math Expressions in Amount Inputs:** Type expressions like `1200+500` or `(100+50)*2` in transaction, budget, and wealth forms with a live preview chip (powered by a safe recursive-descent parser — no `eval()` / `Function()`)
- **Statement Import (PDF + Password, CSV, TXT, TSV):** 100% offline **PDF bank statement import** — including **password-protected PDFs** — powered by bundled PDF.js (`v3.11.174`), with column-aware multi-line parsing (HDFC, SBI, ICICI, Axis, Kotak, UPI & Credit Cards), Balance-column exclusion, show/hide password toggle, wrong-password retry, and automatic categorisation

### Smart Habits & Insights
- **Need vs. Want Tagging:** Toggle every expense as `Need` or `Want`, with monthly ratio bars and list badges
- **No-Spend Day Streak Counter:** Tracks consecutive `₹0` Want days (or strict `₹0` total days) with milestone badges at 3, 7, 14, and 30 days
- **Merchant Auto-Memory:** Suggests up to 4 frequent merchants while typing and auto-fills category, wallet, and Need/Want type
- **15-Day Spending & Budget Check-In:** Bi-weekly spending summary card, full view, and optional auto-prompt
- **Dynamic Glass Alert Tint:** Shifts glass accent tint subtly based on monthly budget usage (`safe` ≤ 70%, `caution` 71–90%, `alert` > 90%)

### Planning, Wealth & Reports
- **Monthly, Wallet & Category Budgets:** Safe Daily Spend Run-Rate on the current month, **drag `⋮⋮` grip (instant) or long-press (300ms) to reorder** category cards (transform-based touch + mouse engine with auto-scroll), and **Budget History `< Month Year >`** month switcher
- **EMI & Subscription Calendar Heatmap (Auto-Sync + Manual):** Automatically detects `EMI`, `NACH/ECS`, `Loan`, `SIP`, `Subscription`, and `Bill` keywords from imported statements (PDF/CSV/TXT/TSV) and syncs due dates straight into the Calendar (`paidMonths` marked green for the imported month, upcoming due dots on future months). Includes an **Auto-sync toggle**, tappable per-row badges on preview, a **1-tap `Scan History`** button, and full manual **`+ Add Recurring`** + **`Log as Paid`** controls
- **Kadan (IOU) Tracker & Reminders:** Categorise money lent/borrowed, overdue/due-soon Home alert banner, shareable reminder text, and **Mark Settled** (+ Undo)
- **Wealth / Net Worth Suite (`Budget` → `Wealth & Goals`):**
  - **Holdings (Assets) + Broker Auto-Import:** Equity, Mutual Fund, FD/RD, Gold, PPF/EPF, Real Estate, Crypto, Other — invested vs current value, gain/loss (`₹` + `%`), allocation bar, and 100% offline **Holdings Auto-Import** for **Zerodha, Groww, Upstox, and Dhan** (CSV/TXT/TSV & password-protected PDF, auto-broker detection, smart asset class tagging, and duplicate-safe upsert)
  - **Loans & Liabilities:** Home/Car/Personal/Education Loans, Credit Card, Other — `% repaid` bar, one-tap **Pay EMI** (+ Undo), and **Mark Paid Off / Reopen**
  - **Savings Goals:** Target amount, saved amount, optional target date with monthly pace needed, progress bar, and **Top Up**
  - **Live Net Worth Formula:** `Wallets + Holdings + Pending Kadan Lent − Pending Kadan Borrowed − Open Loans`
- **Bank-Style A4 PDF Monthly Statement:** Generates `KaasuFlow_Statement_YYYY-MM.pdf` via `jsPDF` (with Share support when available) and falls back cleanly offline to `@media print` / Android `PrintManager`

### Personalisation, Automation & Security
- **5 Liquid Glass Themes:** `Obsidian` (dark), `Frost` (light), `Ocean`, `Emerald`, `Aurora` — applied pre-paint to avoid flash
- **Multi-Profile Support:** Create isolated offline profiles (e.g., `Personal`, `Family`, `Business`) with independent balances, budgets, wealth items, and rules
- **Custom Categorisation Rules:** Comma-separated keyword → category rules checked **first** during auto-categorisation, plus 1-tap **Apply** to existing entries (with Undo)
- **App Lock:** 4-digit offline PIN stored as salted pure-JS SHA-256 hash (`30s` lockout after repeated wrong attempts), integrated with Android `onPause`/`onResume`
- **Adaptive Display / Text Size:** `Auto (Phone)`, `Normal`, `Large`, `Extra Large` in Settings — Android WebView uses native `setTextZoom` (clamped cleanly to `90–128%`, or `90–118%` on `<= 340dp` screens) without double-scaling; responsive `spacious-text`, `360px`, and `320px` layouts switch metrics to `2×2`, themes to `3-column`, and emojis to `6-column`
- **Multi-Currency:** `INR (₹)`, `USD ($)`, `EUR (€)`, `GBP (£)`

---

## Project Structure

```text
kaasuflow/
├── index.html                  # Primary single-file app source
├── KaasuFlow.apk               # Signed Android APK (v2 + v3)
├── KaasuFlow.aab               # Signed Play Store App Bundle
├── KaasuFlow-pwa.zip           # Ready-to-host PWA bundle
├── KaasuFlow.1.0.19.nupkg      # NuGet static-assets package (MIT)
├── icon-512.png                # App icon (512×512)
├── android/
│   ├── AndroidManifest.xml     # Package com.kaasuflow.app (v1.0.20, code 21)
│   ├── src/com/kaasuflow/app/
│   │   └── MainActivity.java   # WebView + JS bridge (print, share, haptic, lock, biometric, textZoom)
│   ├── assets/index.html       # Synced copy of root index.html
│   └── res/                    # Icons, themes, and app shortcuts XML
├── pwa/
│   ├── index.html              # Synced copy of root index.html
│   ├── manifest.json           # PWA manifest, shortcuts & Web Share Target
│   ├── sw.js                   # Offline cache worker (kaasuflow-pwa-v1.0.20)
│   ├── icons/                  # Launcher & shortcut icons
│   ├── .nojekyll
│   └── .well-known/
├── vendor/
│   ├── pdf.min.js              # Bundled offline PDF.js v3.11.174
│   └── pdf.worker.min.js       # Main-thread PDF.js worker (zero CORS in file://)
├── nuget/
│   └── KaasuFlow.csproj        # SDK-style project to pack .nupkg
└── tools/
    └── bundletool-all.jar      # AAB builder & validator
```

---

## Local Storage Keys

All per-profile keys are stored directly for the default `Personal` profile (preserving backward compatibility) and namespaced as `kf_p_<profileId>_<key>` for additional profiles:

| Key | Scope | Purpose |
| --- | --- | --- |
| `kaasuflow_state_v2` | Per profile | Theme, currency, default wallet, hide balance, budgets, custom categories, transactions |
| `kaasuflow_streak_mode` | Per profile | No-spend streak mode (`want` / `strict`) |
| `kaasuflow_recurring` | Per profile | Recurring EMIs, subscriptions, SIPs, and bills |
| `kaasuflow_monthly_budget` | Per profile | Monthly overall budget mirror |
| `kaasuflow_kadan` | Per profile | Lent/borrowed IOUs and due dates |
| `kaasuflow_biweekly_meta` | Per profile | 15-day check-in timestamp and auto-prompt toggle |
| `kaasuflow_budget_cat_order` | Per profile | Custom Budget category card order |
| `kaasuflow_wealth` | Per profile | Holdings, loans, and savings goals |
| `kaasuflow_cat_rules` | Per profile | Keyword → category auto-categorisation rules |
| `kaasuflow_profiles` | Global | Profile list and active profile ID |
| `kaasuflow_app_lock` | Global | Salted SHA-256 PIN lock metadata (**excluded from JSON backups**) |
| `kaasuflow_text_size` | Global | Display / Text Size preference (`auto`, `normal`, `large`, `xl`) |
| `kaasuflow_auto_sync_cal` | Global | Auto-sync detected EMIs/SIPs/Bills from statements to Calendar (`1` / `0`) |

---

## Quick Start

### 1. Run as a Local Web App / PWA
Serve the `pwa/` folder over HTTP/HTTPS (Service Workers require `http://localhost` or `https://`):

```bash
python3 -m http.server 8080 --directory pwa
```

Open `http://localhost:8080` in a browser. You can also open `index.html` directly for quick local testing (without Service Worker caching).

### 2. Deploy as a PWA
Upload the contents of `pwa/` (or extract `KaasuFlow-pwa.zip`) to any static HTTPS host such as GitHub Pages, Netlify, or Cloudflare Pages. The included `.nojekyll` file ensures `.well-known/` is served on GitHub Pages.

### 3. Rebuild Android APK & AAB (No Gradle Required)
Requirements: Java 17/21+, Android SDK build-tools `35.0.0`, platform `android-35`, `tools/bundletool-all.jar`, and your signing keystore.

```bash
ROOT=/path/to/kaasuflow
BT=/opt/android-sdk/build-tools/35.0.0
AJ=/opt/android-sdk/platforms/android-35/android.jar
KS=$ROOT/kaasuflow-release.jks

# Sync latest index.html
cp "$ROOT/index.html" "$ROOT/android/assets/index.html"
cp "$ROOT/index.html" "$ROOT/pwa/index.html"

# Compile resources & Java
rm -rf "$ROOT/build" && mkdir -p "$ROOT/build/gen" "$ROOT/build/classes" "$ROOT/build/dex"
"$BT/aapt2" compile --dir "$ROOT/android/res" -o "$ROOT/build/compiled_res.zip"
"$BT/aapt2" link -o "$ROOT/build/unsigned.apk" -I "$AJ" \
  --manifest "$ROOT/android/AndroidManifest.xml" --java "$ROOT/build/gen" \
  -A "$ROOT/android/assets" --auto-add-overlay "$ROOT/build/compiled_res.zip"

javac --release 17 -cp "$AJ" -d "$ROOT/build/classes" \
  "$ROOT/android/src/com/kaasuflow/app/MainActivity.java" \
  "$ROOT/build/gen/com/kaasuflow/app/R.java"
find "$ROOT/build/classes" -name '*.class' -print0 | xargs -0 "$BT/d8" --lib "$AJ" --min-api 24 --output "$ROOT/build/dex"

# Package, align & sign APK
zip -j "$ROOT/build/unsigned.apk" "$ROOT/build/dex/classes.dex"
"$BT/zipalign" -f -p 4 "$ROOT/build/unsigned.apk" "$ROOT/build/aligned.apk"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias kaasuflow \
  --ks-pass "pass:<KEYSTORE_PASS>" --key-pass "pass:<KEY_PASS>" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$ROOT/KaasuFlow.apk" "$ROOT/build/aligned.apk"
"$BT/apksigner" verify --verbose "$ROOT/KaasuFlow.apk"
```

> **Note:** Keep `kaasuflow-release.jks` and your signing passwords private — do not commit them to public repositories.

---

## Shortcuts & Web Share Target

Configured in `pwa/manifest.json` and `android/res/xml/shortcuts.xml`:
- **Shortcuts:** `add-cash`, `add-card`, `add-bank`, `summary`
- **Share Target:** Share text/SMS payment alerts directly to Kaasu Flow (`title`, `text`, `url` query parameters) to pre-fill a new entry.

---

## Backup, Restore & Privacy

- All data remains strictly on your device — no analytics, ads, trackers, or external servers are required.
- Use **Settings → Backup / Restore** to export or import full JSON backups (including transactions, budgets, recurring bills, Kadan IOUs, Wealth items, and categorisation rules) or export transactions as CSV.
- Older JSON backups remain compatible on restore.
- `kaasuflow_app_lock` is intentionally excluded from JSON exports for security.

---

## Release Highlights

- **`v1.0.20` (`code 21`):** Renamed **Need / Want** UI labels to **Must / Extra**; upgraded offline PDF/CSV/TXT bank statement importer (removed SMS paste/parsing, Two-Tier keyword matching, merged & 2-row split header support, right-edge numeric clustering, signed/minus/debit amount parser, running-balance delta flip & recovery, in-app skipped-row diagnostics, Indian narration cleaner, transfer hints, `Save Rule`); added offline **Fingerprint / Biometric Unlock** (`BiometricPrompt` alongside 4-digit PIN) and removed the test lock row from Settings.
- **`v1.0.19` (`code 20`):** Added **100% offline Broker Holdings Auto-Import** for **Zerodha, Groww, Upstox, and Dhan** (CSV/TXT/TSV & password-protected PDF reports, broker auto-detection, smart `Equity`/`Mutual Fund`/`Gold` tagging, and duplicate-safe `Update` upsert).
- **`v1.0.18` (`code 19`):** Added **Statement → Bills & Calendar Auto-Sync** (detects EMI/NACH/Loan, SIP, Subscription & Bill keywords on PDF/CSV/TXT import, tappable per-row badges, Auto/Manual toggles, `±3 day` weekend-shift deduplication, and 1-tap `Scan History`).
- **`v1.0.17` (`code 18`):** Added **100% offline PDF bank statement import with password support** (bundled PDF.js `v3.11.174`, column-aware multi-line bank table parser, show/hide password toggle, Android `application/pdf` file chooser, PWA precaching).
- **`v1.0.16` (`code 17`):** Fixed Budget category drag-to-reorder on Android WebView (instant `⋮⋮` grip drag + 300ms long-press, transform-based smooth reordering + auto-scroll), and added adaptive Display / Text Size scaling (`Auto`, `Normal`, `Large`, `Extra Large`) with responsive `360px`/`320px` layouts.
- **`v1.0.15` (`code 16`):** Wealth / Net Worth suite (Holdings, Loans, Goals), Custom Categorisation Rules + Apply, Budget History month switcher, Multi-Profile support, safe math expressions in amount inputs, and Home transaction sort.
- **`v1.0.14` (`code 15`):** Offline 4-digit PIN App Lock, Kadan/IOU tracker & return reminders, 15-day spending check-in, and long-press drag-to-reorder Budget categories.
- **`v1.0.13` (`code 14`):** Wallet-to-wallet transfers, 1-tap Undo toast, Need/Want/Transfer filter chips, Safe Daily Spend Run-Rate, and dead-code cleanup.
- **`v1.0.12` (`code 13`):** Need vs. Want toggle, No-Spend Day streak counter, Merchant Auto-Memory, EMI/Subscription calendar heatmap, bank-style A4 PDF statement + offline print bridge, and Dynamic Glass Alert Tint.
