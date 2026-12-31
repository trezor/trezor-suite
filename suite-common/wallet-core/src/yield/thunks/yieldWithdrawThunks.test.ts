import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type FeeInfo } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ComposeYieldWithdrawTransactionThunkState,
    composeYieldWithdrawTransactionThunk,
} from './yieldWithdrawThunks';
import { accountsInitialState } from '../../accounts/accountsReducer';
import { blockchainInitialState } from '../../blockchain/blockchainReducer';
import { feesReducer } from '../../fees/feesReducer';
import { transactionsInitialState } from '../../transactions/transactionsReducer';
import { estimateYieldFeeLevel } from '../utils/yieldFeeEstimation';
import { type YieldFlowResolvedData } from '../yieldTypes';

jest.mock('../utils/yieldFeeEstimation', () => ({
    estimateYieldFeeLevel: jest.fn(),
}));

jest.mock('../../send/sendFormEthereumThunks', () => ({
    ethereumGetCurrentNonceThunk: jest.fn(() => () => {
        const result = { nonce: '5', confirmedNonce: '5' };

        return Object.assign(Promise.resolve(result), {
            unwrap: () => Promise.resolve(result),
        });
    }),
}));

const OWNER_ADDRESS = '0x1f9090aaE28b8a3dCeaDf281B0F12828e676c326';
const RECEIPT_TOKEN_ADDRESS = '0xd63070114470f685b75B74D60EEc7c1113d33a3D';
const VAULT_OUTPUT_TOKEN_ADDRESS = '0x83F20F44975D03b1b09e64809B757c47f942BEeA';

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor(OWNER_ADDRESS),
    deviceState: 'mock@device:0',
});

const buildFlowData = (overrides: Record<string, unknown> = {}) =>
    ({
        account,
        vault: {
            id: `eth-${VAULT_OUTPUT_TOKEN_ADDRESS}`,
            chainId: 1,
            status: { enter: true, exit: true },
            outputToken: { address: VAULT_OUTPUT_TOKEN_ADDRESS },
        },
        token: {
            networkSymbol: 'eth',
            symbol: 'usdc',
            decimals: 6,
            contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
            balance: '100',
        },
        receiptToken: {
            networkSymbol: 'eth',
            symbol: 'musdc',
            decimals: 18,
            contractAddress: RECEIPT_TOKEN_ADDRESS,
        },
        ...overrides,
    }) as unknown as YieldFlowResolvedData;

const ethFeeInfo: FeeInfo = {
    blockHeight: 100,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [{ label: 'normal', feePerUnit: '1000000000', blocks: -1 }],
};

const initStore = () =>
    createTestCompositionRoot<void, ComposeYieldWithdrawTransactionThunkState>({
        reducer: combineReducers({
            wallet: combineReducers({
                accounts: () => accountsInitialState,
                blockchain: () => blockchainInitialState,
                fees: feesReducer,
                transactions: () => transactionsInitialState,
            }),
        }),
        preloadedState: {
            wallet: {
                accounts: accountsInitialState,
                blockchain: blockchainInitialState,
                fees: { eth: { status: 'loaded', data: ethFeeInfo } },
                transactions: transactionsInitialState,
            },
        },
    }).services.store;

const composeWithdraw = async (
    payload: Parameters<typeof composeYieldWithdrawTransactionThunk>[0],
) => {
    const store = initStore();

    return await store.dispatch(composeYieldWithdrawTransactionThunk(payload)).unwrap();
};

describe(composeYieldWithdrawTransactionThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        (estimateYieldFeeLevel as jest.Mock).mockResolvedValue({
            success: true,
            payload: { feeLimit: '750000' },
        });
    });

    it.each([
        { operation: 'withdraw', expected: { assets: 1_000_000n } },
        { operation: 'redeem', expected: { shares: 1_000_000_000_000_000_000n } },
    ] as const)(
        'composes $operation in the correct units for the owner',
        async ({ operation, expected }) => {
            const result = await composeWithdraw({
                flowData: buildFlowData(),
                amount: '1',
                operation,
            });

            expect(result.type).toBe('action-ready');
            if (result.type !== 'action-ready') return;

            const transaction = JSON.parse(result.unsignedTransaction);
            expect(transaction).toMatchObject({
                to: RECEIPT_TOKEN_ADDRESS,
                gasLimit: '0xb71b0',
                nonce: 5,
            });
            expect(Calldata.evm.erc4626[operation].decode(transaction.data)).toEqual({
                ...expected,
                owner: OWNER_ADDRESS.toLowerCase(),
                receiver: OWNER_ADDRESS.toLowerCase(),
            });
        },
    );

    it('falls back to the vault output token when the receipt token has no contract address', async () => {
        const result = await composeWithdraw({
            flowData: buildFlowData({
                receiptToken: {
                    networkSymbol: 'eth',
                    symbol: 'musdc',
                    decimals: 18,
                    contractAddress: null,
                },
            }),
            amount: '1',
            operation: 'withdraw',
        });

        expect(result.type).toBe('action-ready');

        if (result.type === 'action-ready') {
            expect(JSON.parse(result.unsignedTransaction).to).toBe(VAULT_OUTPUT_TOKEN_ADDRESS);
        }
    });

    it('rejects a paused exit before fee estimation', async () => {
        const flowData = buildFlowData();
        const result = await composeWithdraw({
            flowData: {
                ...flowData,
                vault: { ...flowData.vault, status: { enter: true, exit: false } },
            },
            amount: '1',
            operation: 'redeem',
        });
        expect(result).toEqual({ type: 'error', reason: 'withdrawal-unavailable' });
        expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
    });

    it.each([
        { operation: 'withdraw', amount: '5.000001' },
        { operation: 'redeem', amount: '4.000000000000000001' },
    ] as const)(
        'rejects $operation above the vault liquidity before fee estimation',
        async ({ operation, amount }) => {
            const flowData = buildFlowData();
            const token = {
                network: 'ethereum',
                symbol: 'USDC',
                name: 'USD Coin',
                address: flowData.token.contractAddress,
                decimals: 6,
            };
            const outputToken = {
                network: 'ethereum',
                symbol: 'musdc',
                name: 'Vault USDC',
                address: VAULT_OUTPUT_TOKEN_ADDRESS,
                decimals: 18,
            };
            const result = await composeWithdraw({
                flowData: buildFlowData({
                    vault: {
                        ...flowData.vault,
                        network: 'ethereum',
                        token,
                        outputToken,
                        state: {
                            liquidityState: { token, liquidity: '5' },
                            pricePerShareState: {
                                shareToken: outputToken,
                                quoteToken: token,
                                price: '1.25',
                            },
                        },
                    },
                }),
                operation,
                amount,
            });

            expect(result).toEqual({ type: 'error', reason: 'withdrawal-unavailable' });
            expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
        },
    );

    it('fails when no vault address can be resolved', async () => {
        const result = await composeWithdraw({
            flowData: buildFlowData({
                vault: { id: 'eth-vault', chainId: 1 },
                receiptToken: {
                    networkSymbol: 'eth',
                    symbol: 'musdc',
                    decimals: 18,
                    contractAddress: null,
                },
            }),
            amount: '1',
            operation: 'withdraw',
        });

        expect(result).toEqual({ type: 'error', reason: 'missing-vault-address' });
        expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
    });

    it('fails when the vault lives on another chain', async () => {
        const result = await composeWithdraw({
            flowData: buildFlowData({
                vault: {
                    id: `eth-${VAULT_OUTPUT_TOKEN_ADDRESS}`,
                    chainId: 137,
                    outputToken: { address: VAULT_OUTPUT_TOKEN_ADDRESS },
                },
            }),
            amount: '1',
            operation: 'withdraw',
        });

        expect(result).toEqual({ type: 'error', reason: 'vault-chain-mismatch' });
        expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
    });

    it('fails for a non-EVM account', async () => {
        const bitcoinAccount = mockWalletAccount({
            symbol: asNetworkSymbol('btc'),
            deviceState: 'mock@device:0',
        });

        const result = await composeWithdraw({
            flowData: buildFlowData({ account: bitcoinAccount }),
            amount: '1',
            operation: 'withdraw',
        });

        expect(result).toEqual({ type: 'error', reason: 'unsupported-network' });
    });

    it('fails when the fee estimation fails', async () => {
        (estimateYieldFeeLevel as jest.Mock).mockResolvedValue({
            success: false,
            error: 'fee-estimation-failed',
        });

        const result = await composeWithdraw({
            flowData: buildFlowData(),
            amount: '1',
            operation: 'withdraw',
        });

        expect(result).toEqual({ type: 'error', reason: 'fee-estimation-failed' });
    });
});
