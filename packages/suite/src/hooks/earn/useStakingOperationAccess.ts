import { useStakingAccess } from '@suite-common/earn-staking';
import { type StakingOperation, type StakingProductId } from '@suite-common/earn-staking-common';
import { type StaticSessionId } from '@trezor/connect';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

export type StakingOperationAccess = {
    /** Withheld by the message system: the control is disabled and shows the message. */
    isDisabled: boolean;
    message: string | null;
    /** Withheld below the minimum firmware: the control stays enabled and opens the firmware modal. */
    isFirmwareOutdated: boolean;
};

// Why a control of one operation of a product may not act: the message system switched it off, or
// the firmware of the device of the wallet (`deviceStaticSessionId`) is below the product's minimum.
export const useStakingOperationAccess = (
    productId: StakingProductId | null,
    operation: StakingOperation,
    deviceStaticSessionId: StaticSessionId | undefined,
): StakingOperationAccess => {
    const { disabled } = useStakingAccess(productId, deviceStaticSessionId);
    const { message } = useStakingOperationSwitch(productId, operation);

    const reason = disabled[operation];

    return {
        isDisabled: reason?.kind === 'message-system',
        message,
        isFirmwareOutdated: reason?.kind === 'firmware',
    };
};
