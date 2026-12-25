# LBRL · Laid Back Racing League website

Race Hard. Win Easy. The league site reads standings, results and the schedule live from the league Google Sheet ("LBRL Season 2 Tracker"), so there's nothing to update here when a race is saved. Sister site: the [GML Madden league](https://grdrn.github.io/madden-league/).

- **Settings:** `config.js` (sheet link, tab numbers, series, teams and logos).
- **Live data:** the browser reads the sheet's gviz CSV by tab number (gid): Rosters 2, Results 4, Schedule 3, Teams 6, Awards & History 8. Tabs can be renamed; the numbers never change. The sheet must be shared as "Anyone with the link: Viewer".
- **Backup:** `data/fallback.json` is used only if the sheet can't be reached (the site shows a notice).
- **Stories:** add a Markdown file to `articles/` and list it in `data/articles.json`. The newest story is the home page feature; its `image` (in `assets/news/`, 16:9 JPG) is the big photo. Stories without an image get a checkered-flag cover.
- **History:** reads the sheet's Awards & History tab (Season, Series, Award, Winner, Team, Notes). Point `history` in `config.js` at a separate archive sheet later if wanted.
- **Games:** they moved to [their own site](https://grdrn.github.io/Games/) (repository GRDRN/Games). The Games tab links there, and each page in `games/` only sends old links on. The other files in those folders are the old copies: nothing uses them, so update games in GRDRN/Games.
- **Logos:** `assets/logos/`. Team names in `config.js` must match the sheet's Team column.
- **Sister banner:** the black "League Hub" strip at the top is the same on both sites, plus a Games link here.

## Cache busting
After changing app.js, style.css or config.js, bump the `?v=` number on their tags in index.html so visitors' browsers load the new copy.
