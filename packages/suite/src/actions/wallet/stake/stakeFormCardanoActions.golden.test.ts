import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import { mockStakingQueryClient, mockStakingState } from '@suite-common/earn-staking/mocks';
import {
    mockStakingProductDescriptor,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
import type { TrezorDevice } from '@suite-common/suite-types';
import { getNetwork } from '@suite-common/wallet-config';
import { type VotingDelegationOption, blockchainInitialState } from '@suite-common/wallet-core';
import type {
    AccountWithNetworkType,
    ComposeActionContext,
    StakeFormState,
    StakeType,
} from '@suite-common/wallet-types';
import {
    type CardanoStakingGoldenOperation,
    type CardanoStakingGoldenVote,
    MOCK_CARDANO_STAKING_GOLDEN_DEVICE,
    MOCK_CARDANO_STAKING_GOLDEN_FEE_INFO,
    MOCK_CARDANO_STAKING_GOLDEN_POOLS,
    MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
    MOCK_CARDANO_STAKING_GOLDEN_RESPONSES,
    MOCK_CARDANO_STAKING_GOLDEN_VOTES,
    createCardanoStakingGoldenRecorder,
    mockCardanoStakingGoldenAccount,
    mockCardanoStakingGoldenPayloads,
} from '@suite-common/wallet-types/mocks';
import TrezorConnect from '@trezor/connect';
import { getStakeFormsDefaultValues } from '@trezor/network-ethereum-suite-common';
import {
    type PrecomposedLevels,
    isFinalPrecomposedTransaction,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';

import {
    type ComposeTransactionThunkDeps,
    type ComposeTransactionThunkState,
    composeTransactionThunk,
    signTransactionThunk,
} from './stakeFormCardanoActions';

// The desktop write path of the Cardano delegation products, recorded as the oracle of the Cardano
// kit: what the compose thunk asks Connect to plan and what the sign thunk asks it to plan again
// and sign, on the P0.1 scenario accounts. Cardano composes through Connect, so its plan is
// scripted from the fixture. Removed with the legacy actions; the recordings stay in the fixture.
jest.mock('@trezor/connect', () => {
    const actual = jest.requireActual('@trezor/connect');

    return {
        ...actual,
        __esModule: true,
        default: {
            ...actual.default,
            cardanoComposeTransaction: jest.fn(),
            cardanoSignTransaction: jest.fn(),
        },
    };
});

type CardanoAccount = AccountWithNetworkType<'cardano'>;

const STAKE_TYPE_BY_OPERATION: Record<CardanoStakingGoldenOperation, StakeType> = {
    stake: 'stake',
    stakeWithEverstakeDrep: 'stake',
    stakeWithCustomDrep: 'stake',
    restakeKeepingVote: 'stake',
    unstake: 'unstake',
    unstakeWithoutRewards: 'unstake',
    claim: 'claim',
    vote: 'change-delegate',
};

const OPERATIONS: CardanoStakingGoldenOperation[] = [
    'stake',
    'stakeWithEverstakeDrep',
    'stakeWithCustomDrep',
    'restakeKeepingVote',
    'unstake',
    'unstakeWithoutRewards',
    'claim',
    'vote',
];

const adaSymbol = asNetworkSymbol('ada');

// The product the legacy compose reads its pools from; the id keys the cached product info.
const ADA_EVERSTAKE_PRODUCT = mockStakingProductDescriptor({
    networkSymbol: adaSymbol,
    type: 'native',
    operations: ['stake', 'unstake', 'claim', 'vote'],
    options: [],
});

const ADA_EVERSTAKE_PRODUCT_INFO = mockStakingProductInfo({
    targets: MOCK_CARDANO_STAKING_GOLDEN_POOLS.map(({ id, name, apy, saturation }) => ({
        address: id,
        providerId: ADA_EVERSTAKE_PRODUCT.providerId,
        name,
        rate: apy,
        saturation,
    })),
});

const toVotingDelegationOption = (vote: CardanoStakingGoldenVote): VotingDelegationOption => {
    switch (vote.kind) {
        case 'abstain':
            return { type: 'abstain' };
        case 'no-confidence':
            return { type: 'no_confidence' };
        case 'everstake':
            return { type: 'everstake' };
        case 'custom':
            return { type: 'another_drep', drepId: vote.drepId };
        case 'current':
            return { type: 'current' };
        default:
            return exhaustive(vote);
    }
};

// The legacy sign thunk passes the whole selected device entry to Connect, which reads its four
// device params alone; the recordings' device carries those four, so the kit's call compares whole.
const selectedDevice = MOCK_CARDANO_STAKING_GOLDEN_DEVICE as unknown as TrezorDevice;

const buildState = (
    account: CardanoAccount,
    operation: CardanoStakingGoldenOperation,
): ComposeTransactionThunkState & DeviceRootState =>
    ({
        device: { ...deviceInitialState, selectedDevice },
        wallet: {
            accounts: [account],
            transactions: { transactions: {} },
            stake: {
                votingDelegation: {
                    accountKey: account.key,
                    option: toVotingDelegationOption(MOCK_CARDANO_STAKING_GOLDEN_VOTES[operation]),
                },
            },
            blockchain: {
                ...blockchainInitialState,
                [adaSymbol]: {
                    ...blockchainInitialState[adaSymbol],
                    cardanoProtocolParameters: MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
                },
            },
        },
        earn: { staking: mockStakingState({ descriptors: [ADA_EVERSTAKE_PRODUCT] }) },
    }) as unknown as ComposeTransactionThunkState & DeviceRootState;

const extra: ComposeTransactionThunkDeps = {
    services: {
        queryClient: mockStakingQueryClient({
            productInfo: { [ADA_EVERSTAKE_PRODUCT.id]: ADA_EVERSTAKE_PRODUCT_INFO },
        }),
    },
};

const recorder = createCardanoStakingGoldenRecorder();

const scriptConnect = (operation: CardanoStakingGoldenOperation) => {
    (TrezorConnect.cardanoComposeTransaction as jest.Mock).mockImplementation(
        recorder.record('cardanoComposeTransaction', {
            success: true,
            payload: [MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation]],
        }),
    );
    (TrezorConnect.cardanoSignTransaction as jest.Mock).mockImplementation(
        recorder.record('cardanoSignTransaction', {
            success: true,
            payload: {
                hash: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans[operation].unsignedTx.hash,
                witnesses: [],
                serializedTx: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.signedTransactions[operation],
            },
        }),
    );
};

// The forms send the whole operation to the account's own descriptor and leave the amount to the
// compose, which fills it in from the plan. The legacy defaults type their options loosely, so the
// form values are cast as the forms do.
const buildFormValues = (account: CardanoAccount, operation: CardanoStakingGoldenOperation) =>
    ({
        ...getStakeFormsDefaultValues({
            address: account.descriptor,
            stakeType: STAKE_TYPE_BY_OPERATION[operation],
        }),
        selectedFee: 'normal',
    }) as StakeFormState;

const runLegacyDesktopFlow = async (operation: CardanoStakingGoldenOperation) => {
    const account = mockCardanoStakingGoldenAccount(operation);
    const formValues = buildFormValues(account, operation);
    const formState: ComposeActionContext = {
        account,
        network: getNetwork(account.symbol),
        feeInfo: MOCK_CARDANO_STAKING_GOLDEN_FEE_INFO,
    };
    const state = buildState(account, operation);
    const getState = () => state;

    scriptConnect(operation);

    const levels = (await composeTransactionThunk(formValues, formState)(
        jest.fn(),
        getState,
        extra,
    )) as PrecomposedLevels | undefined;
    const compose = recorder.take();
    const transactionInfo = levels?.normal;

    if (!isFinalPrecomposedTransaction(transactionInfo)) {
        throw new Error(`The legacy ${operation} compose returned no final normal level.`);
    }

    const signed = await signTransactionThunk({ account, formValues, transactionInfo })(
        jest.fn(),
        getState,
        extra,
    );
    const sign = recorder.take();

    if (signed === undefined || !('serializedTx' in signed)) {
        throw new Error(`The legacy ${operation} sign returned no transaction.`);
    }

    return { signedTransaction: signed.serializedTx, compose, sign };
};

describe('legacy desktop cardano staking payloads', () => {
    beforeEach(() => {
        jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each(OPERATIONS)('composes and signs a %s as recorded', async operation => {
        const { signedTransaction, compose, sign } = await runLegacyDesktopFlow(operation);
        const golden = mockCardanoStakingGoldenPayloads[operation];
        expect(signedTransaction).toBe(golden.signedTransaction);
        expect(compose).toEqual(golden.compose);
        expect(sign).toEqual(golden.sign);
    });
});
