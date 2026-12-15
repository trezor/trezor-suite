import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { selectAccountLabel } from '@suite-native/accounts';
import { type CombinedLabelingState } from '@suite-native/labeling';

export const useEarnAccountLabel = (account: Account | null | undefined) => {
    const customAccountLabel = useSelector((state: CombinedLabelingState) =>
        account
            ? selectAccountLabel(
                  state,
                  account.deviceState,
                  account.descriptor,
                  account.symbol,
                  selectSelectedDeviceKey(state),
              )
            : null,
    );

    return account ? (customAccountLabel ?? getNetwork(account.symbol).name) : '';
};
