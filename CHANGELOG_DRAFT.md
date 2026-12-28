# Changelog (Draft — `dev/next-update`)

> Unreleased draft changes. Version number intentionally unchanged (`v1.0.19` / `versionCode: 20`).

## UI Copy & Clarity
- Renamed all user-facing **"Need / Want"** labels in `index.html` to **"Must / Extra"** so the distinction is easier to scan at a glance:
  - **Home:** `#streak-sub` (`₹0 Extra Days`), `#streak-mode-toggle` (`₹0 Extra`), `#home-nw-card` title (`Must vs. Extra (This Month)`) & legend (`Must` / `Extra`).
  - **Stats:** `#stats-nw-card` title (`Must vs. Extra Ratio`) & legend (`Must` / `Extra`).
  - **Settings:** `#streak-mode-select` option label (`₹0 Extra Days`, keeping `value="want"`).
  - **Add / Edit Transaction sheet:** `#tx-spending-type-group` buttons (`Must · Required` / `Extra · Optional`, keeping `data-spending="need" | "want"`).
  - **Streak JS:** `renderStreakCard`, `toggleStreakMode`, and `#streak-mode-select` change toast (`₹0 Extra`, `Streak: ₹0 Extra Days`).
  - **Merchant Auto-Memory:** Suggestion chip tag (`Must` / `Extra`).
  - **Monthly PDF & Offline Print Statement:** KPI headers (`Must vs Extra`, `Must / Extra`) and transaction row `typeTxt` (`Must` / `Extra`).
  - **15-Day Check-In:** Insights, trend pill (`Must ...% · Extra ...%`), and KPI labels (`Must (...)` / `Extra (...)`).
  - **Home filter chips & logic:** `Must` and `Extra` chips (still filtering on internal `spendingType` values `'need'` / `'want'`).
  - **Transaction row badges:** `Must` / `Extra` badges in `renderHome` and `renderBudget` (keeping CSS classes `.nw-badge.need` / `.nw-badge.want`).
- **Backwards compatibility preserved:** All internal storage keys, `spendingType` values (`'need'`, `'want'`), `streakMode` values (`'want'`, `'strict'`), JSON backup keys, CSV raw values, CSS class names, element IDs, JS identifiers, and `data-spending` / `<option value>` attributes remain unchanged. Unrelated prose (e.g., `"You may want to export a JSON backup first."`) was left untouched.

## Offline Bank Statement Importer & Auto-Categorizer Upgrade
- **PDF column extraction & full narration preservation (`parsePdfBankRows`, `parseStatementText`):**
  - Replaced mixed left-edge/center-X logic with clean horizontal midpoint column intervals (`detectPdfHeader` / `assignPdfCol`), recognizing `Txn Date`, `Value Date`, `Chq./Ref.No.`, `Narration`, `Particulars`, `Withdrawal Amt.`, `Deposit Amt.`, and `Closing Balance`.
  - Handles repeated table headers across multi-page PDFs (refreshing column intervals when X positions shift).
  - Preserves continuation narration up to `220` characters and separates `rawDesc` (full narration used for matching/rules) from `note` (clean display name, max `60` chars) across PDF, headered CSV, headerless delimited rows, and free-form SMS lines.
- **Indian Bank Narration Cleaner (`cleanBankNarration`):**
  - Extracts clean merchant/payee names across `UPI/DR/...`, `UPI-...`, `POS <card> ...`, `IMPS/...`, `NEFT-...`, `ACH D-...`, `ECS-...`, and `ATM WDL` patterns while keeping full `rawDesc` (including VPAs and remarks) for categorization.
- **Boundary-safe, priority-ordered, scored `autoCategorize(desc, type)`:**
  - Replaced substring `.includes()` with `hasBoundaryMatch()` (`(^|[^a-z0-9])<term>([^a-z0-9]|$)`), also applied in `applyRulesToExisting()`.
  - Returns `{ category, source, spendingType }` using priority: `catRules` (`rule`) → `merchantIndex` (`history`) → `customCategories` (`custom`) → scored `CAT_KEYWORDS` (`auto`) → `'Other'` (`none`).
  - Expanded and cleaned `CAT_KEYWORDS` for Indian & Tamil Nadu merchants (removed trap words like bare `book`, `store`, `scan`, `apple`).
- **Transfer hints & inferred `spendingType`:**
  - Flags ATM cash withdrawals (`Transfer? → Cash`), CC bill payments (`Transfer? → Credit Card`), and self/own-account transfers (`Transfer? → Self`) with inline `Expense / Income / Transfer` + destination wallet selectors on preview.
  - Infers `'want'` (`Extra`) vs `'need'` (`Must`) per entry instead of hardcoding `'need'`, honoring `merchantIndex` history and keeping `Swiggy Instamart` as `Grocery` (`'need'`).
- **Interactive Preview UI & `Save Rule`:**
  - Added preview filter chips (`All`, `Needs Review`, `Duplicates`), expandable raw narration (`rawDesc`) on tap, match-source badges (`Rule`, `History`, `Custom`, `Auto`, `Check`), tappable `Must`/`Extra` badge, and a **`Save Rule`** button after manual category edits that persists to `kaasuflow_cat_rules` and immediately updates all matching rows in the preview.
- **Backwards compatibility:** Kept 100% offline with existing `localStorage` keys, `spendingType` values (`'need'` / `'want'`), `catRules`, `customCategories`, `merchantIndex`, and JSON backups unchanged. Release version intentionally unchanged (`v1.0.19` / `versionCode: 20`).

## SMS Removal & Two-Tier PDF Categorization Fix
- **Completely removed SMS reading / pasting UI and parsing code:**
  - Updated descriptions in `#view-budget` (`Auto-reads & sorts PDF / CSV statements`) and `#view-settings` (`Auto-sort 1-month PDF / CSV / TXT`).
  - Removed `<textarea id="stmt-paste-input">` and `#stmt-parse-btn` from `#stmt-sheet-backdrop`; selecting a CSV/TXT/TSV file now parses directly via `runStatementTextParse()`, while PDFs keep `#stmt-pdf-box` and `#stmt-pdf-unlock-btn`.
  - Deleted all JS references to `stmt-paste-input` and `stmt-parse-btn`, removed `'bank sms entry'` from `extractRuleKeyword()`, and removed the entire free-form SMS fallback block inside `parseStatementText()` (keeping structured CSV/TSV/semicolon parsing only).
- **Fixed PDF statement extraction & why entries fell into `Other`:**
  - Expanded header detection in `parsePdfBankRows()` to scan up to `120` rows and support **2-row split headers** (`mergeSplitHeaderRows` + `detectPdfHeaderAt`) across initial and repeated multi-page headers.
  - Added **structured non-SMS PDF fallback (`parsePdfLinesFallback`)** for headerless PDFs matching date-prefixed lines with 1–3 trailing numeric columns (using explicit `Dr`/`Cr` markers or running balance delta detection).
  - Increased preserved `rawDesc` cap from `220` to `240` chars (display `note` stays max `60` chars).
- **Two-Tier Keyword Matching (`matchesKeyword`) & expanded Indian/TN `CAT_KEYWORDS`:**
  - Replaced blanket strict word-boundary checks with Two-Tier matching: **Tier A** (safe substring for distinctive words `>= 5` chars and multi-word phrases, catching glued Indian UPI narrations like `SWIGGYORDER`, `ZOMATOPAY`, `BLINKITCOM`, `HPCLPETROLBUNK`, `APOLLOPHARMACY`, `AMAZONPRIME`, `TANGEDCOEB`) and **Tier B** (strict `(^|[^a-z0-9])<kw>([^a-z0-9]|$)` boundary for `<= 4` char terms and explicit ambiguous trap words).
  - Expanded `CAT_KEYWORDS` across all 10 categories (Petrol, Grocery, Food, Medicines, Travel, Bills, Entertainment, Education, Shopping, Income) and assigned **weight `1`** to local generic suffixes (`stores`, `traders`, `enterprises`, `pos`, `mart`) so specific keywords always win (`KUMAR MEDICAL STORES` → `Medicines`, `SRI MURUGAN TIFFEN STORES` → `Food`).
  - Updated `applyRulesToExisting()`, `saveRuleFromPreviewItem()`, `autoCategorize()` (`catRules` checked against both `rawDesc` and cleaned `note`; `merchantIndex` checks exact cleaned merchant + distinctive non-generic tokens; `customCategories` uses Two-Tier rules).
- **Preview diagnostics & logging:**
  - Renamed preview filter chip from `Needs Review` to **`Other / Check`**.
  - Rows categorized as `Other` now display the muted extracted `rawDesc` line immediately by default (still collapsible/expandable on tap).
  - Added compact `console.log('[KaasuFlow Import]', { mode, total, otherCount, sampleOther })` diagnostics in PDF and CSV importers.

## Negative / Minus / Debit Amount Parsing Upgrade
- **Sign-aware `parseSignedAmount(raw)` (replacing `parseCleanAmount` logic with a thin wrapper):**
  - Normalizes Unicode minus/dashes (`\u2212`, `\u2013`, `\u2014`, `\u2012`, `\u2015`, `\uFE63`, `\uFF0D`) and non-breaking/narrow spaces (`\u00A0`, `\u2007`, `\u202F`) before parsing.
  - Detects `hasDr` / `hasCr` before stripping (handling glued forms like `500.00DR`, `DR500`, `500.00(DR)`, `(500.00)Dr`).
  - Handles parenthesized `(1,200.00)`, leading `-500.00` / `₹ - 349.00` / `−₹1,250.50`, trailing `750.00-`, explicit leading `+`, Indian grouping (`1,23,456.78`), and European decimal commas cleanly; lone `-`/`--`/`NIL`/`NA` return `NaN`.
- **CSV / TSV / TXT & header detection fixes (`parseStatementText`):**
  - Combined `Dr/Cr`, `Cr/Dr`, `Debit/Credit`, and `Txn Type` headers now match `typeCol` exclusively and never collide with `debitCol` / `creditCol`; excludes `Paid Via`, `Order`, and `Value Date` traps.
  - Added headerless 4–6 column separate Debit/Credit row parsing and ascending/descending running-balance delta inference (`resolveTypesWithRunningBalance`) for unsigned ambiguous rows.
- **PDF split-token merging & debit rescue (`parsePdfBankRows`, `parsePdfLinesFallback`):**
  - Checks `type` (`Dr/Cr`, `Debit/Credit`) before `debit`/`credit` in `detectPdfHeader()` and supports `Money Out`, `Money In`, `Withdraw`, and `Txn Amt`.
  - Added `mergeAdjacentNumericTokens()` to glue split tokens like `["-", "500.00"]`, `["₹", "−", "120.00"]`, and `["(", "1,200.00", ")", "Dr"]` before column assignment.
  - Continuation lines now fill missing amount columns whenever `!/\d/.test(...)` instead of checking empty array length, and `flushCur()` rescues trailing signed/DR amounts that landed inside `desc` due to tight PDF spacing.
  - Structured non-SMS PDF fallback scans 1–4 trailing tokens for all debit/credit formats and uses running-balance delta detection.
- **Preview & Import invariants:**
  - Enforces positive sanitized `Math.abs` amounts inside `buildParsedStmtEntry()` and `stmt-confirm-import-btn`, logs skipped date-prefixed rows via `console.warn('[KaasuFlow Import Skipped]', ...)`, displays `X Debit · Y Credit` (and duplicate/skipped counts) in `#stmt-dup-note`, resets incompatible Home filters on import, and shows debit+credit totals in the import toast.
  - Kept 100% offline with zero SMS code re-added, release version unchanged (`v1.0.19` / `versionCode: 20`).

## 7-Column Bank PDF Fix & In-App Import Diagnostics
- **Merged Header Splitting (`splitMergedHeaderItems`):** Splits PDF `textItem` strings containing multiple merged column headers (e.g. `"Withdrawal Amt. Deposit Amt. Closing Balance"` or `"Date Narration Chq./Ref.No."`) into proportional virtual X-subitems across 1-row and 2-row split headers, explicitly ignoring `valDate` and `ref` (`Chq./Ref.No.`) columns so they never steal debit values or pollute narrations.
- **Right-Edge Numeric Column Clustering (`learnNumericColumnClusters`):** First-pass histogram clusters actual monetary token right-edges (`x + w` within ~12 pt tolerance) across statement rows and snaps `Withdrawal`, `Deposit`, `Amount`, and `Closing Balance` anchors directly to the learned clusters—eliminating header-width drift for short right-aligned amounts (`2.00`, `40.00`, `120.00`).
- **Running-Balance Delta Verification & Recovery (`resolveTypesWithRunningBalance`):** Walks rows chronologically (`asc` or `desc`), verifies/flips mis-columned debits/credits when closing balance delta matches exactly (e.g. balance drops ₹2 → forces `expense` even if ₹2 drifted near Deposit), and recovers missing debit/credit amounts from `Math.abs(delta)` when a valid date + narration + closing balance row had its amount dropped.
- **PDF.js space-split matching tolerance:** `matchesKeyword` compacts distinctive Tier-A keywords (`>= 8` chars) so minor PDF.js splits (`"GOOGLE P LAY"`, `"U TIB0000100"`) still categorize cleanly.
- **In-App Skipped Rows Diagnostics Panel:** Made `X skipped` in `#stmt-dup-note` a clickable link opening an inline diagnostics box (`#stmt-debug-box`) showing detected column X-coordinates, learned clusters, row order (`asc/desc`), up to 10 sample skipped rows with exact reasons, and a **`Copy Debug`** button (uses `AndroidBridge.shareText` or clipboard). Also displays an amber warning banner whenever `0 debits` and `> 5 skipped` rows occur.

## Offline Fingerprint / Biometric Lock ("PIN or Fingerprint")
- **Android Native Bridge (`AndroidManifest.xml`, `MainActivity.java`):**
  - Added `USE_BIOMETRIC` and `USE_FINGERPRINT` permissions.
  - Because this project uses a lean zero-Gradle pure SDK build (`MainActivity extends Activity`), integrated the official built-in Android platform **`android.hardware.biometric.BiometricPrompt`** (API 28+) / **`BiometricManager`** (API 29+) with `BIOMETRIC_STRONG | BIOMETRIC_WEAK` and `"Use PIN"` negative button (no external Gradle/AndroidX bloat).
  - Exposed `isBiometricAvailable()` (`'available' | 'none_enrolled' | 'unavailable'`) and `promptBiometric(title, subtitle)` on `window.AndroidBridge`, reporting safely via `JSONObject.quote(...)` to `window.onBiometricResult(success, errMsg)`.
  - Guarded `onPause()` with `biometricActive` so the system biometric dialog does not trigger background re-locking.
- **App Lock UI & State (`index.html`):**
  - Extended `loadAppLockCfg()` / `saveAppLockCfg()` with `biometricEnabled` (default `false`; disabling App Lock PIN also resets `biometricEnabled = false`; changing PIN preserves it).
  - Added **Settings → Fingerprint Unlock** row (`#lock-bio-row`) with dynamic hardware/enrollment status; toggling ON triggers a live fingerprint confirmation prompt before persisting.
  - Added sleek `"or"` divider + glossy **`Use Fingerprint`** pill button (`#lock-bio-btn`) below `.lock-pad` on `#app-lock-overlay`, dynamic `#lock-sub-msg` (`Use fingerprint or enter your 4-digit PIN`), single auto-prompt (~220 ms) on lock open (`autoBioTriggered` guard), and a `1200ms` post-prompt cooldown (`bioCooldownUntil`) preventing pause/resume re-lock loops.
  - Removed the `"Lock App Now"` (`Test PIN screen immediately`) row from Settings (`#lock-now-row` / `#lock-now-btn`).
  - Kept `<head>` early lock check intact and 100% offline with zero WebAuthn dependency.

