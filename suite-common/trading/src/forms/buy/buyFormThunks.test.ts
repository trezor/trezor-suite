import { type CryptoId } from 'invity-api';

import { type AccountKey } from '@suite-common/wallet-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getCachedBuyFormAssetDecimals } from './buyFormCatalogs';
import {
    selectBuyFormCanUseExternalAddress,
    selectBuyFormNetworkSymbol,
    selectBuyFormReceive,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import {
    type ChangeBuyFormAssetThunkDeps,
    type OpenBuyFormThunkDeps,
    type RestoreBuyFormReceiveAddressThunkState,
    changeBuyFormAssetThunk,
    openBuyFormThunk,
    restoreBuyFormReceiveAddressThunk,
} from './buyFormThunks';
import { mockTradingQueryClient } from '../../../mocks/mockTradingQueryClient';
import {
    selectTradingBuyExtraField,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
} from '../../selectors/tradingSelectors';

jest.mock('../../selectors/tradingSelectors', () => ({
    ...jest.requireActual('../../selectors/tradingSelectors'),
    selectTradingBuyExtraField: jest.fn(),
    selectTradingBuyReceiveAccountKey: jest.fn(),
    selectTradingBuyReceiveAddress: jest.fn(),
}));

jest.mock('./buyFormCatalogs', () => ({
    getCachedBuyFormAssetDecimals: jest.fn(),
}));

jest.mock('./buyFormSelectors', () => ({
    selectBuyFormCanUseExternalAddress: jest.fn(),
    selectBuyFormNetworkSymbol: jest.fn(),
    selectBuyFormReceive: jest.fn(),
}));

const receiveAccountKey = 'xrp-account-key' as AccountKey;
const persistedAddress = 'rPersistedAddress';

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
    const openDeps: OpenBuyFormThunkDeps = {
        services: {
            networks: {
                addressValidator: {
                    isAddressValid: jest.fn(),
                    getAddressType: jest.fn(),
                    autocorrectAddress: jest.fn(),
                },
            },
        },
    };

    const runOpen = async () => {
        const dispatch = jest.fn();
        await openBuyFormThunk()(dispatch, jest.fn(), openDeps);

        return dispatch;
    };

    it('opens the form before restoring the receive address', async () => {
        const dispatch = await runOpen();

        const dispatched = dispatch.mock.calls.map(([action]) => action);
        const openedIndex = dispatched.findIndex(action => buyFormActions.opened.match(action));
        const firstThunkIndex = dispatched.findIndex(action => typeof action === 'function');

        expect(openedIndex).toBeGreaterThanOrEqual(0);
        expect(openedIndex).toBeLessThan(firstThunkIndex);
    });
});

describe(restoreBuyFormReceiveAddressThunk.typePrefix, () => {
    const isAddressValid = jest.fn();
    const getAddressType = jest.fn();
    const autocorrectAddress = jest.fn();

    const runRestore = async () => {
        const dispatch = jest.fn();
        const getState = jest.fn<RestoreBuyFormReceiveAddressThunkState, []>();

        await restoreBuyFormReceiveAddressThunk()(dispatch, getState, {
            services: {
                networks: {
                    addressValidator: { isAddressValid, getAddressType, autocorrectAddress },
                },
            },
        });

        return dispatch;
    };

    const restoredAddressAction = buyFormActions.externalReceiveAddressChanged({
        address: persistedAddress,
        extraField: '123',
    });

    beforeEach(() => {
        jest.mocked(selectBuyFormReceive).mockReturnValue(undefined);
        jest.mocked(selectBuyFormNetworkSymbol).mockReturnValue(asNetworkSymbol('xrp'));
        jest.mocked(selectBuyFormCanUseExternalAddress).mockReturnValue(true);
        jest.mocked(selectTradingBuyReceiveAccountKey).mockReturnValue(undefined);
        jest.mocked(selectTradingBuyReceiveAddress).mockReturnValue(persistedAddress);
        jest.mocked(selectTradingBuyExtraField).mockReturnValue('123');
        isAddressValid.mockReturnValue(true);
    });

    it('restores a persisted external address valid for the network', async () => {
        const dispatch = await runRestore();

        expect(isAddressValid).toHaveBeenCalledWith('xrp', persistedAddress);
        expect(dispatch).toHaveBeenCalledWith(restoredAddressAction);
    });

    it('does not restore an address invalid for the network', async () => {
        isAddressValid.mockReturnValue(false);

        const dispatch = await runRestore();

        expect(dispatch).not.toHaveBeenCalledWith(restoredAddressAction);
    });

    it('does not restore the address when the validator throws', async () => {
        isAddressValid.mockImplementation(() => {
            throw new Error('unsupported network');
        });

        const dispatch = await runRestore();

        expect(dispatch).not.toHaveBeenCalledWith(restoredAddressAction);
    });

    it('does not restore the address of a persisted Suite account', async () => {
        jest.mocked(selectTradingBuyReceiveAccountKey).mockReturnValue(receiveAccountKey);

        const dispatch = await runRestore();

        expect(isAddressValid).not.toHaveBeenCalled();
        expect(dispatch).not.toHaveBeenCalledWith(restoredAddressAction);
    });

    it('keeps a receive choice already made in the form', async () => {
        jest.mocked(selectBuyFormReceive).mockReturnValue({
            type: 'account',
            accountKey: receiveAccountKey,
        });

        const dispatch = await runRestore();

        expect(dispatch).not.toHaveBeenCalledWith(restoredAddressAction);
    });

    it('does not restore the address when the quote forbids external addresses', async () => {
        jest.mocked(selectBuyFormCanUseExternalAddress).mockReturnValue(false);

        const dispatch = await runRestore();

        expect(dispatch).not.toHaveBeenCalledWith(restoredAddressAction);
    });
});
