import { type DeviceRootState } from '@suite-common/device';
import { type ButtonRequest } from '@suite-common/suite-types';
import { asDeviceUniquePath } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { PAYMENT_REQUEST_BUTTON_NAMES } from './sendFormConstants';
import {
    selectSendFormButtonRequestCodes,
    selectSendFormReviewButtonRequestsCount,
    selectSendFormReviewLastButtonCode,
} from './sendFormSelectors';

const DEVICE_PATH = asDeviceUniquePath('device-path');
const stateWith = (buttonRequests: ButtonRequest[]): DeviceRootState =>
    ({
        device: {
            buttonRequestsByPath: { [DEVICE_PATH]: buttonRequests },
        },
    }) as unknown as DeviceRootState;

const SLIP24_SEQUENCE: ButtonRequest[] = [
    { code: 'ButtonRequest_Other', name: 'confirm_payment_request' },
    { code: 'ButtonRequest_Other', name: 'confirm_trade' },
    { code: 'ButtonRequest_SignTx', name: 'confirm_total' },
];
const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');
const xlmSymbol = asNetworkSymbol('xlm');
const adaSymbol = asNetworkSymbol('ada');

describe('selectSendFormButtonRequestCodes', () => {
    it('counts SLIP-24 payment request screens (ButtonRequest_Other by name) on bitcoin', () => {
        PAYMENT_REQUEST_BUTTON_NAMES.forEach(name => {
            const codes = selectSendFormButtonRequestCodes(
                stateWith([{ code: 'ButtonRequest_Other', name }]),
                DEVICE_PATH,
                btcSymbol,
            );
            expect(codes).toEqual(['ButtonRequest_Other']);
        });
    });

    it('ignores ButtonRequest_Other with an unrelated name on bitcoin', () => {
        expect(
            selectSendFormButtonRequestCodes(
                stateWith([
                    { code: 'ButtonRequest_Other', name: 'confirm_something_else' },
                    { code: 'ButtonRequest_Other' },
                ]),
                DEVICE_PATH,
                btcSymbol,
            ),
        ).toEqual([]);
    });

    it('maps the full bitcoin SLIP-24 sequence to its codes in order', () => {
        expect(
            selectSendFormButtonRequestCodes(stateWith(SLIP24_SEQUENCE), DEVICE_PATH, btcSymbol),
        ).toEqual(['ButtonRequest_Other', 'ButtonRequest_Other', 'ButtonRequest_SignTx']);
    });

    it('always counts ConfirmOutput and SignTx regardless of network', () => {
        const requests: ButtonRequest[] = [
            { code: 'ButtonRequest_ConfirmOutput' },
            { code: 'ButtonRequest_SignTx' },
        ];
        expect(
            selectSendFormButtonRequestCodes(stateWith(requests), DEVICE_PATH, btcSymbol),
        ).toEqual(['ButtonRequest_ConfirmOutput', 'ButtonRequest_SignTx']);
    });

    it('counts any ButtonRequest_Other on ethereum (by network, not name)', () => {
        expect(
            selectSendFormButtonRequestCodes(
                stateWith([{ code: 'ButtonRequest_Other' }]),
                DEVICE_PATH,
                ethSymbol,
            ),
        ).toEqual(['ButtonRequest_Other']);
    });

    it('counts Other and ProtectCall on stellar', () => {
        expect(
            selectSendFormButtonRequestCodes(
                stateWith([{ code: 'ButtonRequest_Other' }, { code: 'ButtonRequest_ProtectCall' }]),
                DEVICE_PATH,
                xlmSymbol,
            ),
        ).toEqual(['ButtonRequest_Other', 'ButtonRequest_ProtectCall']);
    });

    it('counts Other and SignTx on cardano, ignoring PIN and passphrase entry', () => {
        expect(
            selectSendFormButtonRequestCodes(
                stateWith([
                    { code: 'ButtonRequest_PinEntry' },
                    { code: 'ButtonRequest_PassphraseEntry' },
                    { code: 'ButtonRequest_Other' },
                    { code: 'ButtonRequest_Other' },
                    { code: 'ButtonRequest_SignTx' },
                ]),
                DEVICE_PATH,
                adaSymbol,
            ),
        ).toEqual(['ButtonRequest_Other', 'ButtonRequest_Other', 'ButtonRequest_SignTx']);
    });

    it('returns a stable reference for unchanged inputs', () => {
        const state = stateWith(SLIP24_SEQUENCE);
        expect(selectSendFormButtonRequestCodes(state, DEVICE_PATH, btcSymbol)).toBe(
            selectSendFormButtonRequestCodes(state, DEVICE_PATH, btcSymbol),
        );
    });
});

describe('selectSendFormReviewButtonRequestsCount', () => {
    it('returns 0 when no symbol is provided', () => {
        expect(
            selectSendFormReviewButtonRequestsCount(stateWith(SLIP24_SEQUENCE), DEVICE_PATH),
        ).toBe(0);
    });

    it('counts the full bitcoin SLIP-24 sequence as 3 steps', () => {
        expect(
            selectSendFormReviewButtonRequestsCount(
                stateWith(SLIP24_SEQUENCE),
                DEVICE_PATH,
                btcSymbol,
            ),
        ).toBe(3);
    });

    it('counts every button request on cardano', () => {
        const state = stateWith([
            { code: 'ButtonRequest_Other' },
            { code: 'ButtonRequest_Other' },
            { code: 'ButtonRequest_Other' },
        ]);
        expect(selectSendFormReviewButtonRequestsCount(state, DEVICE_PATH, adaSymbol)).toBe(3);
    });

    it('drops one ConfirmOutput when decreasing an RBF output, without mutating the cached array', () => {
        const state = stateWith([
            { code: 'ButtonRequest_ConfirmOutput' },
            { code: 'ButtonRequest_ConfirmOutput' },
        ]);

        expect(selectSendFormReviewButtonRequestsCount(state, DEVICE_PATH, btcSymbol, 0)).toBe(1);
        // The memoized array must be untouched by the decrement above.
        expect(selectSendFormButtonRequestCodes(state, DEVICE_PATH, btcSymbol)).toHaveLength(2);
        // Without decreaseOutputId the full count is returned.
        expect(selectSendFormReviewButtonRequestsCount(state, DEVICE_PATH, btcSymbol)).toBe(2);
    });
});

describe('selectSendFormReviewLastButtonCode', () => {
    it('returns null when no symbol is provided', () => {
        expect(
            selectSendFormReviewLastButtonCode(stateWith(SLIP24_SEQUENCE), DEVICE_PATH),
        ).toBeNull();
    });

    it('returns null when there are no relevant button requests', () => {
        expect(
            selectSendFormReviewLastButtonCode(
                stateWith([{ code: 'ButtonRequest_Other' }]),
                DEVICE_PATH,
                btcSymbol,
            ),
        ).toBeNull();
    });

    it('returns the last relevant code', () => {
        expect(
            selectSendFormReviewLastButtonCode(stateWith(SLIP24_SEQUENCE), DEVICE_PATH, btcSymbol),
        ).toBe('ButtonRequest_SignTx');
    });
});
