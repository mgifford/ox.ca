# Mike Gifford Personal Site | [ox.ca](https://ox.ca)

This is the source code for [Mike Gifford](https://ox.ca)'s personal website. It's built with [Jekyll](https://jekyllrb.com/) and hosted on GitHub Pages.

---

## 🚀 Running Locally

You'll need Ruby and Bundler. Then run:

```bash
# Install dependencies
bundle install

# (Optional) Initialize git submodules for presentation features like live captioning
git submodule update --init --recursive

# Start the Jekyll server
bundle exec jekyll serve --source .
```

Then open localhost:4000 in your browser once the server starts (local dev only; not reachable in CI).

---

## 🔍 Project Structure

- `index.md` — Main content file
- `_layouts/default.html` — HTML skeleton for rendering
- `assets/css/style.scss` — Custom site styles
- `assets/js/theme-toggle.js` — Display preference state (System, Light, Dark)
- `media/` — Static media assets (e.g., photos)
- `presentations/` — Slide decks and presentation tools
- `presentations/whisper.cpp/` — Git submodule for live captioning (optional)

---

## ⚙️ Development Notes

- Compatible with GitHub Pages
- Uses `jekyll-theme-minimal` as the base
- Supports System, Light, and Dark display preferences, with a resettable choice saved in the browser
- Customizations live in `style.scss` and `_config.yml`
- After `bundle exec jekyll build`, run `npm run qa:seo` to check titles, descriptions, canonicals, JSON-LD, and the sitemap
- Accessibility regression checks are in [AGENTS.md](AGENTS.md); the rationale and evidence are in [.github/A11Y-PERSONALIZATION-REVIEW.md](.github/A11Y-PERSONALIZATION-REVIEW.md)

---

## 📄 License

This site is licensed under the [GNU AGPLv3](LICENSE).

