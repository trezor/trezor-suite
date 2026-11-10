import '@suite-common/test-utils/globalOverrides';

import { type ComponentProps } from 'react';

import { type StakingPositionTransaction } from '@suite-common/earn-staking-common';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';
import { type TransactionList } from '#src/views/wallet/transactions/TransactionList/TransactionList';

import { StakingPositionDetailTransactions } from './StakingPositionDetailTransactions';
import { StakingPositionDetailProvider } from './useStakingPositionDetail';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
} from '../../dashboard/staking/earnStakingTableTestState';

type TransactionListProps = ComponentProps<typeof TransactionList>;

const mockTransactionList = jest.fn<null, [TransactionListProps]>(() => null);

// The list itself pages what it is given; the test asks what the staking history gives it.
jest.mock('#src/views/wallet/transactions/TransactionList/TransactionList', () => ({
    TransactionList: (props: TransactionListProps) => mockTransactionList(props),
}));

const ethAccount = mockAccount({ symbol: ETH, descriptor: 'ETH' });

const walletTransaction = (index: number, isPending: boolean) =>
    testMocks.getWalletTransaction({
        descriptor: ethAccount.descriptor,
        deviceState: ethAccount.deviceState,
        symbol: ethAccount.symbol,
        txid: `stake-txid-${index}`,
        blockHeight: isPending ? -1 : 100 + index,
    });

type RenderTransactionsParams = { confirmed: number; pending: number };

const renderTransactions = ({ confirmed, pending }: RenderTransactionsParams) => {
    const walletTransactions = [
        ...Array.from({ length: pending }, (_, index) => walletTransaction(index, true)),
        ...Array.from({ length: confirmed }, (_, index) =>
            walletTransaction(pending + index, false),
        ),
    ];
    const stakingTransactions: StakingPositionTransaction[] = walletTransactions.map(
        ({ txid }) => ({ txid, operation: 'stake' }),
    );

    const state = createEarnStakingTableState({ accounts: [ethAccount] });
    const initialState: MockSuiteState = {
        ...state,
        earn: {
            staking: {
                ...state.earn.staking,
                transactions: { [ethAccount.key]: { [ethProduct.id]: stakingTransactions } },
            },
        },
        wallet: {
            ...state.wallet,
            transactions: {
                ...state.wallet.transactions,
                transactions: { [ethAccount.key]: walletTransactions },
            },
        },
    };
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    renderWithProviders(
        { ...services, networks: mockNetworksServices() },
        <StakingPositionDetailProvider account={ethAccount} descriptor={ethProduct}>
            <StakingPositionDetailTransactions />
        </StakingPositionDetailProvider>,
    );

    const [props] = mockTransactionList.mock.lastCall ?? [];

    return props;
};

describe('StakingPositionDetailTransactions', () => {
    beforeEach(() => {
        mockTransactionList.mockClear();
    });

    it('counts the confirmed transactions alone, as the list adds the pending ones itself', () => {
        // 24 confirmed and 1 pending fill one page of 25; counting the pending one twice would
        // offer an empty second page.
        const props = renderTransactions({ confirmed: 24, pending: 1 });

        expect(props?.transactions).toHaveLength(25);
        expect(props?.customTotalItems).toBe(24);
    });
});
