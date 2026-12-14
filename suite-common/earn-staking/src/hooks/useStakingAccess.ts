import { useSelector } from 'react-redux';

import { selectDeviceKeyByStaticSessionId } from '@suite-common/device';
import type { StakingProductId } from '@suite-common/earn-staking-common';
import { type StaticSessionId } from '@trezor/connect';

import {
    type ResolvedStakingProductAccess,
    type StakingAccessRootState,
    selectStakingProductAccess,
} from '../state/stakingAccessSelectors';

const NO_ACCESS: ResolvedStakingProductAccess = { access: 'hidden', operations: [], disabled: {} };

// `deviceStaticSessionId` names the wallet the caller works with (`account.deviceState`): the
// firmware of its device gates the operations.
export const useStakingAccess = (
    productId: StakingProductId | null,
    deviceStaticSessionId: StaticSessionId | undefined,
): ResolvedStakingProductAccess =>
    useSelector((state: StakingAccessRootState) =>
        productId === null
            ? NO_ACCESS
            : selectStakingProductAccess(
                  state,
                  productId,
                  selectDeviceKeyByStaticSessionId(state, deviceStaticSessionId),
              ),
    );
