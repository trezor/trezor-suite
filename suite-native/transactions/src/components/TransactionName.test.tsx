import { getTranslation } from '@suite-native/intl';
import { renderWithStoreProvider } from '@suite-native/test-utils-store';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionName } from './TransactionName';

// eth mainnet WETH contract + WETH deposit()/withdraw(uint256) calldata (withdraw wad = 1 ETH).
const WETH = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const DEPOSIT = '0xd0e30db0';
const WITHDRAW = '0x2e1a7d4d0000000000000000000000000000000000000000000000000de0b6b3a7640000';
const ONE_ETH_WEI = '1000000000000000000';

const wrapTx = {
    symbol: 'eth',
    amount: ONE_ETH_WEI,
    targets: [{ addresses: [WETH] }],
    internalTransfers: [],
    ethereumSpecific: { data: DEPOSIT },
} as unknown as WalletAccountTransaction;

const unwrapTx = {
    symbol: 'eth',
    amount: '0',
    targets: [],
    internalTransfers: [{ from: WETH }],
    ethereumSpecific: { data: WITHDRAW },
} as unknown as WalletAccountTransaction;

describe('TransactionName - WETH wrap/unwrap label', () => {
    it('labels a wrap with the native symbol and the wrapped amount', async () => {
        const { getByText } = await renderWithStoreProvider(
            <TransactionName transaction={wrapTx} isPending={false} />,
        );

        expect(
            getByText(
                getTranslation('transactions.name.wrap', {
                    nativeSymbol: 'ETH',
                    wrappedAmount: '1 WETH',
                }),
            ),
        ).toBeTruthy();
    });

    it('labels an unwrap with the wrapped amount and the native symbol', async () => {
        const { getByText } = await renderWithStoreProvider(
            <TransactionName transaction={unwrapTx} isPending={false} />,
        );

        expect(
            getByText(
                getTranslation('transactions.name.unwrap', {
                    wrappedAmount: '1 WETH',
                    nativeSymbol: 'ETH',
                }),
            ),
        ).toBeTruthy();
    });
});
