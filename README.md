# KaasuFlow

KaasuFlow is a mobile-first personal finance tracker for recording income and
expenses, organizing money by wallet, and monitoring budgets and spending
categories.

The project is a self-contained static web app served directly from
`index.html`. It also includes an Android APK for installing the app locally.

## Features

- Track income and expense transactions
- Organize transactions across wallets
- Set monthly overall, wallet, and category budgets
- View monthly statistics and spending charts
- Search transactions and filter spending
- Add custom categories and themes
- Switch between INR and multiple other currencies
- Import bank statements for review before adding entries
- Export transactions as CSV or JSON
- Restore a JSON backup
- Store data privately in browser local storage
- Choose from five liquid-glass visual themes

## Run locally

Serve the repository with any static web server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

No build step or package installation is required.

## Android app

`KaasuFlow.apk` is included in the repository. Install it only from a trusted
copy, and review its permissions before use.

## Data storage

KaasuFlow stores application state in the browser's `localStorage` under
`kaasuflow_state_v2`. Data may be lost if browser storage is cleared or the
app is removed from its original origin.

Use **Settings > Backup** to export JSON or **Settings > Export CSV** to export
transactions. JSON backups can be restored from the Settings screen.

## Deployment

The project is compatible with GitHub Pages. A static hosting provider only
needs to serve `index.html` from the repository root.

## Repository structure

```text
index.html      Complete web application
styles.css      Liquid-glass themes and responsive layout
app.js          Application state, validation, and interactions
KaasuFlow.apk   Android application package
README.md       Project documentation
```

## Notes

- The app is primarily a client-side prototype.
- It does not synchronize data across devices or use a server/database.
- Financial data is limited to 5,000 transactions and stored only in this
  browser origin.
- JSON and statement imports are size-limited and normalized before use.
- Test JSON backups and CSV exports regularly before relying on the app for
  important financial records.
