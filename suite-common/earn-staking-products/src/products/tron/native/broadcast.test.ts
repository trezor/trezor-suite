import { type StakingStep, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingAccount,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
} from '@suite-common/earn-staking-common/mocks';
import { MOCK_TRON_LUGANODES_SR, MOCK_TRON_P2P_ORG_SR } from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import {
    buildFreezeBalanceV2Contract,
    buildUnfreezeBalanceV2Contract,
    buildVoteWitnessContract,
    buildWithdrawBalanceContract,
    buildWithdrawExpireUnfreezeContract,
} from '@trezor/network-tron-suite-common';
import { ok } from '@trezor/type-utils';

import { broadcastTronNativeStep } from './broadcast';
import { type TronStepPayload } from './types';
import { type TronKitBlockchainDep, tronUnsignedTxSchema } from '../../../kits/tron/types';

const DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';
const OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';
const LUGANODES_HEX = '414ce8225c8ea6c8e1e0a483132211610c765fc6df';
const P2P_HEX = '414e4e68d51df137837ffda057af5efc587e01aac0';
const TXID = 'd28132bf655fb2f82f70d1d3a946cf994f40c4d129ac634dc2cef422b77678ff';

const account = mockStakingAccount({
    symbol: asNetworkSymbol('trx'),
    descriptor: DESCRIPTOR,
    path: "m/44'/195'/0'/0/0",
    misc: {},
});

const createDeps = () => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: TXID })),
        ),
    };

    return createMockDeps<TronKitBlockchainDep>({ getTrezorBlockchain: () => blockchain });
};

type BroadcastParams = {
    payload: TronStepPayload;
    contract: unknown;
    outputAmount?: string;
};

const broadcast = ({ payload, contract, outputAmount = '0' }: BroadcastParams) => {
    const step: StakingStep = {
        id: payload.kind,
        kind: payload.kind,
        awaitConfirmation: false,
        review: 'app-and-device',
        payload,
    };

    return broadcastTronNativeStep(
        {
            account,
            plan: mockStakingPlan({ steps: [step] }),
            step,
            transactions: [],
            productInfo: null,
            composedStep: mockComposedStakingStep({
                feeLevels: {
                    normal: mockStakingFinalFeeLevel({
                        fee: stakingAmountSchema.parse('0'),
                        totalSpent: stakingAmountSchema.parse('0'),
                    }),
                },
                outputs: [{ address: DESCRIPTOR, amount: stakingAmountSchema.parse(outputAmount) }],
                unsignedTx: tronUnsignedTxSchema.parse({ contract, bandwidth: 282 }),
            }),
            feeLevel: 'normal',
            signedStep: mockSignedStakingStep({
                serializedTx: '0a02signed',
                details: { kind: 'tron', txid: TXID },
                signedPayload: { txid: TXID },
            }),
            isMevProtectionEnabled: true,
        },
        createDeps(),
    );
};

describe('broadcastTronNativeStep', () => {
    it.each([
        [
            'a freeze',
            {
                payload: {
                    kind: 'freeze',
                    amount: stakingAmountSchema.parse('100000000'),
                    resource: 'bandwidth',
                },
                contract: buildFreezeBalanceV2Contract({
                    ownerHex: OWNER_HEX,
                    balance: 100_000_000,
                    resourceType: 'bandwidth',
                }),
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '100000000' }],
                tronSpecific: {
                    contractType: 'FreezeBalanceV2Contract',
                    operation: 'freeze',
                    resource: 'BANDWIDTH',
                    stakeAmount: '100000000',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'an unstake',
            {
                payload: {
                    kind: 'unstake',
                    amount: stakingAmountSchema.parse('500000000'),
                    resource: 'energy',
                },
                contract: buildUnfreezeBalanceV2Contract({
                    ownerHex: OWNER_HEX,
                    balance: 500_000_000,
                    resourceType: 'energy',
                }),
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '500000000' }],
                tronSpecific: {
                    contractType: 'UnfreezeBalanceV2Contract',
                    operation: 'unstake',
                    resource: 'ENERGY',
                    unstakeAmount: '500000000',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a vote',
            {
                payload: { kind: 'vote', votes: null },
                contract: buildVoteWitnessContract({
                    ownerHex: OWNER_HEX,
                    votes: [
                        { addressHex: LUGANODES_HEX, count: 600 },
                        { addressHex: P2P_HEX, count: 400 },
                    ],
                }),
            },
            {
                targets: [
                    {
                        n: 0,
                        addresses: [MOCK_TRON_LUGANODES_SR, MOCK_TRON_P2P_ORG_SR],
                        isAddress: true,
                        amount: '0',
                    },
                ],
                tronSpecific: {
                    contractType: 'VoteWitnessContract',
                    operation: 'vote',
                    votes: [
                        { address: MOCK_TRON_LUGANODES_SR, count: '600' },
                        { address: MOCK_TRON_P2P_ORG_SR, count: '400' },
                    ],
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a withdrawal',
            {
                payload: { kind: 'withdraw' },
                contract: buildWithdrawExpireUnfreezeContract({ ownerHex: OWNER_HEX }),
                outputAmount: '300000000',
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '300000000' }],
                tronSpecific: {
                    contractType: 'WithdrawExpireUnfreezeContract',
                    operation: 'withdraw',
                    bandwidthUsage: '282',
                },
            },
        ],
        [
            'a claim',
            {
                payload: { kind: 'claim' },
                contract: buildWithdrawBalanceContract({ ownerHex: OWNER_HEX }),
                outputAmount: '1500000',
            },
            {
                targets: [{ n: 0, addresses: [DESCRIPTOR], isAddress: true, amount: '1500000' }],
                tronSpecific: {
                    contractType: 'WithdrawBalanceContract',
                    operation: 'claim',
                    bandwidthUsage: '282',
                },
            },
        ],
    ] satisfies [string, BroadcastParams, unknown][])(
        'names the placeholder of %s as the legacy submit did',
        async (_name, params, placeholder) => {
            await expect(broadcast(params)).resolves.toMatchObject({
                txid: TXID,
                pendingTransaction: { type: 'self', amount: '0', ...placeholder },
            });
        },
    );
});
