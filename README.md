# @gaialabs/blazer-baserom

GaiaLabs base ROM package for **Soul Blazer** (USA), with a database for **Soul Blader** (Japan).

This package supplies the game-specific database that [gaia-core](https://github.com/Azarem/gaia-core) needs to extract the ROM into assembly and asset files and to rebuild a ROM from them, plus the documentation of the ROM map. You need your own copy of the ROM. This repository does not include ROM images.

| | |
| --- | --- |
| ROM | `Soul Blazer (USA)`, 1,048,576 bytes, unheadered |
| Mapping | LoROM, 32 banks of `$8000` (file offset = bank × `$8000` + address − `$8000`) |
| Engine | `@gaialabs/core` (see `package.json` for the pinned version) |

## Usage

```sh
npm install
echo ROM_PATH=path/to/soul-blazer-usa.sfc > .env.local
npm run extract              # ROM -> extracted/ (assembly and assets)
npm run rebuild              # extracted/ (+ baserom/) -> rebuilt/, writes artifacts/
```

Without `ROM_PATH`, `extract` reads `./rebuilt/Soul Blazer (USA).sfc`. `npm run extract:lt` adds `; {n}` line-tracking tags to the assembly.

`rebuild` prints the ROM path, its SHA-1, size, build mode and header checksum. The rebuild relocates blocks, so the rebuilt ROM is not byte-identical to the original; an unchanged extract must reproduce the SHA-1 in `artifacts/crc.json`.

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
| `npm run merge` | Apply notes and comments (`notes/`); `merge -- --check` validates them |
| `npm run names` | Apply label renames (`us/names/`); `names -- --check` validates them |
| `npm run blocks` | Apply a block layout spec (split, move, regroup) |
| `npm run build` | Build the package (`dist/`) with tsdown |
| `npm run type-check` | `tsc --noEmit` |

Notes and comments are changed only with `npm run merge`, names only with `npm run names` (see `gaia-core/docs/notes-and-comments.md`).

## Layout

| Path | Content |
| --- | --- |
| `us/`, `jp/` | Database JSON (config, files, blocks, groups, structs, string types, COP definitions, overrides, labels, mnemonics) |
| `notes/` | Block notes, part notes and comments by bank, emitted into the extracted assembly |
| `baserom/` | Patches and assets layered over `extracted/` on every rebuild (empty: the base build has no patches) |
| `src/` | `db` / `jp` modules, `extract` / `rebuild` and the CLI (`src/index.ts`) |
| `docs/` | ROM documentation: start at [docs/README.md](docs/README.md) |
| `plans/` | Work records of the mapping and documentation passes |
| `extracted/` | The committed extract (binary assets are not committed) |
| `artifacts/` | Build artifacts of the last rebuild |

From code, the package exports `db`, `jp`, `extract(romPath, outPath)` and `rebuild(inPath, outPath, baseRomPath, modulePaths?, options?, settings?)`.
