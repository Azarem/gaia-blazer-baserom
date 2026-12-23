# Working in gaia-blazer-baserom

Rules for AI agents (and people) mapping Soul Blazer here. Read these first, then:

1. `node_modules/@gaialabs/analysis/AGENTS.md`: the mapping tools (`audit`, `names`, `merge`, `blocks`), their rules, the gate and every spec format. `npx gaia-analysis help <command>` prints one section.
2. `plans/mapping/mapping-action-plan.md`: where the mapping stands and the next steps.
3. `gaia-core/docs/rom-mapping/`: the ROM mapping guide (method per phase). Where it describes the old per-project tools in `src/`, the gaia-analysis guide wins.

## Rules

- Names, notes, comments and the block structure change only through `npm run names`, `npm run merge` and `npm run blocks`, always with `--dry-run` first. Never write a script or edit `us/names/`, `notes/` or `us/blocks.json` by hand for something these commands do. If a command cannot do what is needed, stop and describe the missing feature: the tools live in the `gaia-analysis` repository and change only with the owner's yes.
- Run the gate after each step: `npm run extract:lt`, `npm test` (byte-exact, must pass), `npm run rebuild` (must build; its SHA-1 may differ from the original, compare it with earlier normal rebuilds), `npm run merge -- --check`, `npm run names -- --check`. Names and notes never change either SHA-1.
- Two builds: the byte-exact test pins everything at its original place; the normal build drops filler and may move blocks. Organize `us/blocks.json` for the normal build and for people reading it: a block may group parts from anywhere in the ROM. Keep the test passing; never set `pinnedLayout` in `us/config.json` to pass it.
- Never compare bytes or locations of the original ROM with a rebuilt ROM, except through the byte-exact test (`npm test`). The rebuilt ROM may place data elsewhere: use `artifacts/file-layout.json` and `artifacts/master-lookup.json` for rebuilt locations.
- Scripts are Node only, no Python. Scratch work goes outside the repository.
- Never invent game facts. Use the ROM's own text, the manual or a cited source (`docs/walkthrough/`, with a citation, never copied prose); otherwise a neutral id and an open question.
- No change to `@gaialabs/core` or `@gaialabs/analysis` without the owner's explicit yes.
- Agents never commit or push. ROM images, saves and `.env.local` are never committed.
