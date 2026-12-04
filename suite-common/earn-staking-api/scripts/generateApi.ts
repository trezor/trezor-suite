import { join } from 'node:path';

import { writeEvoluApi } from '@trezor/openapi-evolu';

import { defaultEarnStakingWorkerBaseUrl } from '../src/context';

writeEvoluApi({
    source: process.argv[2] ?? `${defaultEarnStakingWorkerBaseUrl}/openapi`,
    outputPath: join(__dirname, '../src/api/index.ts'),
    generatedBy: '@suite-common/earn-staking-api scripts/generateApi.ts',
}).catch(error => {
    console.error(error);
    process.exit(1);
});
