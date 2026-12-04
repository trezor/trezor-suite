import { useSelector } from 'react-redux';

import { gotoThunk } from '@suite/router';
import {
    type KeyExposureRootState,
    selectSpentFromUtxosByAccountKey,
} from '@suite-common/key-exposure';
import {
    type WalletSettingsRootState,
    selectBaseCurrency,
    sendFormActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { getExposedCoinsSendDraft } from './getExposedCoinsSendDraft';

/**
 * Opens the send form with every coin on a spent-from address of the account selected, replacing
 * any draft the account had. The form reads drafts only when it mounts, so this must not be
 * offered on the send page itself.
 */
export const useSendExposedCoins = (account: Account) => {
    const { dispatch } = useServices(injectDispatch);
    const baseCurrency = useSelector(selectBaseCurrency);
    const utxos = useSelector((state: KeyExposureRootState & WalletSettingsRootState) =>
        selectSpentFromUtxosByAccountKey(state, account.key),
    );

    return () => {
        dispatch(
            sendFormActions.storeDraft({
                accountKey: account.key,
                formState: getExposedCoinsSendDraft({
                    utxos,
                    baseCurrency,
                    networkType: account.networkType,
                }),
            }),
        );
        dispatch(
            gotoThunk({
                routeName: 'wallet-send',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };
};
