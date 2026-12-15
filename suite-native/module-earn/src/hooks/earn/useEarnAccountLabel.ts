import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { selectAccountLabel } from '@suite-native/accounts';
import { type CombinedLabelingState } from '@suite-native/labeling';

export const useEarnAccountLabel = (
    account: Account | null | undefined,
    deviceKey: DeviceKey | undefined,
) => {
    const customAccountLabel = useSelector((state: CombinedLabelingState) =>
        account
            ? selectAccountLabel(
                  state,
                  account.deviceState,
                  account.descriptor,
                  account.symbol,
                  deviceKey,
              )
            : null,
    );

    return account ? (customAccountLabel ?? getNetwork(account.symbol).name) : '';
};
