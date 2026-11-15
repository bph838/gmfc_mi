# gmfc_mi

Management information for Gordano Model Flying Club members. Runs locally in a browser.

## Running

Requires Node.js 18+ (no packages to install).

```
npm start
```

Then open http://127.0.0.1:3000.

| Command           | What it does                                                        |
| ----------------- | ------------------------------------------------------------------- |
| `npm start`       | Start the app at http://127.0.0.1:3000                              |
| `npm run open`    | Start the app and open it in your browser                           |
| `npm run dev`     | Start the app and restart it automatically when `server.js` changes |
| `npm run check`   | Syntax-check the Node scripts                                       |

To use a different port: `$env:PORT=8080; npm start` (PowerShell).

Open the app, then drag the membership export (`.csv`) onto the page or press **Choose CSV
file**. The file is read in the browser only: it is not uploaded, saved or sent anywhere, so
it needs to be loaded again after a page refresh.

Files that aren't CSVs, or CSVs missing the columns the reports use (First name, Last name,
Date of birth, Email, Membership, Membership state, Member since, Expires on), are rejected
with a message saying why. The server only listens on localhost.

## Structure

- `server.js` – tiny local server: serves `public/` (it never reads member data)
- `public/js/csv.js` – CSV parser
- `public/js/data.js` – reads and validates the chosen CSV (`REQUIRED_COLUMNS`), shared helpers (e.g. `countBy`)
- `public/js/views.js` – the report views; add a new view object to the `views` array to add a tab
- `public/js/app.js` – navigation and rendering
