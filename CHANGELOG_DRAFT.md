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
