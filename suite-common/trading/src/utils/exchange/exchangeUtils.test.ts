import { type BtcSwapComposeTemplate, type CryptoId } from 'invity-api';

import { type Network } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { buildApprovalTransactionData } from '@suite-common/wallet-utils';
import TrezorConnect from '@trezor/connect';

import {
    deriveBitcoinSwapFromAddresses,
    getApprovalStatus,
    getDexEstimationData,
    getDisplayNetworkFee,
    getProviderTransactionDeadline,
    hasEip712SignDataType,
    hasExpiringProviderTransaction,
    hasFixedPsbtFee,
    requiresErc20Approval,
    requiresTokenApproval,
} from './exchangeUtils';

jest.mock('@trezor/connect', () => ({
    ...jest.requireActual('@trezor/connect'),
    composeTransaction: jest.fn(),
}));

const USDT_CRYPTO_ID = 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId;
const DAI_CRYPTO_ID = 'ethereum--0x6b175474e89094c44da98b954eedeac495271d0f' as CryptoId;
const USDT_SOLANA_CRYPTO_ID = 'solana--Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB' as CryptoId;
const USDC_BASE_CRYPTO_ID = 'base--0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' as CryptoId;

describe('requiresErc20Approval', () => {
    it('should return false when no crypto id is provided', () => {
        expect(requiresErc20Approval(undefined)).toBe(false);
    });

    it('should return true for an ERC-20 token', () => {
        expect(requiresErc20Approval(USDT_CRYPTO_ID)).toBe(true);
    });

    it('should return true for a token on another EVM network', () => {
        expect(requiresErc20Approval(USDC_BASE_CRYPTO_ID)).toBe(true);
    });

    it('should return false for a native EVM coin', () => {
        expect(requiresErc20Approval('ethereum' as CryptoId)).toBe(false);
    });

    it('should return false for a native EVM coin addressed by the zero contract', () => {
        expect(
            requiresErc20Approval('base--0x0000000000000000000000000000000000000000' as CryptoId),
        ).toBe(false);
    });

    it('should return false for a non-EVM network, both native and token', () => {
        expect(requiresErc20Approval('solana' as CryptoId)).toBe(false);
        expect(requiresErc20Approval(USDT_SOLANA_CRYPTO_ID)).toBe(false);
    });
});

describe('requiresTokenApproval', () => {
    it('should return false when no quote is provided', () => {
        const result = requiresTokenApproval(undefined);
        expect(result).toBe(false);
    });

    it('should return false for CEX quotes', () => {
        const quote = {
            orderId: 'test-order',
            isDex: false,
            send: 'ethereum' as CryptoId,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });

    it('should return false when sending native EVM token (ETH)', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: 'ethereum' as CryptoId,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });

    it('should return false when send is not specified', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });

    it('should return false when sending native SOL', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: 'solana' as CryptoId,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });

    it('should return false when sending an SPL token', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_SOLANA_CRYPTO_ID,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });

    it('should return true for DEX quotes with ERC-20 tokens', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(true);
    });

    it.each(['simpleTransfer', 'transferWithMemo'] as const)(
        'should return false for DEX quotes with ERC-20 tokens when txKind is %s',
        txKind => {
            const quote = {
                orderId: 'test-order',
                isDex: true,
                send: USDT_CRYPTO_ID,
                txKind,
            };
            const result = requiresTokenApproval(quote);
            expect(result).toBe(false);
        },
    );

    it('should return true for DEX quotes with ERC-20 tokens when txKind is contractCall', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
            txKind: 'contractCall' as const,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(true);
    });

    it('should return true for DEX quotes with ERC-20 tokens when EIP-712 sign data is missing', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'SIGN_DATA' as const,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(true);
    });

    it('should return true for DEX quotes with ERC-20 tokens when sign data is not EIP-712', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'SIGN_DATA' as const,
            signData: {
                type: 'slip24',
                data: {},
            } as any,
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(true);
    });

    it('should return false for DEX quotes with ERC-20 tokens when status is SIGN_DATA with EIP-712 data', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'SIGN_DATA' as const,
            signData: {
                type: 'eip712-typed-data' as const,
                data: {},
            },
        };
        const result = requiresTokenApproval(quote);
        expect(result).toBe(false);
    });
});

describe('getApprovalStatus', () => {
    it('should return null when no quote is provided', () => {
        const result = getApprovalStatus(undefined);
        expect(result).toBe(null);
    });

    it('should return "approved" when quote has preapprovedStringAmount and is not APPROVAL_REQ', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0.001',
            isDex: true,
            send: DAI_CRYPTO_ID,
            status: 'CONFIRM' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('approved');
    });

    it('should return "not_needed" when quote is CONFIRM without preapprovedStringAmount', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0',
            isDex: true,
            send: DAI_CRYPTO_ID,
            status: 'CONFIRM' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('not_needed');
    });

    it('should return "not_needed" when quote is APPROVAL_REQ with simpleTransfer txKind', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'APPROVAL_REQ' as const,
            txKind: 'simpleTransfer' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('not_needed');
    });

    it('should return "needs_approval" when quote is APPROVAL_REQ and preapprovedStringAmount is zero with decimals', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0.00',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'APPROVAL_REQ' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_approval');
    });

    it('should return "approved" when quote has preapprovedStringAmount !== "0" without status', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0.001',
            isDex: true,
            send: DAI_CRYPTO_ID,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('approved');
    });

    it('should return "needs_increase" when quote has preapprovedStringAmount !== "0" and status is APPROVAL_REQ', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0.001',
            isDex: true,
            send: DAI_CRYPTO_ID,
            status: 'APPROVAL_REQ' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_increase');
    });

    it('should return "needs_revoke" when quote has preapprovedStringAmount !== "0" and status is APPROVAL_REQ and tokenSupportsIncreasingAllowance is false', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0.001',
            isDex: true,
            send: USDT_CRYPTO_ID,
            status: 'APPROVAL_REQ' as const,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_revoke');
    });

    it('should return "needs_approval" when preapprovedStringAmount is "0" and isDex is true', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: '0',
            isDex: true,
            send: DAI_CRYPTO_ID,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_approval');
    });

    it('should return "needs_approval" when quote is DEX', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: undefined,
            isDex: true,
            send: DAI_CRYPTO_ID,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_approval');
    });

    it('should return "not_needed" for regular quote', () => {
        const quote = {
            orderId: 'test-order',
            preapprovedStringAmount: undefined,
            isDex: false,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('not_needed');
    });

    it('should return "not_needed" for quote with SIGN_DATA status and EIP-712 data', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: DAI_CRYPTO_ID,
            status: 'SIGN_DATA' as const,
            signData: {
                type: 'eip712-typed-data' as const,
                data: {},
            },
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('not_needed');
    });

    it('should return "not_needed" for quote with SIGN_DATA status and non-EIP-712 data', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: DAI_CRYPTO_ID,
            status: 'SIGN_DATA' as const,
            signData: {
                type: 'slip24',
                data: {},
            } as any,
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('not_needed');
    });

    it('should return "needs_approval" for quote with EIP-712 data without SIGN_DATA status', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: DAI_CRYPTO_ID,
            signData: {
                type: 'eip712-typed-data' as const,
                data: {},
            },
        };
        const result = getApprovalStatus(quote);
        expect(result).toBe('needs_approval');
    });
});

describe('getDexEstimationData', () => {
    const spender = '0x1231deb6f5749ef6ce6943a275a1d3e7486f4eae';
    const approveData = buildApprovalTransactionData({ spender, amount: '9475047' });

    const buildDexTx = (data: string) => ({
        from: '0x9cd02a26cd336d0fe784fb7995f6e5c9e3776258',
        to: '0xdac17f958d2ee523a2206206994597c13d831ec7',
        data,
        value: '0',
    });

    it('returns a zero-amount revoke calldata for a needs_revoke quote (USDT with existing allowance)', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
            preapprovedStringAmount: '0.001',
            status: 'APPROVAL_REQ' as const,
            dexTx: buildDexTx(approveData),
        };

        const result = getDexEstimationData(quote);
        expect(result).toBe(buildApprovalTransactionData({ spender, amount: '0' }));
        expect(result).not.toBe(approveData);
    });

    it('returns dexTx.data unchanged for a needs_increase quote (standard token supports increasing)', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: DAI_CRYPTO_ID,
            preapprovedStringAmount: '0.001',
            status: 'APPROVAL_REQ' as const,
            dexTx: buildDexTx(approveData),
        };

        expect(getDexEstimationData(quote)).toBe(approveData);
    });

    it('returns undefined when the quote has no dexTx', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: USDT_CRYPTO_ID,
        };

        expect(getDexEstimationData(quote)).toBeUndefined();
    });
});

describe('hasEip712SignDataType', () => {
    it('should return false when no quote is provided', () => {
        expect(hasEip712SignDataType(undefined)).toBe(false);
    });

    it('should return false for a CEX quote without signData', () => {
        const quote = { orderId: 'test-order', isDex: false };
        expect(hasEip712SignDataType(quote)).toBe(false);
    });

    it('should return false for a non-fusion DEX quote without signData', () => {
        const quote = {
            orderId: 'test-order',
            isDex: true,
            send: 'ethereum--0xdac17f958d2ee523a2206206994597c13d831ec7' as CryptoId,
        };
        expect(hasEip712SignDataType(quote)).toBe(false);
    });

    it('should return true for a quote with EIP-712 signData regardless of status', () => {
        const quote = {
            orderId: 'test-order',
            exchange: '1inchfusion',
            isDex: true,
            signData: {
                type: 'eip712-typed-data' as const,
                data: { primaryType: 'Order' },
            },
        };
        expect(hasEip712SignDataType(quote)).toBe(true);
    });
});

describe('hasFixedPsbtFee', () => {
    const dexTx = { from: 'from', to: 'to', data: 'cHNidP8B', value: '0' };

    it('should return true for a bitcoin DEX quote with a PSBT', () => {
        expect(hasFixedPsbtFee({ isDex: true, dexTx }, 'bitcoin')).toBe(true);
    });

    it('should return false for a bitcoin CEX quote', () => {
        expect(hasFixedPsbtFee({ isDex: false }, 'bitcoin')).toBe(false);
    });

    it('should return false for a bitcoin DEX quote without transaction data', () => {
        expect(hasFixedPsbtFee({ isDex: true, dexTx: { ...dexTx, data: '' } }, 'bitcoin')).toBe(
            false,
        );
    });

    it('should return false for an EVM DEX quote', () => {
        expect(hasFixedPsbtFee({ isDex: true, dexTx }, 'ethereum')).toBe(false);
    });

    it('should return false when no quote is provided', () => {
        expect(hasFixedPsbtFee(undefined, 'bitcoin')).toBe(false);
    });
});

describe('hasExpiringProviderTransaction', () => {
    const dexTx = { from: 'from', to: 'to', data: 'AQAAAAAA', value: '0' };

    it('should return true for a solana DEX quote with a serialized transaction', () => {
        expect(hasExpiringProviderTransaction({ isDex: true, dexTx }, 'solana')).toBe(true);
    });

    it('should return false for a solana DEX quote that is a plain transfer', () => {
        expect(
            hasExpiringProviderTransaction(
                { isDex: true, dexTx: { from: 'from', to: 'to', data: '', value: '1' } },
                'solana',
            ),
        ).toBe(false);
    });

    it('should return false for a solana CEX quote', () => {
        expect(hasExpiringProviderTransaction({ isDex: false }, 'solana')).toBe(false);
    });

    it('should return false for an EVM DEX quote with transaction data', () => {
        expect(hasExpiringProviderTransaction({ isDex: true, dexTx }, 'ethereum')).toBe(false);
    });

    it('should return false without a quote or a network type', () => {
        expect(hasExpiringProviderTransaction(undefined, 'solana')).toBe(false);
        expect(hasExpiringProviderTransaction({ isDex: true, dexTx }, undefined)).toBe(false);
    });
});

describe('getProviderTransactionDeadline', () => {
    const quote = { isDex: true, dexTx: { from: 'from', to: 'to', data: 'AQAAAAAA', value: '0' } };
    const selectedQuoteTimestamp = new Date('2026-10-23T10:00:00Z').getTime();

    it('should count the validity from the trade confirmation for a provider-built solana transaction', () => {
        expect(
            getProviderTransactionDeadline({
                quote,
                networkType: 'solana',
                selectedQuoteTimestamp,
            }),
        ).toBe(selectedQuoteTimestamp + 30_000);
    });

    it('should return undefined without a confirmation timestamp', () => {
        expect(
            getProviderTransactionDeadline({
                quote,
                networkType: 'solana',
                selectedQuoteTimestamp: undefined,
            }),
        ).toBeUndefined();
    });

    it('should return undefined for a quote without a provider-built transaction', () => {
        expect(
            getProviderTransactionDeadline({
                quote: { isDex: false },
                networkType: 'solana',
                selectedQuoteTimestamp,
            }),
        ).toBeUndefined();
    });
});

describe('getDisplayNetworkFee', () => {
    it('should return the original fee for a non-gasless quote', () => {
        const quote = { orderId: 'test-order', isDex: false };
        expect(getDisplayNetworkFee(quote, '12345')).toBe('12345');
    });

    it('should return "0" for an EIP-712-signed (gasless) quote', () => {
        const quote = {
            orderId: 'test-order',
            exchange: '1inchfusion',
            isDex: true,
            signData: {
                type: 'eip712-typed-data' as const,
                data: { primaryType: 'Order' },
            },
        };
        expect(getDisplayNetworkFee(quote, '12345')).toBe('0');
    });
});

describe('deriveBitcoinSwapFromAddresses', () => {
    const account = {
        networkType: 'bitcoin',
        addresses: {
            unused: [{ address: 'unused-address', path: "m/44'/0'/0'/0/0" }],
            used: [{ address: 'used-address', path: "m/44'/0'/0'/0/1" }],
            change: [{ address: 'change-address', path: "m/44'/0'/0'/1/0" }],
        },
        utxo: [{ address: 'used-address', path: "m/44'/0'/0'/0/1", txid: 'abc', vout: 0 }],
        availableBalance: '10000',
        path: "m/44'/0'/0'",
    } as unknown as Account;

    const network = {
        symbol: 'btc',
        decimals: 8,
    } as unknown as Network;

    const defaultOpreturnHex =
        '3078306632656166663639313734646264333963366533346661366465653966326266626566663363313139366462303666636238356339313364376531663466643d7c6c6966696351';

    const btcSwapComposeTemplateWithPercent = (
        percent: number,
        dataHex = defaultOpreturnHex,
    ): BtcSwapComposeTemplate => ({
        extraOutputs: [
            { type: 'opreturn', dataHex },
            { type: 'payment', amount: { kind: 'percent', value: percent } },
            { type: 'payment', amount: { kind: 'percent', value: percent } },
        ],
    });

    beforeEach(() => {
        jest.clearAllMocks();
        (TrezorConnect.composeTransaction as jest.Mock).mockResolvedValue({
            success: true,
            payload: [
                {
                    type: 'final',
                    inputs: [{ prev_hash: 'abc', prev_index: 0 }],
                    outputs: [{ amount: '5000' }],
                },
            ],
        });
    });

    it('should return undefined if btcSwapComposeTemplate is not provided', async () => {
        const result = await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.0001',
            decimals: 8,
        });

        expect(result).toBeUndefined();
        expect(TrezorConnect.composeTransaction).not.toHaveBeenCalled();
    });

    it('should compose extraOutputs with percent amounts relative to send amount', async () => {
        const result = await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.0001',
            decimals: 8,
            btcSwapComposeTemplate: btcSwapComposeTemplateWithPercent(2),
        });

        expect(result).toEqual({
            addresses: ['used-address'],
            amount: '5000',
        });
        expect(TrezorConnect.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                outputs: [
                    { type: 'payment', amount: '10000', address: 'unused-address' },
                    { type: 'opreturn', dataHex: defaultOpreturnHex },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                ],
            }),
        );
    });

    it('should compose extraOutputs with a custom percent', async () => {
        await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.0001',
            decimals: 8,
            btcSwapComposeTemplate: btcSwapComposeTemplateWithPercent(5, 'custom_opreturn'),
        });

        expect(TrezorConnect.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                outputs: [
                    { type: 'payment', amount: '10000', address: 'unused-address' },
                    { type: 'opreturn', dataHex: 'custom_opreturn' },
                    { type: 'payment', amount: '500', address: 'unused-address' },
                    { type: 'payment', amount: '500', address: 'unused-address' },
                ],
            }),
        );
    });

    it('should compose extraOutputs with sats amounts and preserve output order', async () => {
        await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.0001',
            decimals: 8,
            btcSwapComposeTemplate: {
                extraOutputs: [
                    { type: 'payment', amount: { kind: 'sats', value: '123' } },
                    { type: 'opreturn', dataHex: 'custom_opreturn' },
                ],
            },
        });

        expect(TrezorConnect.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                outputs: [
                    { type: 'payment', amount: '10000', address: 'unused-address' },
                    { type: 'payment', amount: '123', address: 'unused-address' },
                    { type: 'opreturn', dataHex: 'custom_opreturn' },
                ],
            }),
        );
    });

    it('should compose send-max with percent amounts relative to available balance, ignoring a stale send amount', async () => {
        await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.5',
            decimals: 8,
            setMaxOutputId: 0,
            btcSwapComposeTemplate: btcSwapComposeTemplateWithPercent(2),
        });

        expect(TrezorConnect.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                outputs: [
                    { type: 'send-max', address: 'unused-address' },
                    { type: 'opreturn', dataHex: defaultOpreturnHex },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                ],
            }),
        );
    });

    it('should treat sendStringAmount as satoshis when shouldSendInSats is true', async () => {
        await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '10000',
            decimals: 8,
            shouldSendInSats: true,
            btcSwapComposeTemplate: btcSwapComposeTemplateWithPercent(2),
        });

        expect(TrezorConnect.composeTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                outputs: [
                    { type: 'payment', amount: '10000', address: 'unused-address' },
                    { type: 'opreturn', dataHex: defaultOpreturnHex },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                    { type: 'payment', amount: '200', address: 'unused-address' },
                ],
            }),
        );
    });

    it('should return undefined when no input address can be derived', async () => {
        (TrezorConnect.composeTransaction as jest.Mock).mockResolvedValue({
            success: true,
            payload: [
                {
                    type: 'final',
                    inputs: [{ prev_hash: 'unknown', prev_index: 99 }],
                    outputs: [{ amount: '5000' }],
                },
            ],
        });

        const result = await deriveBitcoinSwapFromAddresses({
            account,
            network,
            sendStringAmount: '0.0001',
            decimals: 8,
            btcSwapComposeTemplate: btcSwapComposeTemplateWithPercent(2),
        });

        expect(result).toBeUndefined();
    });
});

describe('getApprovalStatus with the chain allowance', () => {
    const quote = {
        orderId: 'test-order',
        preapprovedStringAmount: '50',
        isDex: true,
        send: USDT_CRYPTO_ID,
        status: 'APPROVAL_REQ' as const,
    };

    it('needs a plain approval when the chain reports no allowance despite the provider', () => {
        expect(getApprovalStatus(quote, '0')).toBe('needs_approval');
    });

    it('needs a revoke when the chain reports an allowance the provider does not know', () => {
        expect(getApprovalStatus({ ...quote, preapprovedStringAmount: '0' }, '50')).toBe(
            'needs_revoke',
        );
    });

    it('is approved when the chain reports an allowance for a confirmed quote', () => {
        expect(
            getApprovalStatus({ ...quote, preapprovedStringAmount: '0', status: 'CONFIRM' }, '50'),
        ).toBe('approved');
    });
});

describe('getDexEstimationData with the chain allowance', () => {
    const spender = '0x1231deb6f5749ef6ce6943a275a1d3e7486f4eae';
    const approveData = buildApprovalTransactionData({ spender, amount: '1' });
    const quote = {
        orderId: 'test-order',
        preapprovedStringAmount: '0',
        isDex: true,
        send: USDT_CRYPTO_ID,
        status: 'APPROVAL_REQ' as const,
        dexTx: { from: '0xowner', to: '0xtoken', value: '0', data: approveData },
    };

    it('estimates a revoke when the chain reports an allowance for a token that cannot increase it', () => {
        expect(getDexEstimationData(quote, '50')).toBe(
            buildApprovalTransactionData({ spender, amount: '0' }),
        );
    });

    it('estimates the approval when the chain reports no allowance', () => {
        expect(getDexEstimationData({ ...quote, preapprovedStringAmount: '50' }, '0')).toBe(
            approveData,
        );
    });
});
