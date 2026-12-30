import { TrezorBlockchain } from '@trezor/blockchain-core';
import { type InternalTransfer } from '@trezor/blockchain-link-types';
import { type AccountInfo, type OkWithDevice } from '@trezor/connect-common';
import { type SerializedError } from '@trezor/connect-common/src/constants/errors';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type Err, type Result } from '@trezor/type-utils';

import {
    getChangedInternalTxFixture,
    getEthNetworkForWalletSdkFixture,
    getInstantStakeTypeFixture,
    getStakeFormsDefaultValuesFixture,
    simulateUnstakeFixture,
    transformTxFixtures,
} from './__fixtures__/ethereumStaking';
import {
    buildStakeData,
    buildUnstakeData,
    getChangedInternalTx,
    getEthNetworkForWalletSdk,
    getInstantStakeType,
    getStakeFormsDefaultValues,
    getUnstakeAmountFromCalldata,
    simulateUnstake,
    transformTx,
    validateEthereumClaimLiveState,
    validateEthereumUnstakeLiveState,
    verifyEthereumStakingLiveState,
} from './ethereumStaking';
import { type GetStakeFormsDefaultValuesParams, type StakeTxBaseArgs } from './types';

const ethSymbol = asNetworkSymbol('eth');

describe('transformTx', () => {
    transformTxFixtures.forEach(test => {
        it(test.description, () => {
            const result = transformTx(test.tx, test.nonce, test.chainId, test.gasPrice);
            expect(result).toEqual(test.result);
            expect(result).not.toHaveProperty('from');
        });
    });
});

type AccountInfoResult = Result<AccountInfo>;

const mockTrezorConnect = (test: Record<string, any>) => {
    const { accountInfo } = test;
    if (!accountInfo) return null;
    jest.spyOn(TrezorBlockchain, 'getAccountInfo').mockImplementation(() =>
        Promise.resolve(accountInfo as AccountInfoResult),
    );
};

describe('getStakeFormsDefaultValues', () => {
    getStakeFormsDefaultValuesFixture.forEach(test => {
        it(test.description, () => {
            expect(
                getStakeFormsDefaultValues(test.args as GetStakeFormsDefaultValuesParams),
            ).toEqual(test.result);
        });
    });
});

describe('getEthNetworkForWalletSdk', () => {
    getEthNetworkForWalletSdkFixture.forEach(test => {
        it(test.description, () => {
            const result = getEthNetworkForWalletSdk(
                test.args.symbol && test.args.symbol !== 'unknown'
                    ? asNetworkSymbol(test.args.symbol)
                    : test.args.symbol,
            );
            expect(result).toEqual(test.result);
        });
    });
});

describe('getInstantStakeType', () => {
    getInstantStakeTypeFixture.forEach(test => {
        it(test.description, () => {
            const result = getInstantStakeType(
                test.args.internalTransfer as InternalTransfer,
                test.args.address,
                test.args.symbol && asNetworkSymbol(test.args.symbol),
            );
            expect(result).toEqual(test.result);
        });
    });
});

describe('getChangedInternalTx', () => {
    getChangedInternalTxFixture.forEach(test => {
        it(test.description, async () => {
            const result = await getChangedInternalTx(
                test.args.prevTxs as WalletAccountTransaction[],
                test.args.currentTxs as WalletAccountTransaction[],
                test.args.selectedAccountAddress,
                test.args.symbol && asNetworkSymbol(test.args.symbol),
            );
            expect(result).toEqual(test.result);
        });
    });
});

type BlockchainEvmRpcCallResult = Err<SerializedError> | OkWithDevice<{ data: string }>;
type SimulateUnstakeArgs = StakeTxBaseArgs & { amount: string };

describe('simulateUnstake', () => {
    simulateUnstakeFixture.forEach(test => {
        it(test.description, async () => {
            jest.spyOn(TrezorBlockchain, 'evmRpcCall').mockImplementation(() =>
                Promise.resolve(test.blockchainEvmRpcCallResult as BlockchainEvmRpcCallResult),
            );
            const result = await simulateUnstake({
                ...test.args,
                symbol: test.args.symbol ? asNetworkSymbol(test.args.symbol) : test.args.symbol,
            } as unknown as SimulateUnstakeArgs);
            expect(result).toEqual(test.result);
        });
    });
});

describe('validateEthereumUnstakeLiveState', () => {
    it('is valid when the autocompound balance covers the requested amount', () => {
        expect(
            validateEthereumUnstakeLiveState({ autocompoundBalance: '2000000000000000000' }, '1.5'),
        ).toEqual({ isValid: true });
    });

    it('is invalid when the autocompound balance is missing', () => {
        expect(validateEthereumUnstakeLiveState({}, '1.5')).toEqual({
            isValid: false,
            reason: { code: 'AUTOCOMPOUND_BALANCE_MISSING' },
        });
        expect(validateEthereumUnstakeLiveState(undefined, '1.5')).toEqual({
            isValid: false,
            reason: { code: 'AUTOCOMPOUND_BALANCE_MISSING' },
        });
    });

    it('is invalid when the requested amount exceeds the live balance', () => {
        expect(
            validateEthereumUnstakeLiveState({ autocompoundBalance: '100000000000000' }, '0.1'),
        ).toEqual({
            isValid: false,
            reason: { code: 'MAX_AMOUNT_FOR_UNSTAKE', maxAmount: '0.0001' },
        });
    });
});

describe('validateEthereumClaimLiveState', () => {
    it('is valid when the withdraw request is fully filled', () => {
        expect(
            validateEthereumClaimLiveState({
                withdrawTotalAmount: '100000000000000000',
                claimableAmount: '100000000000000000',
            }),
        ).toEqual({ isValid: true });
    });

    it('is invalid when the withdraw or claimable amount is missing', () => {
        expect(
            validateEthereumClaimLiveState({ withdrawTotalAmount: '100000000000000000' }),
        ).toEqual({
            isValid: false,
            reason: { code: 'CLAIM_AMOUNTS_MISSING' },
        });
    });

    it('is invalid when nothing has been requested for unstake', () => {
        expect(
            validateEthereumClaimLiveState({ withdrawTotalAmount: '0', claimableAmount: '0' }),
        ).toEqual({ isValid: false, reason: { code: 'NO_AMOUNT_REQUESTED_FOR_UNSTAKE' } });
    });

    it('is invalid when the withdraw request is not fully filled yet', () => {
        expect(
            validateEthereumClaimLiveState({
                withdrawTotalAmount: '200000000000000000',
                claimableAmount: '100000000000000000',
            }),
        ).toEqual({ isValid: false, reason: { code: 'UNSTAKE_REQUEST_NOT_FILLED' } });
    });
});

describe('getUnstakeAmountFromCalldata', () => {
    it('recovers the ether amount encoded in unstake calldata', () => {
        expect(getUnstakeAmountFromCalldata(buildUnstakeData('1500000000000000000', 5))).toBe(
            '1.5',
        );
    });

    it('returns null for calldata that is not an unstake call', () => {
        expect(getUnstakeAmountFromCalldata(buildStakeData())).toBeNull();
        expect(getUnstakeAmountFromCalldata('0x1234')).toBeNull();
    });
});

describe('verifyEthereumStakingLiveState', () => {
    // TrezorBlockchain.getAccountInfo is a shared spy across this file's describe blocks, so its
    // call history must be cleared before each test here too, not just restored after.
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('is valid for stake without fetching account info', async () => {
        mockTrezorConnect({ accountInfo: { success: true, payload: {} } });

        const result = await verifyEthereumStakingLiveState({
            stakeType: 'stake',
            from: '0xabc',
            symbol: ethSymbol,
        });

        expect(result).toEqual({ isValid: true });
        expect(TrezorBlockchain.getAccountInfo).not.toHaveBeenCalled();
    });

    it('is valid for unstake when the live balance still covers the amount', async () => {
        mockTrezorConnect({
            accountInfo: {
                success: true,
                payload: {
                    misc: { stakingPools: [{ autocompoundBalance: '2000000000000000000' }] },
                },
            },
        });

        const result = await verifyEthereumStakingLiveState({
            stakeType: 'unstake',
            from: '0xabc',
            symbol: ethSymbol,
            amount: '1.5',
        });

        expect(result).toEqual({ isValid: true });
    });

    it('is invalid for unstake when the amount is not provided', async () => {
        mockTrezorConnect({
            accountInfo: {
                success: true,
                payload: {
                    misc: { stakingPools: [{ autocompoundBalance: '2000000000000000000' }] },
                },
            },
        });

        const result = await verifyEthereumStakingLiveState({
            stakeType: 'unstake',
            from: '0xabc',
            symbol: ethSymbol,
        });

        expect(result).toEqual({
            isValid: false,
            reason: { code: 'MISSING_UNSTAKE_AMOUNT' },
        });
    });

    it('is valid for claim when the withdraw request is fully filled', async () => {
        mockTrezorConnect({
            accountInfo: {
                success: true,
                payload: {
                    misc: {
                        stakingPools: [
                            {
                                withdrawTotalAmount: '100000000000000000',
                                claimableAmount: '100000000000000000',
                            },
                        ],
                    },
                },
            },
        });

        const result = await verifyEthereumStakingLiveState({
            stakeType: 'claim',
            from: '0xabc',
            symbol: ethSymbol,
        });

        expect(result).toEqual({ isValid: true });
    });

    it('is invalid when account info cannot be fetched', async () => {
        mockTrezorConnect({
            accountInfo: { success: false, error: { message: 'Account info error' } },
        });

        const result = await verifyEthereumStakingLiveState({
            stakeType: 'claim',
            from: '0xabc',
            symbol: ethSymbol,
        });

        expect(result).toEqual({
            isValid: false,
            reason: { code: 'ACCOUNT_INFO_FAILED', message: 'Account info error' },
        });
    });
});
