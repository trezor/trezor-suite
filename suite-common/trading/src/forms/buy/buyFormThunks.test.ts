import { type CryptoId } from 'invity-api';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import { buyFormActions } from './buyFormSlice';
import {
    type ChangeBuyFormAssetThunkDeps,
    type OpenBuyFormThunkState,
    changeBuyFormAssetThunk,
    openBuyFormThunk,
} from './buyFormThunks';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import { tradingBuyActions } from '../../reducers/buyReducer';
import {
    selectTradingAccountKeyByTradeType,
    selectTradingFormAccount,
} from '../../selectors/tradingSelectors';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingAccountKeyByTradeType: jest.fn(),
    selectTradingFormAccount: jest.fn(),
}));

jest.mock('./buyFormCatalogs', () => ({
    getCachedBuyFormAssetDecimals: jest.fn(),
}));

afterEach(() => {
    jest.clearAllMocks();
});

describe(changeBuyFormAssetThunk.typePrefix, () => {
    it('changes the asset with the decimals the form validates against', async () => {
        const cryptoId = 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as CryptoId;
        const queryClient = mockTradingQueryClient();
        const deps: ChangeBuyFormAssetThunkDeps = { services: { queryClient } };
        jest.mocked(getCachedBuyFormAssetDecimals).mockReturnValue(18);
        const dispatch = jest.fn();
        const getState = jest.fn();

        await changeBuyFormAssetThunk(cryptoId)(dispatch, getState, deps);

        expect(getCachedBuyFormAssetDecimals).toHaveBeenCalledWith(
            queryClient,
            getState(),
            cryptoId,
        );
        expect(dispatch).toHaveBeenCalledWith(
            buyFormActions.assetChanged({ cryptoId, cryptoDecimals: 18 }),
        );
    });
});

describe(openBuyFormThunk.typePrefix, () => {
    const formAccount = mockWalletAccount({
        symbol: asNetworkSymbol('eth'),
        descriptor: asAccountDescriptor('ethFormAccount'),
    });

    const runOpen = async () => {
        const getState = jest.fn<OpenBuyFormThunkState, []>();
        const extra = {};
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await openBuyFormThunk()(dispatch, getState, extra);

        return actions;
    };

    beforeEach(() => {
        jest.mocked(selectTradingFormAccount).mockReturnValue(formAccount);
        jest.mocked(selectTradingAccountKeyByTradeType).mockReturnValue(undefined);
    });

    it('sets the form account as the buy trading account before opening the form', async () => {
        const actions = await runOpen();

        expect(actions).toEqual([
            expect.objectContaining({ type: openBuyFormThunk.pending.type }),
            tradingBuyActions.setTradingAccountKey(formAccount.key),
            buyFormActions.opened(),
            expect.objectContaining({ type: openBuyFormThunk.fulfilled.type }),
        ]);
    });

    it('only opens the form when the buy trading account is already set', async () => {
        jest.mocked(selectTradingAccountKeyByTradeType).mockReturnValue(formAccount.key);

        const actions = await runOpen();

        expect(actions).toEqual([
            expect.objectContaining({ type: openBuyFormThunk.pending.type }),
            buyFormActions.opened(),
            expect.objectContaining({ type: openBuyFormThunk.fulfilled.type }),
        ]);
    });
});
