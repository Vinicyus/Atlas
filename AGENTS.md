# Working on Atlas

Atlas is a personal geography practice app. Read README.md and the relevant docs before changing behavior.

- Implement requested changes end to end. Do not pause for exercises or milestone approvals. Ask only when a decision or missing input blocks meaningful progress.
- Explain material decisions and trade-offs concisely. Challenge choices when a simpler approach fits.
- Keep the product, architecture, roadmap and setup docs synchronized with changes.
- Never commit or push without explicit instruction.
- Use the project CLI through npm.cmd scripts on Windows. Keep Windows security policies intact.
- Keep strict TypeScript and Angular template checks, standalone components, routing, signals where useful and mobile-first SCSS.
- Keep game rules in pure TypeScript independent of SVG, storage and Angular. Organize by feature as needed and avoid speculative libraries or abstractions.
- Keep data local and preserve offline play. No accounts or backend unless explicitly requested.
- Test meaningful behavior. Run `npm.cmd run build` and `npm.cmd test -- --watch=false` for app changes. Check responsive UI at phone and desktop widths and test offline changes on the production preview. Report failures or skipped checks.
