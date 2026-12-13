# AGENTS.md

Guidance for AI agents and contributors working on this repository.

## Ground rules

- **HTML and CSS only.** Add minimal vanilla JavaScript only when a feature
  truly cannot be built with HTML and CSS alone.
- **No build step.** No bundlers, preprocessors, package managers, frameworks,
  or compilation. Do not add a `package.json`, lockfile, or CI build pipeline.
- **Placeholder content only.** Never add real names, email addresses, phone
  numbers, addresses, usernames, or identifying photos. Use clearly fictional
  sample content that a user is expected to replace.
- **Third-party cat sprites.** The sheets are third-party art: the black pack by
  Aichan_owo and the white pack by Last Tick. Keep `assets/images/cats/` in
  `.gitignore`, never commit the sheets, and do not open or edit the files.
- **Keep the page responsive and accessible.** Preserve the mobile-first
  layout, semantic landmarks, focus styles, and text contrast.
- **Do not commit or push unless the user explicitly asks.** Leave changes in
  the working tree for review, and do not add files, tooling, or structure
  beyond what the task requires.
- **Never remove or shorten the sprite credits (README 'Credits' section and
  the footer line) during cleanup or refactoring.**
