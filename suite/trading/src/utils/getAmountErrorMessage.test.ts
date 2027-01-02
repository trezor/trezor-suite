import { type TranslationFunction, type TranslationKey, messages } from '@suite/intl';
import { type TradingAmountError } from '@suite-common/trading';
import { createMockDeps } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type AmountErrorMessageDeps, getAmountErrorMessage } from './getAmountErrorMessage';

type MessageCase = {
    error: TradingAmountError;
    id: TranslationKey;
    values?: Record<string, string | number>;
};

const MESSAGE_CASES: MessageCase[] = [
    { error: { type: 'notPositive' }, id: 'AMOUNT_IS_TOO_LOW' },
    { error: { type: 'integer' }, id: 'AMOUNT_IS_NOT_INTEGER' },
    {
        error: { type: 'decimals', decimals: 8 },
        id: 'AMOUNT_IS_NOT_IN_RANGE_DECIMALS',
        values: { decimals: 8 },
    },
    {
        error: { type: 'minFiat', amount: '20.01' },
        id: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
        values: { minimum: 'fiat 20.01' },
    },
    {
        error: { type: 'maxFiat', amount: '5000.99' },
        id: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
        values: { maximum: 'fiat 5000.99' },
    },
    {
        error: { type: 'minCrypto', amount: '0.0002' },
        id: 'TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO',
        values: { minimum: 'crypto 0.0002' },
    },
    {
        error: { type: 'maxCrypto', amount: '0.5' },
        id: 'TR_BUY_VALIDATION_ERROR_MAXIMUM_CRYPTO',
        values: { maximum: 'crypto 0.5' },
    },
    {
        error: { type: 'notEnoughBalance' },
        id: 'AMOUNT_IS_NOT_ENOUGH',
    },
    {
        error: { type: 'accountReserve', reserve: '10', networkSymbol: asNetworkSymbol('xrp') },
        id: 'AMOUNT_IS_MORE_THAN_RESERVE',
        values: { reserve: '10', displaySymbol: 'XRP' },
    },
    { error: { type: 'networkReserve' }, id: 'AMOUNT_EXCEEDS_NETWORK_RESERVE' },
    {
        error: {
            type: 'compose',
            key: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
            values: { networkDisplaySymbol: 'ETH', feeAmount: '0.001' },
        },
        id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        values: { networkDisplaySymbol: 'ETH' },
    },
];

const UNFILLED_PLACEHOLDER = /[{}]/;

const translateWithDesktopMessages: TranslationFunction = (id, values = {}) =>
    messages[id].defaultMessage.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
        Object.hasOwn(values, name) ? String(values[name]) : placeholder,
    );

describe(getAmountErrorMessage.name, () => {
    it.each(MESSAGE_CASES)('builds the $error.type message', ({ error, id, values }) => {
        const deps = createMockDeps<AmountErrorMessageDeps>({
            translationString: translateWithDesktopMessages,
            formatFiatAmount: amount => `fiat ${amount}`,
            formatCryptoAmount: amount => `crypto ${amount}`,
        });

        const message = getAmountErrorMessage(error, deps);

        expect(message).toBe(translateWithDesktopMessages(id, values));
        expect(message).not.toMatch(UNFILLED_PLACEHOLDER);
    });
});
