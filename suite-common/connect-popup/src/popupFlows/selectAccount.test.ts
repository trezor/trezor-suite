import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import TrezorConnect from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type PopupFlowParams, type PopupFlowPayload } from './CommonPopupFlow';
import { SelectAccount } from './selectAccount';
import { connectPopupActions } from '../connectPopupActions';
import { getPermissionDeferred } from '../connectPopupPromiseManager';
import { type SelectAccountCandidate } from '../connectPopupTypes';

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    __esModule: true,
    default: { call: jest.fn() },
}));

const mockCandidate = (candidate: Partial<SelectAccountCandidate>): SelectAccountCandidate => ({
    symbol: asNetworkSymbol('btc'),
    accountIndex: 0,
    accountTypeKey: 'normal',
    path: "m/84'/0'/0'",
    used: true,
    selected: false,
    loading: false,
    loadFailed: false,
    verifying: false,
    validated: 'not-started',
    ...candidate,
});

const params: PopupFlowParams<'selectAccount'> = {
    method: 'selectAccount',
    payload: { coin: 'btc' },
    source: { type: 'web', origin: 'https://app.example', manifest: { appName: 'app' } },
};

const thunkApi = {
    dispatch: jest.fn(),
    getState: jest.fn(),
    signal: new AbortController().signal,
};

describe('SelectAccount', () => {
    it.each([
        ['an invalid selection', { selectionType: 'all' }, 'selectionType'],
        ['inverted bounds', { selectionType: { minCount: 2, maxCount: 1 } }, 'selectionType'],
        ['a fractional bound', { selectionType: { maxCount: 1.5 } }, 'selectionType'],
        ['account types out of an array', { accountType: 'segwit' }, 'accountType'],
        ['an account type hidden from 3rd parties', { accountType: ['coinjoin'] }, 'accountType'],
        [
            'a custom account type without a label',
            { accountType: [{ bip43Path: 'm' }] },
            'accountType',
        ],
        ['an invalid address selection', { addressSelection: 'all' }, 'addressSelection'],
    ])('rejects %s before asking for permissions', (_, payload, param) => {
        const flow = new SelectAccount(
            {
                ...params,
                payload: { coin: 'btc', ...payload } as PopupFlowPayload<'selectAccount'>,
            },
            thunkApi,
        );

        expect(() => flow['validate']()).toThrow(`Invalid parameter "${param}"`);
    });

    it('accepts the params the picker can show', () => {
        const flow = new SelectAccount(
            {
                ...params,
                payload: {
                    coin: 'btc',
                    selectionType: { minCount: 1, maxCount: 2 },
                    accountType: ['segwit', { bip43Path: "m/84'/0'/i'", label: 'Custom' }],
                    addressSelection: 'manual',
                },
            },
            thunkApi,
        );

        expect(() => flow['validate']()).not.toThrow();
    });

    it('answers with the accounts the user selected in the picker', async () => {
        const candidates = [
            mockCandidate({ accountIndex: 0, xpub: 'xpub0' }),
            mockCandidate({ accountIndex: 1, path: "m/84'/0'/1'", xpub: 'xpub1', selected: true }),
        ];
        const dispatch = jest.fn(action => {
            // Stands in for the user confirming the picker.
            if (connectPopupActions.selectAccount.match(action)) getPermissionDeferred().resolve();

            return action;
        });
        const device = mockSuiteDevice();
        const flow = new SelectAccount(params, {
            dispatch,
            getState: () => ({
                device: { devices: [device], selectedDevice: device },
                connectPopup: {
                    activeCall: { state: 'select-account', candidates, deviceKey: device.key },
                },
            }),
            signal: new AbortController().signal,
        });

        await expect(flow['callMethod']()).resolves.toEqual({
            success: true,
            payload: [
                {
                    symbol: 'btc',
                    path: "m/84'/0'/1'",
                    xpub: 'xpub1',
                    accountType: 'normal',
                    address: undefined,
                    mac: undefined,
                },
            ],
        });
        expect(TrezorConnect.call).not.toHaveBeenCalled();
        expect(flow['postCall']({ success: true, payload: [] })).toBe(true);
        expect(dispatch).toHaveBeenCalledWith(
            connectPopupActions.updateSelectAccount({ exported: true }),
        );
    });
});
