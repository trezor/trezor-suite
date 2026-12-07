import { earnStakingQueryKeys } from '@suite-common/earn-staking-api';
import { mergeQueryKeys } from '@suite-common/react-query';

// Named stores keep the declaration from inlining every key's expanded type.
type QueryKeys = {
    earnStaking: typeof earnStakingQueryKeys;
};

// The single entry point for app code. A feature package uses its own registry instead,
// since importing this package from one that it merges would be a cycle.
export const queryKeys: QueryKeys = mergeQueryKeys(earnStakingQueryKeys);
