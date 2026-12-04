import { Provider } from 'react-redux';

import { render } from '@testing-library/react';

import { type StakingPosition } from '@suite-common/earn-staking-common';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import { type WalletAccountTransaction } from '@suite-common/wallet-types';
import { ServicesProvider } from '@trezor/dependency-injection';

import { StakingPositionDetailTransactions } from './StakingPositionDetailTransactions';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ETH,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
} from '../../dashboard/staking/earnStakingTableTestState';

const ONE_ETH = '1000000000000000000';

const account = mockAccount({ symbol: ETH, descriptor: 'ETH' });
const mockTransactionList = jest.fn();
const mockFetchAllTransactions = jest.fn<{ type: string }, [params: unknown]>(() => ({
    type: 'test/fetchAllTransactions',
}));

jest.mock('./useStakingPositionDetail', () => ({
    useStakingPositionDetail: () => ({ account, descriptor: ethProduct }),
}));
jest.mock('#src/views/wallet/transactions/TransactionList/TransactionList', () => ({
    TransactionList: (props: unknown) => {
        mockTransactionList(props);

        return null;
    },
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAllTransactionsForAccountThunk: (params: unknown) => mockFetchAllTransactions(params),
}));

const transaction = (txid: string, blockHeight: number) =>
    testMocks.getWalletTransaction({
        descriptor: account.descriptor,
        deviceState: account.deviceState,
        symbol: account.symbol,
        txid,
        blockHeight,
    });

type RenderParams = {
    position: StakingPosition;
    transactions: WalletAccountTransaction[];
};

const renderTransactions = ({ position, transactions }: RenderParams) => {
    const stakingState = createEarnStakingTableState({
        accounts: [account],
        positions: { [account.key]: [position] },
    });
    const initialState: MockSuiteState = {
        ...stakingState,
        wallet: {
            ...stakingState.wallet,
            transactions: {
                ...stakingState.wallet.transactions,
                transactions: { [account.key]: transactions },
            },
        },
    };
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: initialState,
        reducer: (state = initialState) => state,
        services: () => ({}),
    });

    return render(
        <Provider store={services.store}>
            <ServicesProvider services={services}>
                <StakingPositionDetailTransactions />
            </ServicesProvider>
        </Provider>,
    );
};

const stake = transaction('0xstake', 21_000_000);
const transfer = transaction('0xtransfer', 20_999_999);
const unstake = transaction('0xunstake', 20_999_998);

const position = mockStakedPosition(ethProduct.id, ONE_ETH, {
    transactions: [
        { txid: '0xstake', operation: 'stake' },
        { txid: '0xunstake', operation: 'unstake' },
    ],
});

describe('StakingPositionDetailTransactions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('loads the whole account history on mount', () => {
        renderTransactions({ position, transactions: [] });

        expect(mockFetchAllTransactions).toHaveBeenCalledWith({
            accountKey: account.key,
            noLoading: true,
        });
    });

    it('renders nothing without a staking transaction', () => {
        renderTransactions({
            position: mockStakedPosition(ethProduct.id, ONE_ETH),
            transactions: [stake, transfer, unstake],
        });

        expect(mockTransactionList).not.toHaveBeenCalled();
    });

    it('lists the transactions the position names, without export and filtering', () => {
        renderTransactions({ position, transactions: [stake, transfer, unstake] });

        expect(mockTransactionList).toHaveBeenLastCalledWith(
            expect.objectContaining({
                account,
                transactions: [stake, unstake],
                customTotalItems: 2,
                isExportable: false,
                isTxFilteringEnabled: false,
            }),
        );
    });
});
