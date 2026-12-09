# Copy Evolution

A drawing game about evolution. Each visitor copies a drawing by hand, and their copy becomes the next drawing someone else copies. A Select screen adds selection pressure, and a family tree shows every lineage.

## What's in here

- `public/index.html`: the page
- `netlify/functions/api.mjs`: the server part, which saves drawings, selections and settings in Netlify Blobs (Netlify's built-in storage)
- `netlify.toml` and `package.json`: tell Netlify how to build it

## Deploy it (all in the browser)

Drag-and-drop uploads only publish plain files and won't run the server part, so connect a GitHub repository instead:

1. On github.com, create a new repository (it can be private). Choose "uploading an existing file" and drag in everything from this folder, keeping the `public` and `netlify` folders as they are.
2. On Netlify: **Add new site → Import an existing project → GitHub**, then pick that repository. Leave the build settings as Netlify suggests and click **Deploy**.
3. Set your owner key: **Site configuration → Environment variables → Add a variable**. Name: `ADMIN_KEY`. Value: a long password only you know. Then go to **Deploys → Trigger deploy** so the site picks it up.

The seed lizard appears automatically the first time someone opens the site.

To change the site later, edit or re-upload the files in GitHub and Netlify redeploys on its own.

## Owner controls

Click **Owner sign-in** at the bottom of the page and enter your `ADMIN_KEY`. Your browser remembers it, and an **Owner** tab appears where you can:

- choose which traits are in the daily rotation (add, rename, pause or delete)
- see the trait schedule for the next week
- override today's trait
- change how many living copies are needed before selection opens (default 12)
- restore drawings that were reported, and revive smitten ones

As owner, clicking **Report** erases a drawing straight away.

## Limits

- Anyone can draw, select, smite and report. To slow down spam, each visitor (identified by a scrambled IP address) can submit one copy every 10 seconds and report one drawing every 10 seconds.
- "Your drawings" is remembered in each visitor's browser, so it won't carry over to another device.
- Each open page checks for new drawings every 30 seconds. Netlify's free plan has monthly limits on function calls, so watch your usage in Netlify if it gets popular.
