/** Settings of the mapping tools (@gaialabs/analysis): npm run audit, names, merge, blocks. */
import * as core from '@gaialabs/core';
import { defineProject } from '@gaialabs/analysis';

export default defineProject({
    core,
    defaultRegion: 'us',
    regions: {
        us: {
            db: 'us',
            rom: { env: 'ROM_PATH', fallback: 'rebuilt/Soul Blazer (USA).sfc' },
            load: async () => (await import('./src/index.ts')).db,
        },
    },
});
