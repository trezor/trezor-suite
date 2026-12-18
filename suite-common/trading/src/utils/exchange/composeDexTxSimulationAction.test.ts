import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { composeDexTxSimulationAction } from './composeDexTxSimulationAction';

const SOURCE_ORIGIN = 'https://example.com';
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

const typedData = {
    primaryType: 'Order',
    types: {
        EIP712Domain: [{ name: 'name', type: 'string' }],
        Order: [{ name: 'salt', type: 'uint256' }],
    },
    domain: { name: '1inch Aggregation Router' },
    message: { salt: '1' },
};

const dexTx: NonNullable<ExchangeTrade['dexTx']> = {
    from: account.descriptor,
    to: '0x111111125421ca6dc452d289314280a0f8842a65',
    data: '',
    value: '0',
};

const quote: ExchangeTrade = {
    send: 'ethereum--0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48' as CryptoId,
    sendStringAmount: '10',
    receive: 'ethereum' as CryptoId,
    receiveStringAmount: '0.004',
    rate: 0.0004,
    min: 0,
    max: 'NONE',
    fee: 'UNKNOWN',
    exchange: '1inchfusion',
    isDex: true,
    status: 'CONFIRM',
    dexTx,
    signData: { type: 'eip712-typed-data', data: typedData },
};

describe('composeDexTxSimulationAction', () => {
    it('simulates the EIP-712 order of a CONFIRM quote instead of its placeholder transaction', () => {
        const action = composeDexTxSimulationAction({
            quote,
            account,
            sourceOrigin: SOURCE_ORIGIN,
        });

        expect(action).toEqual({
            method: 'ethereumSignTypedData',
            fromAddress: account.descriptor,
            sourceOrigin: SOURCE_ORIGIN,
            payload: { path: account.path, metamask_v4_compat: true, data: typedData },
        });
    });

    it('simulates the transaction from the signing account, not from the provider sender', () => {
        const transactionQuote: ExchangeTrade = {
            ...quote,
            signData: undefined,
            dexTx: { ...dexTx, from: '0x000000000000000000000000000000000000dead' },
        };

        const action = composeDexTxSimulationAction({
            quote: transactionQuote,
            account,
            sourceOrigin: SOURCE_ORIGIN,
        });

        expect(action).toMatchObject({
            method: 'ethereumSignTransaction',
            fromAddress: account.descriptor,
        });
    });
});
