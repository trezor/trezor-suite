import { join } from 'node:path';

import { writeEvoluApi } from '@trezor/openapi-evolu';

import type { EarnYieldWorkerBaseUrl } from '../src/constants';

// TODO: take it from `suite-common/earn-stablecoin-api/src/context` once the @suite-common/earn-stablecoin-defs gets merged with @suite-common/earn-stablecoin-api.
const YIELD_BASE_URL: EarnYieldWorkerBaseUrl = 'http://localhost:3001/yield';

writeEvoluApi({
    source: process.argv[2] ?? `${YIELD_BASE_URL}/openapi`,
    outputPath: join(__dirname, '../src/api/index.ts'),
    generatedBy: '@suite-common/earn-stablecoin-defs scripts/generateApi.ts',
}).catch(error => {
    console.error(error);
    process.exit(1);
});
