import { getEnvironment, getSuiteVersion, isCodesignBuild } from '@trezor/env-utils';

import type { ReportStakingTxIdsSuite } from '../types';

const getSuiteBuild = (): ReportStakingTxIdsSuite['build'] => (isCodesignBuild() ? 'prod' : 'dev');

export const getSuiteInfo = (): ReportStakingTxIdsSuite => ({
    version: getSuiteVersion(),
    platform: getEnvironment(),
    build: getSuiteBuild(),
});
