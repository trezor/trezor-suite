import { testMocks } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createTransactionAccountFinder } from './createTransactionAccountFinder';

const DESCRIPTOR = asAccountDescriptor('0x73d0385F4d8E00C5e6504C6030F47BF6212736A8');

// One address is an account on every EVM network, so the descriptor alone names no account.
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth'), descriptor: DESCRIPTOR });
const baseAccount = mockWalletAccount({ symbol: asNetworkSymbol('base'), descriptor: DESCRIPTOR });

describe(createTransactionAccountFinder.name, () => {
    const findTransactionAccount = createTransactionAccountFinder([ethAccount, baseAccount]);

    it('finds the account of a transaction by its network as well as its descriptor', () => {
        const transaction = testMocks.getWalletTransaction({
            descriptor: DESCRIPTOR,
            symbol: baseAccount.symbol,
            deviceState: baseAccount.deviceState,
        });

        expect(findTransactionAccount(transaction)).toBe(baseAccount);
    });

    it('finds none for a transaction of another wallet', () => {
        const transaction = testMocks.getWalletTransaction({
            descriptor: DESCRIPTOR,
            symbol: ethAccount.symbol,
            deviceState: 'another-wallet@device_id:0',
        });

        expect(findTransactionAccount(transaction)).toBeUndefined();
    });
});
