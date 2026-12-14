import { selectSelectedAccount } from '@suite/account';
import { selectDeviceUnavailableCapabilities, selectSelectedDeviceKey } from '@suite-common/device';
import { selectAddressDisplayType } from '@suite-common/wallet-core';
import {
    AddressDisplayOptions,
    type StakeType,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';

import { DisplayMode } from '#src/types/suite';

import { useSelector } from './useSelector';

type UseDisplayModeProps = {
    type: TransactionReviewOutput['type'];
    stakeType?: StakeType;
};

export const useDisplayMode = ({ type, stakeType }: UseDisplayModeProps) => {
    const account = useSelector(selectSelectedAccount);
    // TODO(device-key): Use the device of `account`; chunkify is a capability of the device that
    // displays the address, which need not be the selected one.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const unavailableCapabilities = useSelector(state =>
        selectDeviceUnavailableCapabilities(state, selectedDeviceKey),
    );
    const addressDisplayType = useSelector(selectAddressDisplayType);

    if (stakeType || ['data', 'opreturn'].includes(type)) {
        return DisplayMode.SINGLE_WRAPPED_TEXT;
    }

    if (
        addressDisplayType === AddressDisplayOptions.CHUNKED &&
        !unavailableCapabilities?.chunkify &&
        account?.networkType !== 'cardano'
    ) {
        return DisplayMode.CHUNKS;
    }

    return DisplayMode.PAGINATED_TEXT;
};
