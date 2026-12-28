import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { findEarlierUnusedAccountIndex } from './earlierAccountBlock';
import {
    type MultichainAccountsRootState,
    selectMultichainAccounts,
} from './multichainAccountSelectors';
import { type MultichainAccountId } from './multichainAccountTypes';
import { getDefaultMultichainAccountName } from './multichainAccountUtils';

export type EarlierAccountBlock = {
    /** The name of the account the network has to be used in first. */
    accountName: string;
    /** That account, when it is one of the wallet's listed accounts. */
    multichainAccountId: MultichainAccountId | undefined;
};

type UseEarlierAccountBlockParams = {
    networkSymbol: NetworkSymbol | undefined;
    /** The account number the network is wanted on, counted from zero. */
    accountIndex: number | undefined;
};

/** Whether adding a network to an account is held up by an earlier account that is still unused. */
export const useEarlierAccountBlock = ({
    networkSymbol,
    accountIndex,
}: UseEarlierAccountBlockParams): EarlierAccountBlock | undefined => {
    const device = useSelector((state: DeviceRootState) => selectSelectedDevice(state));
    const accounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const multichainAccounts = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccounts(state),
    );

    if (networkSymbol === undefined || accountIndex === undefined) {
        return undefined;
    }

    const earlierIndex = findEarlierUnusedAccountIndex({
        accounts,
        deviceState: device?.state?.staticSessionId,
        networkSymbol,
        accountIndex,
    });

    if (earlierIndex === undefined) {
        return undefined;
    }

    const earlierAccount = multichainAccounts.find(({ index }) => index === earlierIndex);

    return {
        accountName: earlierAccount?.name ?? getDefaultMultichainAccountName(earlierIndex),
        multichainAccountId: earlierAccount?.id,
    };
};
