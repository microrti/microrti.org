# microrti.org

The site of [MicroRTI](https://github.com/microrti/microrti), served at https://microrti.org. It is built
with [Hugo](https://gohugo.io) and the [Hugo Book](https://github.com/alex-shpak/hugo-book) theme, and
published on GitHub Pages.

- `content/_index.md`: the home page.
- `assets/video/` holds the two matching 16:9 cuts of *Why MicroRTI?* and their English captions.
  Keep their timings identical so `{{< film >}}` can switch between themes during playback.
  The play button uses the site colours. The player requests the selected MP4 on first play.
- `content/docs/`: the documentation section. Its pages are not written here: `_content.gotmpl` takes
  `README.md` and files of `docs/` from a checkout of microrti/microrti next to this repository
  (`../microrti`, see the mounts in `hugo.toml`), and their relative links lead to the matching page or
  to the file on GitHub.
- `static/`: files served as they are (logo, icons, `robots.txt`).
- `layouts/`, `assets/styles/custom.css`, `assets/search-data.json`, `i18n/en.yaml`: what this site changes
  in the theme. `search-data.json` replaces the theme's search index (full titles, menu titles indexed) and
  `i18n/en.yaml` sets the fuzziness of the search.
- `assets/screenshots/`: the screenshots, each one in light and in dark; a page shows the one of the
  reader's theme with `{{< screenshot name="held-back" alt="..." >}}`.
- `themes/hugo-book`: the theme, a git submodule pinned to a release tag.

## Publishing

`.github/workflows/pages.yml` builds the site and deploys it to GitHub Pages on every push to `main`. It
takes the documentation from the latest release of microrti/microrti, and starts the server of that release
to get the OpenAPI document of its administration API (`/docs/reference/admin-api/openapi.json`, which a
local build does not have); it also runs once a day, to pick up
a new release, and can be started by hand (Actions, "Site", "Run workflow") with another tag or branch.

Before it deploys, `.github/check-site.py` checks the pages that were built, and stops on one that Hugo
declares an article or gives a date, or that has no title of its own or no description. The dates of the
pages are in `sitemap.xml` only.

## Working on the site

```sh
git clone --recurse-submodules git@github.com:microrti/microrti.org.git
git clone git@github.com:microrti/microrti.git      # next to it: the documentation pages come from it
cd microrti.org
hugo server                                          # http://localhost:1313/, rebuilt on every change
```

Hugo 0.158 or later is needed (the workflow uses 0.171.0). Locally the documentation pages come from
whatever `../microrti` has checked out, and their links to GitHub point at `main`.

To move to a new release of the theme: `git -C themes/hugo-book fetch --tags`, `git -C themes/hugo-book
checkout vX.Y.Z`, then commit `themes/hugo-book`. `layouts/_markup/render-link.html` replaces the
theme's own link hook, and `assets/search-data.json` its search index; compare them with the theme's
after an update.

The site content is under the Apache License, Version 2.0, like MicroRTI. The theme is under the MIT
licence (`themes/hugo-book/LICENSE`). The soundtrack of *Why MicroRTI?* includes “B2B” by Positive_Sound.
The music remains under its own licence and is excluded from the site's Apache licence.
