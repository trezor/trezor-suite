import { publishFromCi } from '@trezor/perf-e2e';

import { collectRuns, findUnmeasured } from './publishPerformance';

publishFromCi(collectRuns, { findUnmeasured });
