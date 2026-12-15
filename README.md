# Portfolio Template

A single-page portfolio template for presenting who you are, the projects you
have built, and your resume. It is plain HTML and CSS with a small optional
script for the decorative cats, needs no build step, and is ready to publish on
GitHub Pages.

- `index.html` — the whole page; the content to change is marked with `EDIT`
  comments.
- `css/style.css` — all styles, driven by CSS custom properties.
- `js/cat.js` — optional decorative cats; the page works without it.
- `.nojekyll` — keeps GitHub Pages from running Jekyll.
- `LICENSE` — MIT.

## Customize

Open `index.html` and replace the sample content. The `EDIT` comments mark the
parts meant to change:

- **Hero** — the name, the introduction, and the GitHub and LinkedIn links.
- **Projects** — one `<a class="project">` per card; change the link, title,
  description, and technology line. More than three cards become a horizontal
  carousel. For a project with no public link yet, use
  `<div class="project project--static">` instead of the `<a>` so the card does
  not look or behave like a link.
- **Resume** — the experience entries and certifications inside the single
  resume card.
- **Footer** — the copyright name and the template link.
- **Background** — the page uses a CSS gradient and no photos. To use your own
  image, add it (for example `assets/background.jpg`) and set it on `body` in
  `css/style.css`, keeping the `--overlay` layer for contrast.

The colors are CSS custom properties at the top of `css/style.css`. Change the
raw palette once and the semantic tokens follow:

| Variable       | Value     | Role                     |
| -------------- | --------- | ------------------------ |
| `--sky-indigo` | `#5e558a` | Deep sky, primary button |
| `--sky-purple` | `#9d6c9b` | Upper gradient           |
| `--sky-rose`   | `#d87890` | Mid gradient             |
| `--sky-coral`  | `#f09078` | Lower gradient           |
| `--sky-peach`  | `#ff9781` | Glow near the horizon    |
| `--sky-cream`  | `#fdf4f2` | Light panels and text    |

Recheck contrast after changing colors: body text should stay at or above 4.5:1
(WCAG AA).

## Preview locally

Open `index.html` in any browser. No installer, Node.js, or command line is
needed.

## Publish with GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then the
   `main` branch and the `/ (root)` folder.
4. Save. The site appears at
   `https://your-username.github.io/repository-name/` after a minute or two.

Every path is relative, so the site works from any repository name or subpath.

## Cat sprites (optional)

The cats use two third-party packs: `black/` by Aichan_owo and `white/` by Last
Tick. The sheets are not included; download them from the links under
[Credits](#credits) and keep their original file names. If a sheet is missing,
the cats that use it stay hidden and the page works as usual.

<!-- Required attribution, do not remove during cleanup. -->
## Credits

The optional cat sprites are third-party art from two packs. The sheets are not
included in this repository; download them from the links below and follow each
pack's license.

- **`assets/images/cats/black/`** — [Little Black Cat Pixel Art Asset
  Pack](https://aichan-owo.itch.io/little-black-cat-pixel-art-asset-pack) by
  **Aichan_owo**.
- **`assets/images/cats/white/`** — [Animated Pixel Kittens / Cats
  32x32](https://last-tick.itch.io/animated-pixel-kittens-cats-32x32) by
  **Last Tick**.

Everything else in this template is plain HTML and CSS.

## License

Released under the [MIT License](LICENSE).
