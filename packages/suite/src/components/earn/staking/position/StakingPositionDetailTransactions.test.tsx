import { Provider } from 'react-redux';

import { render } from '@testing-library/react';

import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import {
    type TransactionsRootState,
    accountsInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type WalletAccountTransaction } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { ServicesProvider } from '@trezor/dependency-injection';

import { StakingPositionDetailTransactions } from './StakingPositionDetailTransactions';

const mockAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
let mockStakeTransactions: WalletAccountTransaction[] = [];
const mockTransactionList = jest.fn();
const mockFetchAllTransactions = jest.fn<{ type: string }, [params: unknown]>(() => ({
    type: 'test/fetchAllTransactions',
}));

jest.mock('./useStakingPositionDetail', () => ({
    useStakingPositionDetail: () => ({ account: mockAccount }),
}));
jest.mock('#src/views/wallet/transactions/TransactionList/TransactionList', () => ({
    TransactionList: (props: unknown) => {
        mockTransactionList(props);

        return null;
    },
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAccountStakeTypeTransactions: () => mockStakeTransactions,
    fetchAllTransactionsForAccountThunk: (params: unknown) => mockFetchAllTransactions(params),
}));

const stakeTransaction = (txid: string, blockHeight: number) =>
    testMocks.getWalletTransaction({
        descriptor: mockAccount.descriptor,
        deviceState: mockAccount.deviceState,
        symbol: mockAccount.symbol,
        txid,
        blockHeight,
    });

const renderTransactions = () => {
    const { services } = createTestCompositionRoot<void, TransactionsRootState>({
        reducer: (
            state = {
                wallet: { transactions: transactionsInitialState, accounts: accountsInitialState },
            },
        ) => state,
    });

    return render(
        <Provider store={services.store}>
            <ServicesProvider services={services}>
                <StakingPositionDetailTransactions />
            </ServicesProvider>
        </Provider>,
    );
};

describe('StakingPositionDetailTransactions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockStakeTransactions = [];
    });

    it('loads the whole account history on mount', () => {
        renderTransactions();

        expect(mockFetchAllTransactions).toHaveBeenCalledWith({
            accountKey: mockAccount.key,
            noLoading: true,
        });
    });

    it('renders nothing without staking transactions', () => {
        renderTransactions();

        expect(mockTransactionList).not.toHaveBeenCalled();
    });

    it('lists the staking transactions without export and filtering', () => {
        mockStakeTransactions = [
            stakeTransaction('0xstake', 21_000_000),
            stakeTransaction('0xunstake', 20_999_999),
        ];

        renderTransactions();

        expect(mockTransactionList).toHaveBeenLastCalledWith(
            expect.objectContaining({
                account: mockAccount,
                transactions: mockStakeTransactions,
                customTotalItems: 2,
                isExportable: false,
                isTxFilteringEnabled: false,
            }),
        );
    });
});
