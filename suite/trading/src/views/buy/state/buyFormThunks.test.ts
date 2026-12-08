import { type BuyTrade, type CryptoId } from 'invity-api';

import {
    selectTradingBuyExtraField,
    selectTradingBuyReceiveAccountKey,
    selectTradingBuyReceiveAddress,
    tradingBuyActions,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';

import {
    selectBuyFormCanUseExternalAddress,
    selectBuyFormCryptoId,
    selectBuyFormIsSubmittable,
    selectBuyFormQuote,
    selectBuyFormReceive,
    selectBuyFormReceiveAccountKey,
    selectBuyFormReceiveAddress,
    selectBuyFormReceiveExtraField,
} from './buyFormSelectors';
import { buyFormActions } from './buyFormSlice';
import {
    type OpenBuyFormThunkDeps,
    type RestoreBuyFormReceiveAddressThunkState,
    type SubmitBuyFormThunkState,
    openBuyFormThunk,
    restoreBuyFormReceiveAddressThunk,
    submitBuyFormThunk,
} from './buyFormThunks';

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    selectTradingBuyExtraField: jest.fn(),
    selectTradingBuyReceiveAccountKey: jest.fn(),
    selectTradingBuyReceiveAddress: jest.fn(),
}));

jest.mock('./buyFormSelectors', () => ({
    selectBuyFormCanUseExternalAddress: jest.fn(),
    selectBuyFormCryptoId: jest.fn(),
    selectBuyFormIsSubmittable: jest.fn(),
    selectBuyFormQuote: jest.fn(),
    selectBuyFormReceive: jest.fn(),
    selectBuyFormReceiveAccountKey: jest.fn(),
    selectBuyFormReceiveAddress: jest.fn(),
    selectBuyFormReceiveExtraField: jest.fn(),
}));

const quote: BuyTrade = { exchange: 'provider', quoteId: 'quote-id' };
const receiveAccountKey = 'xrp-account-key' as AccountKey;
const receiveAddress = 'rReceiveAddress';
const persistedAddress = 'rPersistedAddress';

afterEach(() => {
    jest.clearAllMocks();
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
            queryClient: {} as OpenBuyFormThunkDeps['services']['queryClient'],
            getTradingEnvironment: jest.fn(),
            getSelectedAccount: jest.fn(),
        },
    };

    it('opens the form before loading its data', async () => {
        const dispatch = jest.fn();

        await openBuyFormThunk()(dispatch, jest.fn(), openDeps);

        const dispatched = dispatch.mock.calls.map(([action]) => action);
        const openedIndex = dispatched.findIndex(action => buyFormActions.opened.match(action));
        const firstThunkIndex = dispatched.findIndex(action => typeof action === 'function');

        expect(openedIndex).toBeGreaterThanOrEqual(0);
        expect(openedIndex).toBeLessThan(firstThunkIndex);
    });
});

describe(submitBuyFormThunk.typePrefix, () => {
    const runSubmit = async () => {
        const dispatch = jest.fn();
        const getState = jest.fn<SubmitBuyFormThunkState, []>();

        await submitBuyFormThunk()(dispatch, getState, {});

        return dispatch;
    };

    beforeEach(() => {
        jest.mocked(selectBuyFormQuote).mockReturnValue(quote);
        jest.mocked(selectBuyFormReceiveAccountKey).mockReturnValue(receiveAccountKey);
        jest.mocked(selectBuyFormReceiveAddress).mockReturnValue(receiveAddress);
        jest.mocked(selectBuyFormReceiveExtraField).mockReturnValue('123');
    });

    it('saves the quote, the receive account, its address and the extra field', async () => {
        jest.mocked(selectBuyFormIsSubmittable).mockReturnValue(true);

        const dispatch = await runSubmit();

        expect(dispatch).toHaveBeenCalledWith(tradingBuyActions.saveSelectedQuote(quote));
        expect(dispatch).toHaveBeenCalledWith(
            tradingBuyActions.setReceiveAccountKey(receiveAccountKey),
        );
        expect(dispatch).toHaveBeenCalledWith(tradingBuyActions.setReceiveAddress(receiveAddress));
        expect(dispatch).toHaveBeenCalledWith(tradingBuyActions.setExtraField('123'));
    });

    it('saves nothing when the form is not submittable', async () => {
        jest.mocked(selectBuyFormIsSubmittable).mockReturnValue(false);

        const dispatch = await runSubmit();

        expect(dispatch).not.toHaveBeenCalledWith(tradingBuyActions.saveSelectedQuote(quote));
        expect(dispatch).not.toHaveBeenCalledWith(
            tradingBuyActions.setReceiveAddress(receiveAddress),
        );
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
        jest.mocked(selectBuyFormCryptoId).mockReturnValue('ripple' as CryptoId);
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
