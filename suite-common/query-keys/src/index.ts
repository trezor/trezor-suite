import { mergeQueryKeys } from '@suite-common/react-query';

import { earnStakingQueryKeys } from './earnStaking';

// Keys only: feature packages import this package, so it cannot import their fetchers.
export const queryKeys = mergeQueryKeys(earnStakingQueryKeys);
