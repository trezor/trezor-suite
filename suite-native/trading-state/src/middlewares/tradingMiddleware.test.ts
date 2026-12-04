import { deviceActions } from '@suite-common/device';
import type { TrezorDevice } from '@suite-common/suite-types';
import { tradingExchangeActions, tradingSellActions } from '@suite-common/trading';
import { formDraftActions } from '@suite-common/wallet-core';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { tradingInitialState } from '@suite-native/trading-consts';

import { buyActions, exchangeActions, sellActions, tradingActions } from '../reducers';
import { getFormDraftKeyByTradeType } from '../utils';
import { prepareTradingMiddleware } from './tradingMiddleware';

jest.mock('../thunks/updateTradeApiKeyThunk', () => ({
    updateTradeApiKeyThunk: () => ({ type: 'UPDATE_TRADE_API_KEY' }),
}));

const updateTradeApiKeyAction = { type: 'UPDATE_TRADE_API_KEY' };
const accountKey = mockAccountKey({ descriptor: 'account' });

describe('tradingMiddleware', () => {
    const tradingMiddleware = prepareTradingMiddleware(() => ({}));
    const next = jest.fn();
    const dispatch = jest.fn();
    const getState = jest.fn();

    beforeEach(() => {
        jest.clearAllMocks();
        getState.mockReturnValue({
            device: {
                selectedDevice: {
                    id: 'device-id',
                    instance: 1,
                    connected: false,
                } as unknown as TrezorDevice,
            },
            wallet: { accounts: [], trading: tradingInitialState },
        });
    });

    it('should do nothing on general action', () => {
        const action = { type: 'GENERAL_ACTION' };
        const ret = tradingMiddleware({ dispatch, getState })(next)(action);

        expect(ret).toBe(action);
        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith(action);
        expect(dispatch).not.toHaveBeenCalled();
    });

    it.each([
        // The clear-state actions also update the trade API key.
        { action: tradingActions.setTradingEnvironment('dev'), dispatchCount: 2 },
        { action: buyActions.clearState(), dispatchCount: 3 },
        { action: exchangeActions.clearState(), dispatchCount: 3 },
        { action: sellActions.clearState(), dispatchCount: 3 },
    ])('should remove drafts on $action.type action', ({ action, dispatchCount }) => {
        const ret = tradingMiddleware({ dispatch, getState })(next)(action);

        expect(ret).toBe(action);

        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith(action);

        expect(dispatch).toHaveBeenCalledTimes(dispatchCount);
        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }),
        );
        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('exchange') }),
        );
    });

    it('should clear form and remove drafts on select device action', () => {
        const action = deviceActions.selectDevice({} as unknown as TrezorDevice);

        const ret = tradingMiddleware({ dispatch, getState })(next)(action);

        expect(ret).toBe(action);

        expect(next).toHaveBeenCalledTimes(1);
        expect(next).toHaveBeenCalledWith(action);

        expect(dispatch).toHaveBeenCalledTimes(3);
        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }),
        );
        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('exchange') }),
        );
        expect(dispatch).toHaveBeenCalledWith(tradingActions.clearSelectedAccounts());
    });

    it('should do nothing when selectDevice action is called after device connection', () => {
        const action = deviceActions.selectDevice({
            id: 'device-id',
            instance: 1,
            connected: true,
        } as unknown as TrezorDevice);
        tradingMiddleware({ dispatch, getState })(next)(action);

        expect(dispatch).not.toHaveBeenCalled();
    });

    it('should not skip remove drafts when selectDevice action is called with connected: false', () => {
        const action = deviceActions.selectDevice({
            id: 'device-id',
            instance: 1,
            connected: false,
        } as unknown as TrezorDevice);
        tradingMiddleware({ dispatch, getState })(next)(action);

        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }),
        );
    });

    it('should not skip remove drafts when selectDevice action selects another device', () => {
        const action = deviceActions.selectDevice({
            id: 'device-id-2',
            instance: 1,
            connected: true,
        } as unknown as TrezorDevice);
        tradingMiddleware({ dispatch, getState })(next)(action);

        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }),
        );
    });

    it('should not skip remove drafts when selectDevice action selects another passphrase wallet', () => {
        const action = deviceActions.selectDevice({
            id: 'device-id',
            instance: 2,
            connected: true,
        } as unknown as TrezorDevice);
        tradingMiddleware({ dispatch, getState })(next)(action);

        expect(dispatch).toHaveBeenCalledWith(
            formDraftActions.removeDraft({ key: getFormDraftKeyByTradeType('sell') }),
        );
    });

    describe('trade API key', () => {
        it.each([
            tradingActions.setActiveTradingType('sell'),
            tradingActions.clearSelectedAccounts(),
            tradingActions.setReceiveAccount({
                tradingType: 'buy',
                accountKey,
                address: undefined,
            }),
            tradingSellActions.setTradingAccountKey(accountKey),
            tradingExchangeActions.setTradingAccountKey(accountKey),
            buyActions.clearState(),
            buyActions.assetChanged(),
            sellActions.clearState(),
            exchangeActions.clearState(),
        ])('updates the key on $type', action => {
            tradingMiddleware({ dispatch, getState })(next)(action);

            expect(dispatch).toHaveBeenCalledWith(updateTradeApiKeyAction);
        });

        it('keeps the key when the Swap receive account changes', () => {
            const action = tradingActions.setReceiveAccount({
                tradingType: 'exchange',
                accountKey,
                address: undefined,
            });
            tradingMiddleware({ dispatch, getState })(next)(action);

            expect(dispatch).not.toHaveBeenCalledWith(updateTradeApiKeyAction);
        });
    });
});
