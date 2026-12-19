# Project tools

Codex uses the parent AGENTS.md to route work. This machine already provides design-taste-frontend and impeccable under ~/.agents/skills. The local install lives in .agents/skills. We keep vendor packages outside Git to avoid shipping them in the app.

The lock file lists each GitHub repository, revision and skill directory. Run ./scripts/restore-skills.ps1 from the product root to restore missing packages on a machine with the Codex skill installer, Git, Node and the project's Python environment. Existing skills are skipped. The Understand Anything workspace sits under .agents/runtime and runs only for code mapping. No global hooks are required.

The user-supplied UI-UX-Pro-Max URL returned 404. We used nextlevelbuilder/ui-ux-pro-max-skill. Humanizer's packaged alias was missing from the source archive, so we installed its root SKILL.md. Google Labs provides a format specification. The local design-md skill applies it to this product.

- Google Labs specification from google-labs-code/design.md at 326ec860e51fce0241ce4d750df0fe880a374759, docs/spec.md.
- VoltAgent/awesome-design-md at f263c872e7ca1d41581cfee762df0017ce9018cc, design-md/{oura,linear.app,nike}/DESIGN.md. These are independent analyses.
- License notices are in licenses/. The Unslop distribution includes its MIT notice in the skill folder.
