import { type TradingComposedTransactionInfo, getCryptoId } from '@suite-common/trading';
import { type Network, getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    buildHttpReceiverRedirectUrl,
    getBuyReceiveExtraFieldDescription,
    getComposeAddressPlaceholder,
    getRedirectFeeHash,
    resolveAddressAndToken,
    tradingGetAccountLabel,
    tradingGetAmountLabels,
    tradingGetRoundedFiatAmount,
} from '#src/utils/wallet/trading/tradingUtils';

import { FIXTURE_ACCOUNT_OPTIONS } from './__fixtures__/tradingUtils';

describe('trading utils', () => {
    it('tradingGetAmountLabels', () => {
        expect(tradingGetAmountLabels({ type: 'sell', amountInCrypto: true })).toEqual({
            inputLabel: 'TR_TRADING_YOU_PAY',
            offerLabel: 'TR_TRADING_YOU_GET',
            labelComparatorOffer: 'TR_TRADING_YOU_WILL_GET',
            sendLabel: 'TR_TRADING_YOU_GET',
            receiveLabel: 'TR_TRADING_YOU_PAY',
        });

        expect(tradingGetAmountLabels({ type: 'sell', amountInCrypto: false })).toEqual({
            inputLabel: 'TR_TRADING_YOU_GET',
            offerLabel: 'TR_TRADING_YOU_PAY',
            labelComparatorOffer: 'TR_TRADING_YOU_WILL_PAY',
            sendLabel: 'TR_TRADING_YOU_GET',
            receiveLabel: 'TR_TRADING_YOU_PAY',
        });

        expect(tradingGetAmountLabels({ type: 'buy', amountInCrypto: true })).toEqual({
            inputLabel: 'TR_TRADING_YOU_GET',
            offerLabel: 'TR_TRADING_YOU_PAY',
            labelComparatorOffer: 'TR_TRADING_YOU_WILL_PAY',
            sendLabel: 'TR_TRADING_YOU_PAY',
            receiveLabel: 'TR_TRADING_YOU_GET',
        });

        expect(tradingGetAmountLabels({ type: 'buy', amountInCrypto: false })).toEqual({
            inputLabel: 'TR_TRADING_YOU_PAY',
            offerLabel: 'TR_TRADING_YOU_GET',
            labelComparatorOffer: 'TR_TRADING_YOU_WILL_GET',
            sendLabel: 'TR_TRADING_YOU_PAY',
            receiveLabel: 'TR_TRADING_YOU_GET',
        });

        expect(tradingGetAmountLabels({ type: 'exchange', amountInCrypto: false })).toEqual({
            inputLabel: 'TR_TRADING_SWAP_AMOUNT',
            offerLabel: 'TR_TRADING_YOU_GET',
            labelComparatorOffer: 'TR_TRADING_YOU_WILL_GET',
            sendLabel: 'TR_TRADING_YOU_PAY',
            receiveLabel: 'TR_TRADING_YOU_GET',
        });
    });

    it('tradingGetRoundedFiatAmount', () => {
        expect(tradingGetRoundedFiatAmount('0.23923')).toBe('0.24');
        expect(tradingGetRoundedFiatAmount('0.24423')).toBe('0.24');
        expect(tradingGetRoundedFiatAmount('0.2')).toBe('0.20');
        expect(tradingGetRoundedFiatAmount(undefined)).toBe('');
        expect(tradingGetRoundedFiatAmount('293SAsdj2')).toBe(''); // NaN
    });

    it('tradingGetAccountLabel', () => {
        expect(tradingGetAccountLabel('BTC', true)).toBe('sat');
        expect(tradingGetAccountLabel('BTC', false)).toBe('BTC');
        expect(tradingGetAccountLabel('USDT', true)).toBe('USDT');
        expect(tradingGetAccountLabel('USDT', false)).toBe('USDT');
    });

    it('resolveAddressAndToken - testing correct returning value fot setting FormState to send currency', () => {
        FIXTURE_ACCOUNT_OPTIONS.forEach(({ option, result }) => {
            expect(resolveAddressAndToken(option.account, option.tokenContractAddress)).toEqual(
                result,
            );
        });
    });

    describe('getBuyReceiveExtraFieldDescription', () => {
        it.each([
            [getCryptoId(asNetworkSymbol('xrp')), 'number'],
            [getCryptoId(asNetworkSymbol('xlm')), 'text'],
            [getCryptoId(asNetworkSymbol('xlm'), 'USDC'), 'text'],
        ])('describes the field of %s', (cryptoId, type) => {
            expect(getBuyReceiveExtraFieldDescription(cryptoId, 'Memo/Destination tag')).toEqual({
                name: 'Memo/Destination tag',
                description: 'Memo/Destination tag',
                required: false,
                type,
            });
        });

        it.each([
            ['a network without an extra field', getCryptoId(asNetworkSymbol('btc'))],
            [
                'a token on such a network',
                getCryptoId(asNetworkSymbol('eth'), '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'),
            ],
            ['no asset', undefined],
        ])('describes nothing for %s', (_, cryptoId) => {
            expect(
                getBuyReceiveExtraFieldDescription(cryptoId, 'Memo/Destination tag'),
            ).toBeUndefined();
        });
    });

    describe('buildHttpReceiverRedirectUrl', () => {
        it('appends token query for HTTP receiver address', () => {
            expect(
                buildHttpReceiverRedirectUrl(
                    { url: 'http://127.0.0.1:21335/buy-redirect', token: 'tk-1' },
                    '/coinmarket-redirect/foo',
                ),
            ).toBe('http://127.0.0.1:21335/buy-redirect?p=%2Fcoinmarket-redirect%2Ffoo&token=tk-1');
        });

        it('omits token query for deeplink (empty token)', () => {
            expect(
                buildHttpReceiverRedirectUrl(
                    { url: 'trezorsuite://buy-redirect', token: '' },
                    '/coinmarket-redirect/foo',
                ),
            ).toBe('trezorsuite://buy-redirect?p=%2Fcoinmarket-redirect%2Ffoo');
        });
    });

    describe('getComposeAddressPlaceholder', () => {
        describe('bitcoin', () => {
            it('returns change address as fallback when no device is provided', async () => {
                const account = {
                    networkType: 'bitcoin',
                    symbol: 'btc',
                    addresses: {
                        change: [{ address: 'bc1qChangeAddress' }],
                    },
                } as unknown as Account;

                const network = getNetwork('btc');

                const result = await getComposeAddressPlaceholder(account, network);

                expect(result).toBe('bc1qChangeAddress');
            });
        });

        describe('ethereum', () => {
            it('returns empty string', async () => {
                const ethereumAccount = {
                    networkType: 'ethereum',
                    descriptor: asAccountDescriptor('0xEthAddress'),
                } as unknown as Account;

                const result = await getComposeAddressPlaceholder(ethereumAccount, {} as Network);

                expect(result).toBe('');
            });
        });

        describe('cardano', () => {
            it('returns empty string', async () => {
                const cardanoAccount = {
                    networkType: 'cardano',
                    descriptor: asAccountDescriptor('addr1CardanoAddress'),
                } as unknown as Account;

                const result = await getComposeAddressPlaceholder(cardanoAccount, {} as Network);

                expect(result).toBe('');
            });
        });

        describe.each([
            { networkType: 'solana', descriptor: 'SolanaAddress123' },
            { networkType: 'ripple', descriptor: 'rRippleAddress123' },
            { networkType: 'stellar', descriptor: 'GStellarAddress123' },
        ] as const)('$networkType', ({ networkType, descriptor }) => {
            it('returns account descriptor', async () => {
                const account = {
                    networkType,
                    descriptor: asAccountDescriptor(descriptor),
                } as unknown as Account;

                const result = await getComposeAddressPlaceholder(account, {} as Network);

                expect(result).toBe(descriptor);
            });
        });

        it('returns empty string for tron (fee uses compose context recipient)', async () => {
            const account = mockWalletAccount({
                symbol: asNetworkSymbol('trx'),
                descriptor: asAccountDescriptor('TTronAddress123'),
            });

            const result = await getComposeAddressPlaceholder(account, {} as Network);

            expect(result).toBe('');
        });
    });

    describe('getRedirectFeeHash', () => {
        const composed: TradingComposedTransactionInfo['composed'] = {
            fee: '10',
            feePerByte: '1',
            maxFeePerGas: '2',
            maxPriorityFeePerGas: '3',
            feeLimit: '4',
        };
        const composedInfo: TradingComposedTransactionInfo = { selectedFee: 'normal', composed };

        it('returns nothing without a composed transaction', () => {
            expect(getRedirectFeeHash('bitcoin', { selectedFee: 'normal' })).toBe('');
        });

        it('sends the fee as custom for other networks', () => {
            expect(getRedirectFeeHash('bitcoin', composedInfo)).toBe('/custom/1/2/3/4');
        });

        it('keeps the normal fee level for solana', () => {
            expect(getRedirectFeeHash('solana', { ...composedInfo, selectedFee: 'custom' })).toBe(
                '/normal/1/2/3/4',
            );
        });

        it.each([
            ['normal', '/normal/1/2/3/4'],
            ['custom', '/custom/1/2/3/4'],
        ] as const)('keeps the %s fee level for tron', (selectedFee, expected) => {
            expect(getRedirectFeeHash('tron', { ...composedInfo, selectedFee })).toBe(expected);
        });

        it('omits the fee limit when it is not set', () => {
            expect(
                getRedirectFeeHash('bitcoin', {
                    ...composedInfo,
                    composed: { ...composed, feeLimit: undefined },
                }),
            ).toBe('/custom/1/2/3');
        });
    });
});
