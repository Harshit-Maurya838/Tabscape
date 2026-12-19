# Contributing to Tabscape

Thanks for wanting to help. Contributions of every size are welcome: a bug report, a typo fix, a new widget, a wallpaper, or a whole new idea.

## Getting set up

There's no build step and nothing to install.

1. **Fork** the repository and clone your fork.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the cloned folder (the one with `manifest.json` in it).
3. **Create a branch:** `git checkout -b my-change`
4. Edit a file, press **↻ reload** on Tabscape's card, and open a new tab to see it.

Run the tests with Node 20 or newer:

```sh
node --test tests/*.mjs
```

## Where things live

| Path | What it is |
| --- | --- |
| `newtab.html`, `styles.css` | The new tab page and all of its styles |
| `js/app.js` | Boot, settings, dock, wallpapers, clock and modes |
| `js/widgets.js`, `js/widgets-more.js`, `js/team-widgets.js` | The widget layer and every widget type |
| `js/search.js` | The search bar, engines and `!` shortcuts |
| `js/background.js` | The service worker (Gmail accounts, Pomodoro site blocking) |
| `js/notes.js` | The Notes app |
| `engine.html`, `js/engine.js` | The 3D Wallpaper Engine |
| `js/updates.js`, `js/updater.js` | Update check and one-click update |
| `tests/` | Node tests (left out of release zips) |

### Adding a widget

Add an entry to `WIDGET_TYPES`. The comment at the top of `js/widgets.js` lists every field (`name`, `description`, `icon`, `create`, `mount`, `sizes`, `settings`, `chips`). The GitHub widget in `js/widgets-more.js` is a good small example of fetching data, caching it and drawing it. New widgets show up in the **+ → Widgets** sheet on their own.

## What keeps Tabscape feeling like itself

- **Keep it calm.** New things are quiet by default and stay out of the way until needed. Nothing blinks or asks for attention.
- **Keep it private.** No analytics, no accounts, no servers. Data stays in `chrome.storage` or IndexedDB. Network requests happen only for what the person uses, and tokens stay out of backups.
- **Keep it light.** Plain JavaScript modules, no frameworks, no build tools, no new dependencies.
- **Respect reduced motion.** Skip animations when `prefers-reduced-motion` is on (see `reducedMotion()` in `js/motion.js`).
- **Keep saved data safe.** Don't rename storage keys or database names: people would lose their setup. If data has to change shape, read the old shape too.
- **Explain permissions.** A new permission needs a line in the README's permissions table, saying why in plain words.

## Pull requests

- One change per pull request is easiest to review.
- Describe what changed and why, and link the issue if there is one.
- For anything visual, add a screenshot or a short clip.
- Make sure `node --test tests/*.mjs` passes. GitHub runs it on every pull request too.
- Add a small test for new logic that can run without a browser (parsers, URL builders and so on).

## Reporting bugs and ideas

Use the [issue templates](https://github.com/Harshit-Maurya838/Tabscape/issues/new/choose). For bugs, the Tabscape version (Settings → About), your browser and the steps to reproduce help most.

## Releasing (maintainers)

1. Raise `"version"` in `manifest.json`, e.g. `1.1.0`, and merge it.
2. Write the release description in a file (Markdown works), tag that commit with the same version and push the tag:

   ```sh
   git tag -a v1.1.0 -F release-notes.md --cleanup=verbatim   # keeps "## headings"
   git push origin v1.1.0
   ```

   The tag's message becomes the top of the release description, and GitHub's list of merged pull requests is added below it. Don't commit `release-notes.md`.

3. The **Release** workflow runs the tests, checks that the tag matches `manifest.json`, builds `Tabscape.zip` (a `Tabscape/` folder, without `tests/` and `.github/`) and publishes the GitHub release with generated notes. Installed copies see the update within a day.

By contributing you agree that your work is released under the [MIT License](../LICENSE).
