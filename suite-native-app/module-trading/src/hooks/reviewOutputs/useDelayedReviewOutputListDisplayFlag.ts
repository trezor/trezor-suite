import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type AccountsRootState, selectDeviceKeyByAccountKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { useWaitForButtonRequest } from '@suite-native/transaction-management';

// `accountKey` names the account that signs the trade: the review list follows the button
// requests of its device.
export const useDelayedReviewOutputListDisplayFlag = (accountKey: AccountKey) => {
    const [shouldDisplayReviewList, setShouldDisplayReviewList] = useState(false);
    const displayReviewList = useCallback(() => setShouldDisplayReviewList(true), []);
    const signingDeviceKey = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceKeyByAccountKey(state, accountKey),
    );
    const requestReviewList = useWaitForButtonRequest(displayReviewList, signingDeviceKey);

    useEffect(() => {
        requestReviewList();
    }, [requestReviewList]);

    return shouldDisplayReviewList;
};
