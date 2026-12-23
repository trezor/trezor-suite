import { gotoThunk } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { northStarActions } from '../state/northStarSlice';

type AccountAssetTarget = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

type AssetTarget = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

// The account number is the last part of the id, which is the device state and the index.
const getAccountNumber = (multichainAccountId: MultichainAccountId) =>
    Number(multichainAccountId.slice(multichainAccountId.lastIndexOf('/') + 1)) + 1;

/** Where the North Star pages lead to each other. Each call is one step in Back and Forward. */
export const useNorthStarNavigation = () => {
    const { dispatch } = useServices(injectDispatch);

    const openAccount = (multichainAccountId: MultichainAccountId) =>
        dispatch(
            gotoThunk({
                routeName: 'suite-account',
                params: { accountNumber: getAccountNumber(multichainAccountId) },
            }),
        );

    const openAccountAsset = ({
        multichainAccountId,
        networkSymbol,
        contractAddress,
    }: AccountAssetTarget) =>
        dispatch(
            gotoThunk({
                routeName: 'suite-account-asset',
                params: {
                    accountNumber: getAccountNumber(multichainAccountId),
                    symbol: networkSymbol,
                    contractAddress,
                },
            }),
        );

    /** The asset across every account that holds it. */
    const openAsset = ({ networkSymbol, contractAddress }: AssetTarget) =>
        dispatch(
            gotoThunk({
                routeName: 'suite-asset',
                params: { symbol: networkSymbol, contractAddress },
            }),
        );

    const openHistoryForAccount = (multichainAccountId: MultichainAccountId) => {
        dispatch(northStarActions.setHistoryAccountPreset(multichainAccountId));
        dispatch(gotoThunk({ routeName: 'history-index' }));
    };

    const openHome = () => dispatch(gotoThunk({ routeName: 'suite-index' }));

    return { openAccount, openAccountAsset, openAsset, openHistoryForAccount, openHome };
};
