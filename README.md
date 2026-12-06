# Wedding Planner

A simple wedding planner that works on your Pixel 10 Pro, even without internet.
It has these sections: Overview, Guests (RSVPs, meals, travel), Budget, Vendors,
To-do, Schedule, and Notes (inspiration, travel, website and registry links).
It supports light and dark mode.

## Part 1: Put the app online (one time, on a computer)

You need this online step once. After that the app runs on your phone offline.

1. Go to https://github.com and sign in.
2. Click the **+** at the top right, then **New repository**.
3. Name it `wedding-planner`. Set it to **Private**. Click **Create repository**.
4. On the new repository page, click **uploading an existing file**.
5. Drag in all the files from this folder: `index.html`, `app.js`, `styles.css`,
   `sw.js`, `manifest.json`, `icon.svg`, and `README.md`. Click **Commit changes**.
6. Go to **Settings**, then **Pages** (left menu). Under **Build and deployment**,
   set **Source** to **Deploy from a branch**. Set the branch to **main** and the
   folder to **/ (root)**. Click **Save**.
7. Wait about a minute, then refresh the Pages screen. It shows your address,
   something like `https://YOUR-USERNAME.github.io/wedding-planner/`. Copy it.

Private repositories can use GitHub Pages only on paid plans, and you have one. If
the Pages option is missing, make the repository public instead. The app data stays
on your phone either way. Nothing you type is uploaded to GitHub.

## Part 2: Install on your Pixel 10 Pro

1. Open the address from Part 1 in **Chrome** on your Pixel.
2. Tap the **⋮** menu (top right), then **Install app** or **Add to Home screen**.
3. The Wedding Planner icon appears on your home screen. Open it from there.
4. Open it once while online so it can save itself for offline use. After that it
   works without internet.

## Using it

- **Add things:** Tap the pink **+ Add ...** button. Then fill in the fields. Changes
  save automatically as you type or tap away.
- **Delete:** Tap **Delete** on any card.
- **Theme:** Tap **Theme** at the top to switch between Auto, Light and Dark.
- **Budget cap:** In Budget, type the amount in the **Budget cap** column. Leave it
  blank for the 23 Feb Delhi reception until you decide.
- **RSVPs:** In Guests, pick Pending, Coming or Not coming for each event. The
  headcount table at the top updates as you go.

## Important: your data lives on one phone

- The data is stored only in Chrome on that phone. It is not shared with another
  phone or a computer automatically.
- You and your partner can both use it on the **same phone**. If your partner needs
  it on their own phone, export a backup and import it there. Import replaces the
  data on the phone you import into.
- **Back up regularly:** tap **Backup**, then **Export backup**. Save the file to
  Google Drive or email it to yourself. Do this before you change phones, clear
  Chrome data, or uninstall the app.

## Updating the app later

If the files change, upload the new versions to the same GitHub repository, replacing
the old ones (**Add file > Upload files**). Your data is kept on the phone.
