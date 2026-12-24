# @gaialabs/blazer-baserom

GaiaLabs base ROM package for **Soul Blazer** (USA), with a database for **Soul Blader** (Japan).

This package supplies the game-specific database that [gaia-core](https://github.com/Azarem/gaia-core) needs to extract the ROM into assembly and asset files and to rebuild a ROM from them, plus the documentation of the ROM map. You need your own copy of the ROM. This repository does not include ROM images.

| | |
| --- | --- |
| ROM | `Soul Blazer (USA)`, 1,048,576 bytes, unheadered |
| Mapping | LoROM, 32 banks of `$8000` (file offset = bank × `$8000` + address − `$8000`) |
| Engine | `@gaialabs/core` (see `package.json` for the pinned version) |

Questions, ideas or bug reports? Join the [GaiaLabs Discord](https://discord.com/invite/TbeN7YA2F7).

## Usage

```sh
npm install
echo ROM_PATH=path/to/soul-blazer-usa.sfc > .env.local
npm run extract              # ROM -> extracted/ (assembly and assets)
npm run rebuild              # extracted/ (+ baserom/) -> rebuilt/, writes artifacts/
npm test                     # pinned rebuild of extracted/ alone, compared with the original ROM
```

Without `ROM_PATH`, `extract` reads `./rebuilt/Soul Blazer (USA).sfc`. `npm run extract:lt` adds `; {n}` line-tracking tags to the assembly.

`rebuild` prints the ROM path, its SHA-1, size, build mode and header checksum. It lays the ROM out freely (no `pinnedLayout`), so blocks can be grouped by what they do; `artifacts/crc.json` records its SHA-1.

`npm test` checks the extract against the original ROM (`ROM_PATH`, or `./rebuilt/Soul Blazer (USA).sfc`). It rebuilds `extracted/` alone, without `baserom/` patches or modules, to `rebuilt/pinned-test.smc` with `pinnedLayout` on, and fails unless the result is **byte-identical** (SHA-1 `f2832eb02547c39cae3bdaab5c2a53e4f8b31810`):

- `pinnedLayout`: every file and block that keeps its size keeps its place; what changed size is packed into the space left. A block that groups parts from several places in the ROM is placed run by run, each run of adjacent parts at its original place.
- `keepPacked`: extraction writes each QuintetLZ asset twice, unpacked (`.bin`, `.map`, `.set`, `.spm`) and as the ROM stores it (`.packed`). The rebuild writes the original packed bytes back while the unpacked file is unchanged, and packs only assets you edited. The gaia-core packer does not reproduce Quintet's packer byte for byte, so an edited asset changes size and moves.
- The unmapped space at the end of banks is declared as `filler_*` files (`us/files.json`, group `system/filler`) of type `Filler` (`.fill`). The type is `pinnedOnly`, so a rebuild without `pinnedLayout` leaves the filler out.

Rebuild options (after `npm run rebuild --`):

| Option | Effect |
| --- | --- |
| `--out=<file>` | Output ROM (default `./rebuilt/GaiaLabs-Blazer.smc`, or `./rebuilt/$ROM_NAME.smc`) |
| `--artifacts-dir=<dir>` | Folder for the artifacts (default `./artifacts`) |
| `--mode=<tagged\|plain>` | Mode written to `crc.json` (default: read from `extracted/.extract-state.json`) |

### Artifacts

`npm run rebuild` passes `--artifacts` and writes, like the other GaiaLabs base ROM packages:

| File | Content |
| --- | --- |
| `artifacts/crc.json` | Header checksum, CRC-32, total file size, build mode and SHA-1 of the rebuilt ROM |
| `artifacts/file-layout.json` | Rebuilt-ROM offset of every file, in ROM order |
| `artifacts/master-lookup.json` | Rebuilt-ROM offset of every label |

Commit the artifacts with any change that moves code: a diff of `crc.json` shows whether a change altered the ROM.

## Other commands

| Script | Purpose |
| --- | --- |
| `npm run extract-jp` | Extract the Japanese ROM (`ROM_PATH_JP`) to `extracted-jp/` |
| `npm run audit` | Coverage, references between files, findings (read-only) |
| `npm run merge` | Apply notes and comments (`notes/`); `merge -- --check` validates them |
| `npm run names` | Apply label renames (`us/names/`); `names -- --check` validates them |
| `npm run blocks` | Apply a block layout spec (group, cut, retype, rename) |
| `npm run build` | Build the package (`dist/`) with tsdown |
| `npm run type-check` | `tsc --noEmit` |

`audit`, `merge`, `names` and `blocks` are the `gaia-analysis` command of `@gaialabs/analysis`, set up in `gaia.config.ts`. Until it is on npm, `package.json` links it as `file:../gaia-analysis`: clone and build [gaia-analysis](https://github.com/Azarem/gaia-analysis) next to this repository, then run `npm install` here. `npx gaia-analysis help <command>` prints the options and the spec format. Notes, comments, names and blocks are changed only with these commands; the rules for AI agents are in [AGENTS.md](AGENTS.md).

## Layout

| Path | Content |
| --- | --- |
| `us/`, `jp/` | Database JSON (config, files, blocks, groups, structs, string types, COP definitions, overrides, labels, mnemonics) |
| `notes/` | Block notes, part notes and comments by bank, emitted into the extracted assembly |
| `baserom/` | Patches and assets layered over `extracted/` on every rebuild (empty: the base build has no patches) |
| `src/` | `db` / `jp` modules, `extract` / `rebuild` and the CLI (`src/index.ts`) |
| `docs/` | ROM documentation: start at [docs/README.md](docs/README.md) |
| `plans/` | Work records of the mapping and documentation passes |
| `extracted/` | The committed extract (binary assets, packed or not, and the filler are not committed) |
| `artifacts/` | Build artifacts of the last rebuild |

From code, the package exports `db`, `jp`, `extract(romPath, outPath)` and `rebuild(inPath, outPath, baseRomPath, modulePaths?, options?, settings?)`.

## License

Licensed under the GNU General Public License, version 3 or (at your option) any later version (`GPL-3.0-or-later`); see [LICENSE](LICENSE).

Game data, and disassembly derived from the ROMs, belong to their respective rights holders and are not covered by this license.
