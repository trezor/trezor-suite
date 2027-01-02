import { type CryptoId } from 'invity-api';

import { selectAccountByKey } from '@suite-common/wallet-core';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    selectSellFormAccount,
    selectSellFormCryptoId,
    selectSellFormIsAmountInSats,
} from './sellFormSelectors';
import { type SellFormAsset, sellFormActions } from './sellFormSlice';
import { type ChangeSellFormAssetThunkState, changeSellFormAssetThunk } from './sellFormThunks';
import { tradingSellActions } from '../../reducers/sellReducer';
import { tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingPrefilledFromAccount } from '../../selectors/tradingSelectors';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectAccountByKey: jest.fn(),
    selectIsAmountInSats: jest.fn(),
}));

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingPrefilledFromAccount: jest.fn(),
}));

jest.mock('./sellFormSelectors', () => ({
    selectSellFormAccount: jest.fn(),
    selectSellFormCryptoId: jest.fn(),
    selectSellFormIsAmountInSats: jest.fn(),
    selectSellFormNetworkSymbol: jest.fn(),
}));

const bitcoin = 'bitcoin' as CryptoId;
const tether = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;

const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

const tetherAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    tokens: [
        {
            standard: 'ERC20',
            contract: '0xdac17f958d2ee523a2206206994597c13d831ec7',
            symbol: 'usdt',
            decimals: 6,
            balance: '50',
        },
    ],
});

const tetherAsset: SellFormAsset = { accountKey: tetherAccount.key, cryptoId: tether };
const tetherAssetChange = sellFormActions.assetChanged({
    ...tetherAsset,
    cryptoDecimals: 6,
    amountUnitChange: undefined,
});

const runChangeAsset = async (asset: SellFormAsset) => {
    const getState = jest.fn<ChangeSellFormAssetThunkState, []>();
    const extra = {};
    const { actions, dispatch } = createMockDispatch({ getState, extra });

    await changeSellFormAssetThunk(asset)(dispatch, getState, extra);

    return actions.filter(
        action =>
            !changeSellFormAssetThunk.pending.match(action) &&
            !changeSellFormAssetThunk.fulfilled.match(action),
    );
};

beforeEach(() => {
    jest.mocked(selectAccountByKey).mockReturnValue(tetherAccount);
    jest.mocked(selectTradingPrefilledFromAccount).mockReturnValue({
        key: undefined,
        cryptoId: undefined,
    });
    jest.mocked(selectSellFormAccount).mockReturnValue(bitcoinAccount);
    jest.mocked(selectSellFormCryptoId).mockReturnValue(bitcoin);
    jest.mocked(selectSellFormIsAmountInSats).mockReturnValue(false);
});

afterEach(() => {
    jest.clearAllMocks();
});

describe(changeSellFormAssetThunk.typePrefix, () => {
    it('changes the asset before the account so that the form keeps its inputs', async () => {
        const actions = await runChangeAsset(tetherAsset);

        expect(actions).toEqual([
            tetherAssetChange,
            tradingSellActions.setTradingAccountKey(tetherAccount.key),
        ]);
    });

    it('drops the prefilled account so that it cannot replace the picked one', async () => {
        jest.mocked(selectTradingPrefilledFromAccount).mockReturnValue({
            key: bitcoinAccount.key,
            cryptoId: bitcoin,
        });

        const actions = await runChangeAsset(tetherAsset);

        expect(actions).toContainEqual(
            tradingActions.setTradingFromPrefilledAccount({ key: undefined, cryptoId: bitcoin }),
        );
    });

    it('does nothing when the asset is already picked', async () => {
        jest.mocked(selectSellFormAccount).mockReturnValue(tetherAccount);
        jest.mocked(selectSellFormCryptoId).mockReturnValue(tether);

        const actions = await runChangeAsset(tetherAsset);

        expect(actions).toEqual([]);
    });
});
