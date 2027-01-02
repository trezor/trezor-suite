import { combineReducers } from '@reduxjs/toolkit';

import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type FeeInfo } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAmountSubunit } from '@suite-common/wallet-utils';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type ComposeYieldDepositTransactionThunkState,
    composeYieldDepositTransactionThunk,
} from './yieldDepositThunks';
import { accountsInitialState } from '../../accounts/accountsReducer';
import { fetchAllowance } from '../../allowance/fetchAllowance';
import { blockchainInitialState } from '../../blockchain/blockchainReducer';
import { feesReducer } from '../../fees/feesReducer';
import { ethereumGetCurrentNonceThunk } from '../../send/sendFormEthereumThunks';
import { transactionsInitialState } from '../../transactions/transactionsReducer';
import { estimateYieldFeeLevel } from '../utils/yieldFeeEstimation';
import { type YieldFlowResolvedData } from '../yieldTypes';

jest.mock('../../allowance/fetchAllowance', () => ({
    fetchAllowance: jest.fn(),
}));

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
const VAULT_ADDRESS = '0xd63070114470f685b75B74D60EEc7c1113d33a3D';

const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    descriptor: asAccountDescriptor(OWNER_ADDRESS),
    deviceState: 'mock@device:0',
});

const flowData = {
    account,
    vault: {
        id: `eth-${VAULT_ADDRESS}`,
        chainId: 1,
        metadata: { underMaintenance: false, deprecated: false },
        status: { enter: true, exit: true },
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
        contractAddress: VAULT_ADDRESS,
    },
} as unknown as YieldFlowResolvedData;

const ethFeeInfo: FeeInfo = {
    blockHeight: 100,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [{ label: 'normal', feePerUnit: '1000000000', blocks: -1 }],
};

const initStore = () =>
    createTestCompositionRoot<void, ComposeYieldDepositTransactionThunkState>({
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

const usdtToken = {
    ...flowData.token,
    symbol: 'USDT',
    contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
};

describe(composeYieldDepositTransactionThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.mocked(fetchAllowance).mockResolvedValue(asAmountSubunit(new BigNumber('1000000')));
    });

    it.each([
        { token: usdtToken, allowance: '0', expected: 'approval-required' },
        { token: usdtToken, allowance: '999999', expected: 'revoke-required' },
        { token: flowData.token, allowance: '999999', expected: 'approval-required' },
    ])(
        'requires $expected for $token.symbol with $allowance subunits approved',
        async ({ token, allowance, expected }) => {
            jest.mocked(fetchAllowance).mockResolvedValue(
                asAmountSubunit(new BigNumber(allowance)),
            );

            const result = await initStore()
                .dispatch(
                    composeYieldDepositTransactionThunk({
                        flowData: { ...flowData, token },
                        amount: '1',
                    }),
                )
                .unwrap();

            expect(fetchAllowance).toHaveBeenCalledWith({
                owner: OWNER_ADDRESS,
                spender: VAULT_ADDRESS,
                tokenContractAddress: token.contractAddress,
                coin: account.symbol,
            });
            expect(result).toEqual({ type: expected, spender: VAULT_ADDRESS });
            expect(ethereumGetCurrentNonceThunk).not.toHaveBeenCalled();
            expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
        },
    );

    it('rejects a vault on a different chain even with sufficient allowance', async () => {
        const vault = { ...flowData.vault, chainId: 8453 };

        const result = await initStore()
            .dispatch(
                composeYieldDepositTransactionThunk({
                    flowData: { ...flowData, vault },
                    amount: '1',
                }),
            )
            .unwrap();

        expect(result).toEqual({ type: 'error', reason: 'vault-chain-mismatch' });
        expect(estimateYieldFeeLevel).not.toHaveBeenCalled();
    });

    it('fails with fee-estimation-failed when gas estimation fails', async () => {
        (estimateYieldFeeLevel as jest.Mock).mockResolvedValue({
            success: false,
            error: 'Network error',
        });

        const store = initStore();
        const result = await store
            .dispatch(composeYieldDepositTransactionThunk({ flowData, amount: '1' }))
            .unwrap();

        expect(result).toEqual({ type: 'error', reason: 'fee-estimation-failed' });
    });

    it('deposits the exact approved asset amount with the estimated gas limit', async () => {
        (estimateYieldFeeLevel as jest.Mock).mockResolvedValue({
            success: true,
            payload: { feeLimit: '750000' },
        });

        const store = initStore();
        const result = await store
            .dispatch(composeYieldDepositTransactionThunk({ flowData, amount: '1' }))
            .unwrap();

        expect(result.type).toBe('action-ready');

        if (result.type === 'action-ready') {
            const transaction = JSON.parse(result.unsignedTransaction);
            expect(transaction).toMatchObject({ to: VAULT_ADDRESS, gasLimit: '0xb71b0' });
            expect(Calldata.evm.erc4626.deposit.decode(transaction.data)).toEqual({
                assets: 1_000_000n,
                receiver: OWNER_ADDRESS.toLowerCase(),
            });
        }

        expect(ethereumGetCurrentNonceThunk).toHaveBeenCalledWith({
            selectedAccount: account,
            fetchConfirmedNonce: true,
        });
    });
});
