import { type ReceiveRootState, selectTouchedAddresses } from '@suite-common/receive';
import { getAccountSignAddresses } from '@suite-common/sign-verify';
import { type Account } from '@suite-common/wallet-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

export type SignAddressesRootState = ReceiveRootState;

export const selectAccountSignAddresses = createWeakMapSelector.withTypes<SignAddressesRootState>()(
    [
        (_state, account: Account) => account.addresses,
        (state, account: Account) => selectTouchedAddresses(state, account.key),
    ],
    getAccountSignAddresses,
);
