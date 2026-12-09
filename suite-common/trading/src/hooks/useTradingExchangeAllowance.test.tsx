import { useSelector } from 'react-redux';

import { type UnknownAction, combineReducers, createAction } from '@reduxjs/toolkit';
import { type CryptoId, type ExchangeTrade } from 'invity-api';

import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import {
    type AccountsRootState,
    fetchAllowance,
    selectAccountByKey,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAmountSubunit, buildApprovalTransactionData } from '@suite-common/wallet-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType } from '@trezor/redux-utils/mocks';
import { BigNumber } from '@trezor/utils';

import { useTradingExchangeAllowance } from './useTradingExchangeAllowance';
import { tradingExchangeActions } from '../reducers/exchangeReducer';
import { initialState } from '../reducers/tradingCommonReducer';
import { prepareTradingReducer } from '../reducers/tradingReducer';
import { type FetchExchangeAllowanceThunkState } from '../thunks/exchange/fetchExchangeAllowanceThunk';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAllowance: jest.fn(),
}));

const tradingReducer = prepareTradingReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
});

const OWNER_ADDRESS = '0x1f9090aaE28b8a3dCeaDf281B0F12828e676c326';
const USDT_CONTRACT = '0xdac17f958d2ee523a2206206994597c13d831ec7';
const SPENDER = '0x1231deb6f5749ef6ce6943a275a1d3e7486f4eae';
const APPROVE_CALLDATA = buildApprovalTransactionData({ spender: SPENDER, amount: '1' });

const ACCOUNT = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor(OWNER_ADDRESS),
    tokens: [
        {
            standard: 'ERC20',
            contract: USDT_CONTRACT,
            symbol: 'usdt',
            decimals: 6,
            balance: '100',
        },
    ],
});

const APPROVAL_QUOTE: ExchangeTrade = {
    send: `ethereum--${USDT_CONTRACT}` as CryptoId,
    status: 'APPROVAL_REQ',
    preapprovedStringAmount: '50',
    dexTx: { from: OWNER_ADDRESS, to: USDT_CONTRACT, value: '0', data: APPROVE_CALLDATA },
};

const setAccounts = createAction<Account[]>('test/setAccounts');

const confirmTransaction = (account: Account): Account => ({
    ...account,
    history: { ...account.history, total: account.history.total + 1 },
});

const renderAllowance = (selectedQuote: ExchangeTrade | undefined = APPROVAL_QUOTE) => {
    const preloadedState: FetchExchangeAllowanceThunkState = {
        wallet: {
            accounts: [ACCOUNT],
            trading: { ...initialState, exchange: { ...initialState.exchange, selectedQuote } },
        },
    };
    const { services } = createTestCompositionRoot<void, FetchExchangeAllowanceThunkState>({
        reducer: combineReducers({
            wallet: combineReducers({
                accounts: (state: Account[] = [ACCOUNT], action: UnknownAction) =>
                    setAccounts.match(action) ? action.payload : state,
                trading: tradingReducer,
            }),
        }),
        preloadedState,
    });

    const hook = renderHookWithStoreProvider(
        () => {
            const account = useSelector((state: AccountsRootState) =>
                selectAccountByKey(state, ACCOUNT.key),
            );

            return useTradingExchangeAllowance({ account: account ?? undefined });
        },
        { services },
    );

    return { ...hook, store: services.store };
};

describe('useTradingExchangeAllowance', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('reads the allowance of the selected quote from the chain', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(asAmountSubunit(new BigNumber('20000000')));

        const { result } = renderAllowance();

        expect(result.current.currentAllowance).toEqual({ amount: '50', source: 'provider' });
        expect(result.current.chainAllowance).toBeUndefined();

        await waitFor(() =>
            expect(result.current.currentAllowance).toEqual({ amount: '20', source: 'chain' }),
        );
        expect(fetchAllowance).toHaveBeenCalledTimes(1);
        expect(result.current.chainAllowance).toBe('20');
        expect(result.current.allowanceKey).toEqual({
            accountKey: ACCOUNT.key,
            tokenContractAddress: USDT_CONTRACT,
            spender: expect.any(String),
        });
    });

    it('does not read anything without approve calldata on the quote', () => {
        const { result } = renderAllowance({ ...APPROVAL_QUOTE, dexTx: undefined });

        expect(fetchAllowance).not.toHaveBeenCalled();
        expect(result.current.allowanceKey).toBeUndefined();
        expect(result.current.currentAllowance).toEqual({ amount: '50', source: 'provider' });
    });

    it('reads once while the account confirms no other transaction', async () => {
        jest.mocked(fetchAllowance).mockResolvedValue(asAmountSubunit(new BigNumber('0')));

        const { result, rerender } = renderAllowance();

        await waitFor(() => expect(result.current.chainAllowance).toBe('0'));
        rerender();

        expect(fetchAllowance).toHaveBeenCalledTimes(1);
    });

    it('reads again once the account confirms another transaction', async () => {
        jest.mocked(fetchAllowance)
            .mockResolvedValueOnce(asAmountSubunit(new BigNumber('0')))
            .mockResolvedValueOnce(asAmountSubunit(new BigNumber('5000000')));

        const { result, store } = renderAllowance();

        await waitFor(() => expect(result.current.chainAllowance).toBe('0'));
        act(() => {
            store.dispatch(setAccounts([confirmTransaction(ACCOUNT)]));
        });

        await waitFor(() => expect(result.current.chainAllowance).toBe('5'));
        expect(fetchAllowance).toHaveBeenCalledTimes(2);
    });

    it('reads again when the quote names the spender only after a transaction was confirmed', async () => {
        jest.mocked(fetchAllowance)
            .mockResolvedValueOnce(asAmountSubunit(new BigNumber('0')))
            .mockResolvedValueOnce(asAmountSubunit(new BigNumber('5000000')));

        const { result, store } = renderAllowance();

        await waitFor(() => expect(result.current.chainAllowance).toBe('0'));
        act(() => {
            store.dispatch(
                tradingExchangeActions.saveSelectedQuote({ ...APPROVAL_QUOTE, dexTx: undefined }),
            );
            store.dispatch(setAccounts([confirmTransaction(ACCOUNT)]));
        });

        expect(fetchAllowance).toHaveBeenCalledTimes(1);

        act(() => {
            store.dispatch(tradingExchangeActions.saveSelectedQuote(APPROVAL_QUOTE));
        });

        await waitFor(() => expect(result.current.chainAllowance).toBe('5'));
        expect(fetchAllowance).toHaveBeenCalledTimes(2);
    });
});
