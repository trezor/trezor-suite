import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { type AccountsRootState, selectAccounts } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';

import { pickFlowAccount } from './flowUtils';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountById,
} from '../multichainAccounts/multichainAccountSelectors';
import { type FlowRequest, northStarActions } from '../state/northStarSlice';

/**
 * A request that already names the account and the asset has nothing to ask, so it goes straight
 * to Suite's flow. Returns whether the picker still has to be shown.
 */
export const useResolveFlowRequest = (request: FlowRequest | null) => {
    const multichainAccount = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountById(state, request?.multichainAccountId),
    );
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const { dispatch } = useServices(injectDispatch);
    const { startSend, startReceive } = useStartSendReceiveWithAnalytics();

    const isComplete =
        request !== null && multichainAccount !== undefined && request.networkSymbol !== undefined;

    useEffect(() => {
        if (request === null || multichainAccount === undefined) {
            return;
        }

        const { kind, networkSymbol, contractAddress, accountType } = request;

        if (networkSymbol === undefined) {
            return;
        }

        const account = pickFlowAccount({
            kind,
            accounts: networkAccounts.filter(({ key }) =>
                multichainAccount.accountKeys.includes(key),
            ),
            asset: { networkSymbol, contractAddress },
            accountType,
        });

        // Clearing the request first means this runs once for it, whatever re-renders follow.
        dispatch(northStarActions.requestFlow(null));

        if (account === undefined) {
            return;
        }

        if (kind === 'receive') {
            startReceive(account);
        } else {
            startSend({ account, contractAddress });
        }
    }, [dispatch, multichainAccount, networkAccounts, request, startReceive, startSend]);

    return !isComplete;
};
