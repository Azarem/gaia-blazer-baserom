import { fileURLToPath } from 'url';
import { dirname, join, resolve } from 'path';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { createHash } from 'crypto';
import { DbBlock, DbFile, DbGroup, DbStringType, DbStruct, CopDef, DbFileType, saveFileAsText, RomProcessingConstants, crc32_buffer } from '@gaialabs/core';
import { DbRootUtils } from '@gaialabs/core';
import type { DbAddressingMode, DbConfig, DbGameRomModule } from '@gaialabs/core';
import { snes } from '@gaialabs/core';
import { merge } from './merge.ts';
import { mergeCheckCli, pruneNotes } from './merge-check.ts';
import { applyNames, checkNames } from './names-merge.ts';
import { assertExtractComplete, extractWithSweep, readExtractState } from './extract-state.ts';
import { runAudit } from './audit.ts';
import { applyBlocks } from './blocks-edit.ts';

const __pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

import config from '../us/config.json' with { type: 'json' };
import blocks from '../us/blocks.json' with { type: 'json' };
import copdef from '../us/copdef.json' with { type: 'json' };
import files from '../us/files.json' with { type: 'json' };
import groups from '../us/groups.json' with { type: 'json' };
import labels from '../us/labels.json' with { type: 'json' };
import mnemonics from '../us/mnemonics.json' with { type: 'json' };
import overrides from '../us/overrides.json' with { type: 'json' };
import rewrites from '../us/rewrites.json' with { type: 'json' };
import strings from '../us/stringTypes.json' with { type: 'json' };
import structs from '../us/structs.json' with { type: 'json' };
import transforms from '../us/transforms.json' with { type: 'json' };
import fileTypes from '../us/fileTypes.json' with { type: 'json' };
import types from '../us/types.json' with { type: 'json' };
import { names } from './names.ts';

import configJP from '../jp/config.json' with { type: 'json' };
import blocksJP from '../jp/blocks.json' with { type: 'json' };
import copdefJP from '../jp/copdef.json' with { type: 'json' };
import filesJP from '../jp/files.json' with { type: 'json' };
import groupsJP from '../jp/groups.json' with { type: 'json' };
import labelsJP from '../jp/labels.json' with { type: 'json' };
import mnemonicsJP from '../jp/mnemonics.json' with { type: 'json' };
import overridesJP from '../jp/overrides.json' with { type: 'json' };
import rewritesJP from '../jp/rewrites.json' with { type: 'json' };
import stringsJP from '../jp/stringTypes.json' with { type: 'json' };
import structsJP from '../jp/structs.json' with { type: 'json' };
import transformsJP from '../jp/transforms.json' with { type: 'json' };
import fileTypesJP from '../jp/fileTypes.json' with { type: 'json' };

function loadNotesDir(subdir: string): Record<string, string> {
    const dir = join(__pkgRoot, 'notes', subdir);
    if (!existsSync(dir)) return {};

    const merged: Record<string, string> = {};
    for (const file of readdirSync(dir)) {
        if (!file.endsWith('.json')) continue;
        const data = JSON.parse(readFileSync(join(dir, file), 'utf-8'));
        Object.assign(merged, data);
    }
    return merged;
}

const localNotes = {
    comments: loadNotesDir('comments'),
    blockNotes: loadNotesDir('blockNotes'),
    partNotes: loadNotesDir('partNotes')
};

export const db : DbGameRomModule = {
    mnemonics: { ...snes.vectors, ...mnemonics },
    overrides: overrides as unknown as Record<string, Record<string, number>>,
    rewrites,
    blocks: blocks as unknown as Record<string, Record<string, Partial<DbBlock>>>,
    copdef: copdef as unknown as Record<string, Partial<CopDef>>,
    files: files as unknown as Record<string, Record<string, Record<string, Partial<DbFile>>>>,
    groups: groups as unknown as Record<string, Partial<DbGroup>>,
    labels,
    strings: strings as unknown as Record<string, Partial<DbStringType>>,
    structs: structs as unknown as Record<string, DbStruct>,
    transforms,
    config: config as unknown as DbConfig,
    fileTypes: fileTypes as unknown as Record<string, Partial<DbFileType>>,
    addrModes: snes.addressingModes as unknown as Record<string, Partial<DbAddressingMode>>,
    headers: snes.headers,
    names,
    types,
    comments: localNotes.comments,
    blockNotes: localNotes.blockNotes,
    partNotes: localNotes.partNotes
};

export const jp : DbGameRomModule = {
    mnemonics: { ...snes.vectors, ...mnemonicsJP },
    overrides: overridesJP as unknown as Record<string, Record<string, number>>,
    rewrites: rewritesJP,
    blocks: blocksJP as unknown as Record<string, Record<string, Partial<DbBlock>>>,
    copdef: copdefJP as unknown as Record<string, Partial<CopDef>>,
    files: filesJP as unknown as Record<string, Record<string, Record<string, Partial<DbFile>>>>,
    groups: groupsJP as unknown as Record<string, Partial<DbGroup>>,
    labels: labelsJP,
    strings: stringsJP as unknown as Record<string, Partial<DbStringType>>,
    structs: structsJP as unknown as Record<string, DbStruct>,
    transforms: transformsJP,
    config: configJP as unknown as DbConfig,
    fileTypes: fileTypesJP as unknown as Record<string, Partial<DbFileType>>,
    addrModes: snes.addressingModes as unknown as Record<string, Partial<DbAddressingMode>>,
    headers: snes.headers
};

export async function extract(romPath: string, outPath: string, options?: string[]) {
    if (!romPath) romPath = process.env.ROM_PATH ?? './rebuilt/Soul Blazer (USA).sfc';
    if (!outPath) outPath = './extracted';

    const dbRoot = DbRootUtils.fromGameModule(db);

    const tagged = options?.includes('linetracking') ?? false;
    if (tagged) dbRoot.config.emitLineTracking = true;

    // No `rm -rf` of the output folder: every file is overwritten, files this run did not write are swept afterwards
    // and `.extract-state.json` tells `rebuild` whether the tree is complete (src/extract-state.ts).
    await extractWithSweep(outPath, tagged ? 'tagged' : 'plain', () => DbRootUtils.extractAllContent(dbRoot, romPath, outPath));
}

export async function extractJP(romPath: string, outPath: string) {
    if (!romPath) romPath = process.env.ROM_PATH_JP!;
    if (!outPath) outPath = './extracted-jp';

    const dbRoot = DbRootUtils.fromGameModule(jp);

    await extractWithSweep(outPath, 'plain', () => DbRootUtils.extractAllContent(dbRoot, romPath, outPath));
}

export interface RebuildSettings {
    /** Folder for file-layout.json / master-lookup.json / crc.json (default `./artifacts`). */
    artifactsDir?: string;
    /** Build mode written to crc.json: `tagged` (extract:lt) or `plain` (extract). Read from `.extract-state.json` when omitted. */
    mode?: string;
}

/** `tagged` or `plain` from the tree's `.extract-state.json` (written by `extract` / `extract:lt`), `unknown` when there is no marker. */
export function detectBuildMode(extractedPath: string): string {
    return readExtractState(extractedPath)?.mode ?? 'unknown';
}

export async function rebuild(inPath: string, outPath: string, baseRomPath: string, modulePaths?: string[], options?: string[], settings?: RebuildSettings) {
    if (!inPath) inPath = './extracted';
    if (!outPath) outPath = `./rebuilt/${process.env.ROM_NAME ?? 'GaiaLabs-Blazer'}.smc`;
    if (!baseRomPath) baseRomPath = join(__pkgRoot, 'baserom');

    assertExtractComplete(inPath, 'npm run extract');

    const moduleNames = modulePaths?.map(path => path.split('/').pop()!);

    const dbRoot = DbRootUtils.fromGameModule(db);

    const outData = await DbRootUtils.rebuildAllContent(dbRoot, [inPath, baseRomPath, ...(modulePaths || [])], outPath, moduleNames);

    const romSha1 = createHash('sha1').update(outData.romData).digest('hex');
    const mode = settings?.mode ?? detectBuildMode(inPath);
    console.log(`ROM: ${resolve(outPath)}`);
    console.log(`SHA-1: ${romSha1}`);
    console.log(`Size: ${outData.romData.length} bytes, mode: ${mode}, checksum: ${outData.header.checksum}`);

    if (options?.includes('artifacts')) {
        console.log('Generating artifacts...');
        const artifactPath = settings?.artifactsDir ?? './artifacts';
        let totalSize = 0;

        const fileLayoutArtifact = outData.files.filter((file) => file.size > 0).sort((a, b) => a.location - b.location).map((file) => {
            totalSize += file.size;
            return `  "${file.location.toString(16).toUpperCase().padStart(6, '0')}" : "${file.name}"`;
        });

        const fileLayoutArtifactText = `{${RomProcessingConstants.NEWLINE}${fileLayoutArtifact.join(',' + RomProcessingConstants.NEWLINE)}${RomProcessingConstants.NEWLINE}}`;
        await saveFileAsText(join(artifactPath, 'file-layout.json'), fileLayoutArtifactText);

        const masterArtifact = Object.entries(outData.masterLookup)
            .filter((entry) => !entry[0].match(/[!+-]$/))
            .sort((a, b) => a[1].location - b[1].location)
            .map((entry) => {
                return `  "${entry[0]}": "${entry[1].location.toString(16).toUpperCase().padStart(6, '0')}"`;
            });

        const masterArtifactText = `{${RomProcessingConstants.NEWLINE}${masterArtifact.join(',' + RomProcessingConstants.NEWLINE)}${RomProcessingConstants.NEWLINE}}`;
        await saveFileAsText(join(artifactPath, 'master-lookup.json'), masterArtifactText);

        const crc = crc32_buffer(outData.romData);
        const crcText = JSON.stringify({ checksum: outData.header.checksum, crc, totalSize, mode, sha1: romSha1 }, null, 2);
        await saveFileAsText(join(artifactPath, 'crc.json'), crcText);
    }
}

/**
 * Byte-exact test: rebuilds the extract alone, without the baserom patches or any module, with pinnedLayout on,
 * and compares the result with the original ROM. pinnedLayout keeps every file and block of unchanged size at its
 * original location; it is meant for this test only, the normal rebuild is not pinned.
 */
export async function testPinned(inPath?: string, romPath?: string, outPath?: string): Promise<boolean> {
    if (!inPath) inPath = './extracted';
    if (!romPath) romPath = process.env.ROM_PATH ?? './rebuilt/Soul Blazer (USA).sfc';
    if (!outPath) outPath = './rebuilt/pinned-test.smc';

    assertExtractComplete(inPath, 'npm run extract');
    if (!existsSync(romPath)) throw new Error(`Original ROM not found: ${romPath} (set ROM_PATH in .env.local)`);

    const dbRoot = DbRootUtils.fromGameModule(db);
    dbRoot.config.pinnedLayout = true;

    const outData = await DbRootUtils.rebuildAllContent(dbRoot, [inPath], outPath);
    const sha1 = createHash('sha1').update(outData.romData).digest('hex');
    const expected = createHash('sha1').update(readFileSync(romPath)).digest('hex');
    console.log(`ROM: ${resolve(outPath)}`);
    console.log(`SHA-1: ${sha1}`);
    console.log(`Original: ${expected} (${resolve(romPath)})`);
    console.log(sha1 === expected ? 'PASS: byte-identical to the original ROM' : 'FAIL: the pinned rebuild differs from the original ROM');
    return sha1 === expected;
}

// CLI handler - only execute when run directly (not when imported as a module)
const isMainModule = resolve(process.argv[1] || '') === fileURLToPath(import.meta.url);

if (isMainModule) {
    const command = process.argv[2];
    const args = process.argv.slice(3);

    const flags: string[] = [];
    //--key=value options keep the case of the value (paths); they are not flags.
    const values: Record<string, string> = {};
    for (let index = 0; index < args.length; index++) {
        const arg = args[index];
        const valueMatch = /^--([A-Za-z][A-Za-z0-9-]*)=(.*)$/.exec(arg);
        if (valueMatch) {
            values[valueMatch[1].toLowerCase()] = valueMatch[2];
            args.splice(index, 1);
            index--;
            continue;
        }
        if (arg.startsWith('--')) {
            flags.push(arg.slice(2).toLowerCase());
            args.splice(index, 1);
            index--;
        }
    }

    (async () => {
        try {
            switch (command) {
                case 'extract':
                    console.log('Starting ROM extraction...');
                    console.log('ROM Path:', args[0]);
                    console.log('Output Path:', args[1] || './extracted');
                    await extract(args[0], args[1], flags);
                    console.log('ROM extraction completed successfully!');
                    break;
                case 'extract-jp':
                    console.log('Starting ROM extraction...');
                    console.log('ROM Path:', args[0]);
                    console.log('Output Path:', args[1] || './extracted-jp');
                    await extractJP(args[0], args[1]);
                    console.log('ROM extraction completed successfully!');
                    break;
                case 'rebuild':
                    console.log('Starting ROM rebuild...');
                    await rebuild(args[0], values['out'] ?? args[1], args[2], undefined, flags, {
                        artifactsDir: values['artifacts-dir'],
                        mode: values['mode'],
                    });
                    console.log('ROM rebuild completed successfully!');
                    break;
                case 'test':
                    console.log('Starting pinned rebuild test...');
                    if (!await testPinned(args[0], values['rom'] ?? args[1], values['out'])) process.exit(1);
                    break;
                case 'merge': {
                    if (flags.includes('check')) {
                        // `--bank NN` (the number is left in args) or `--bank=NN`
                        const bankArg = values['bank'] ?? (flags.includes('bank') ? args[0] : undefined);
                        if (!mergeCheckCli(__pkgRoot, bankArg)) process.exit(1);
                        break;
                    }
                    if (flags.includes('prune')) {
                        if (args.length === 0) {
                            console.error('Usage: merge --prune <orphans.json> [--dry-run]');
                            process.exit(1);
                        }
                        const pruneResult = pruneNotes(__pkgRoot, args[0], {
                            dryRun: flags.includes('dry-run') || flags.includes('dryrun'),
                        });
                        if (!pruneResult.ok) process.exit(1);
                        break;
                    }
                    if (args.length === 0) {
                        console.error('Usage: merge <spec.json> [--dry-run] | merge --check [--bank NN] | merge --prune <orphans.json> [--dry-run]');
                        process.exit(1);
                    }
                    const mergeResult = merge(__pkgRoot, args[0], {
                        dryRun: flags.includes('dry-run') || flags.includes('dryrun'),
                    });
                    if (!mergeResult.ok) process.exit(1);
                    break;
                }
                case 'names': {
                    if (flags.includes('check')) {
                        if (!checkNames(__pkgRoot)) process.exit(1);
                        break;
                    }
                    if (args.length === 0) {
                        console.error('Usage: names <spec.json> [--dry-run] | names --check');
                        process.exit(1);
                    }
                    const namesResult = applyNames(__pkgRoot, args[0], {
                        dryRun: flags.includes('dry-run') || flags.includes('dryrun'),
                    });
                    if (!namesResult.ok) process.exit(1);
                    break;
                }
                case 'audit': {
                    const top = values['top'] !== undefined ? parseInt(values['top'], 10) : undefined;
                    if (top !== undefined && (!Number.isInteger(top) || top < 1)) {
                        console.error('Usage: audit [--blocks] [--group=<name>] [--block=<name>] [--matrix] [--top=N] [--json=<path>]');
                        process.exit(1);
                    }
                    const ok = runAudit(__pkgRoot, {
                        group: values['group'],
                        block: values['block'],
                        blocks: flags.includes('blocks'),
                        matrix: flags.includes('matrix'),
                        top,
                        json: values['json'],
                    });
                    if (!ok) process.exit(1);
                    break;
                }
                case 'blocks': {
                    if (args.length === 0) {
                        console.error('Usage: blocks <spec.json> [--dry-run]');
                        process.exit(1);
                    }
                    const blocksResult = await applyBlocks(__pkgRoot, args[0], {
                        dryRun: flags.includes('dry-run') || flags.includes('dryrun'),
                    }, db);
                    if (!blocksResult.ok) process.exit(1);
                    break;
                }
                default:
                    console.error('Unknown command:', command);
                    console.log('Available commands: extract, extract-jp, rebuild, merge, names, audit, blocks');
                    process.exit(1);
            }
        } catch (error) {
            console.error('Error:', error);
            process.exit(1);
        }
    })();
}
