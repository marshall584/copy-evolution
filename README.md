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

- start over: archive the current population and begin again from a fresh seed (old runs stay viewable from the family tree's run menu)
- create classrooms (see below)

As owner, clicking **Report** erases a drawing straight away, and a **Smite this line** button appears when you click a drawing in the family tree.

## Flipbook

In the family tree, click any drawing, then **Play as flipbook** to watch its whole lineage evolve from the seed, one generation at a time. You can pause, step back and forward, change the speed, and show the previous generation faintly underneath. **Save as video** downloads it as an .mp4 (or .webm in some browsers).

## Classrooms

In the Owner tab, type a class name and click **Create classroom**. You get:

- a **student link**, like `your-site.netlify.app/?class=ms-rivera-3rd-period-x7k2`
- a **teacher key**, shown only once (you can make a new one at any time)

Send both to the teacher. Their class gets its own population, starting from the seed lizard, that nobody else can see from the public site. The teacher opens the link, clicks **Teacher sign-in** at the bottom, enters the key, and gets the same controls you have, for that class only. Spam limits are off inside classrooms, because a whole school often shares one internet address.

Deleting a classroom makes its link and key stop working.

## Limits

- On the public site, anyone can draw, select, smite and report. To slow down spam, each visitor (identified by a scrambled IP address) can submit one copy every 10 seconds and report one drawing every 10 seconds.
- "Your drawings" is remembered in each visitor's browser, so it won't carry over to another device.
- Each open page checks for new drawings every 30 seconds. Netlify's free plan has monthly limits on function calls, so watch your usage in Netlify if it gets popular.
