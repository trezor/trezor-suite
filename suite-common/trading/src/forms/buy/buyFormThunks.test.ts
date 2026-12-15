import { type CryptoId } from 'invity-api';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import { selectBuyFormCryptoId, selectBuyFormIsAssetAmountInSats } from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import {
    type ChangeBuyFormAssetThunkDeps,
    type ChangeBuyFormAssetThunkState,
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

jest.mock('./buyFormSelectors', () => ({
    selectBuyFormCryptoId: jest.fn(),
    selectBuyFormIsAssetAmountInSats: jest.fn(),
}));

afterEach(() => {
    jest.clearAllMocks();
});

describe(changeBuyFormAssetThunk.typePrefix, () => {
    const bitcoin = 'bitcoin' as CryptoId;
    const usdc = 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as CryptoId;

    const runChangeAsset = async (cryptoId: CryptoId) => {
        const extra: ChangeBuyFormAssetThunkDeps = {
            services: { queryClient: mockTradingQueryClient() },
        };
        const getState = jest.fn<ChangeBuyFormAssetThunkState, []>();
        const { actions, dispatch } = createMockDispatch({ getState, extra });

        await changeBuyFormAssetThunk(cryptoId)(dispatch, getState, extra);

        return actions;
    };

    const mockSatsAssets = (...cryptoIds: CryptoId[]) =>
        jest
            .mocked(selectBuyFormIsAssetAmountInSats)
            .mockImplementation((_state, cryptoId) => cryptoIds.includes(cryptoId));

    beforeEach(() => {
        jest.mocked(getCachedBuyFormAssetDecimals).mockReturnValue(18);
        jest.mocked(selectBuyFormCryptoId).mockReturnValue(bitcoin);
        mockSatsAssets();
    });

    it('changes the asset with the decimals the form validates against', async () => {
        const actions = await runChangeAsset(usdc);

        expect(actions).toContainEqual(
            buyFormActions.assetChanged({
                cryptoId: usdc,
                cryptoDecimals: 18,
                amountUnitChange: undefined,
            }),
        );
    });

    it('converts the amount from sats when the asset changes away from bitcoin', async () => {
        mockSatsAssets(bitcoin);

        const actions = await runChangeAsset(usdc);

        expect(actions).toContainEqual(
            buyFormActions.assetChanged({
                cryptoId: usdc,
                cryptoDecimals: 18,
                amountUnitChange: { isAmountInSats: false, networkDecimals: 8 },
            }),
        );
    });

    it('converts the amount to whole sats when the asset changes to bitcoin', async () => {
        jest.mocked(selectBuyFormCryptoId).mockReturnValue(usdc);
        mockSatsAssets(bitcoin);

        const actions = await runChangeAsset(bitcoin);

        expect(actions).toContainEqual(
            buyFormActions.assetChanged({
                cryptoId: bitcoin,
                cryptoDecimals: 0,
                amountUnitChange: { isAmountInSats: true, networkDecimals: 8 },
            }),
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
