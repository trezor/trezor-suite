import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { type StakingPosition, stakingAmountSchema } from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { fiatRatesInitialState, initialWalletSettingsState } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol, asNetworkSymbols } from '@trezor/network-module-types';

import {
    selectStakingPotentialRewards,
    selectYieldPotentialRewards,
} from './earnPotentialRewardsSelectors';
import { type EarnRootState } from './earnSelectors';

const DEVICE_STATIC_SESSION_ID = 'selectedWallet@deviceId:0';
const OTHER_DEVICE_STATIC_SESSION_ID = 'otherWallet@deviceId:0';

const eth = asNetworkSymbol('eth');
const usdcContract = toTokenAddress('0x' + 'b'.repeat(40));
// The wrapped native token of Ethereum, which a vault takes as its native asset.
const wethContract = toTokenAddress('0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2');

const selectedDevice = mockSuiteDevice({
    id: 'selected-device',
    connected: true,
    available: true,
    remember: true,
    state: { staticSessionId: DEVICE_STATIC_SESSION_ID },
});

const amount = (value: string) => stakingAmountSchema.parse(value);

// 0.1 ETH minimum stake and no registration deposit.
const ethDescriptor = mockStakingProductDescriptor({ networkSymbol: eth });

type MockEthAccountParams = Omit<Partial<Account>, 'descriptor'> & { descriptor: string };

const mockEthAccount = ({ descriptor, ...account }: MockEthAccountParams) =>
    mockWalletAccount({
        symbol: eth,
        descriptor: asAccountDescriptor(descriptor),
        deviceState: DEVICE_STATIC_SESSION_ID,
        ...account,
    });

const mockUsdc = (balance: string) =>
    mockAccountToken({ contract: usdcContract, symbol: 'USDC', decimals: 6, balance });

type CreateStateParams = {
    accounts: Account[];
    positions?: Record<AccountKey, readonly StakingPosition[]>;
};

const createState = ({ accounts, positions = {} }: CreateStateParams): EarnRootState => ({
    earn: { staking: mockStakingState({ descriptors: [ethDescriptor], positions }) },
    wallet: {
        accounts,
        fiat: fiatRatesInitialState,
        settings: initialWalletSettingsState,
    },
    device: { devices: [selectedDevice], selectedDevice, buttonRequestsByPath: {} },
    networks: mockNetworksState(asNetworkSymbols(['eth'])),
});

describe('selectStakingPotentialRewards', () => {
    it('earns the rate on what every account of the network could stake', () => {
        const state = createState({
            accounts: [
                mockEthAccount({ descriptor: 'eth1', availableBalance: '1000000000000000000' }),
                mockEthAccount({ descriptor: 'eth2', availableBalance: '500000000000000000' }),
            ],
        });

        expect(selectStakingPotentialRewards(state, ethDescriptor, 10)).toBe('0.15');
    });

    it('leaves out an account below the minimum stake', () => {
        const state = createState({
            accounts: [
                mockEthAccount({ descriptor: 'eth1', availableBalance: '1000000000000000000' }),
                mockEthAccount({ descriptor: 'eth2', availableBalance: '50000000000000000' }),
            ],
        });

        expect(selectStakingPotentialRewards(state, ethDescriptor, 10)).toBe('0.1');
    });

    it('leaves out an account whose balance is staked as a whole', () => {
        const liquidAccount = mockEthAccount({
            descriptor: 'eth1',
            availableBalance: '1000000000000000000',
        });
        const state = createState({
            accounts: [
                liquidAccount,
                mockEthAccount({ descriptor: 'eth2', availableBalance: '500000000000000000' }),
            ],
            positions: {
                [liquidAccount.key]: [
                    mockStakingPosition({
                        productId: ethDescriptor.id,
                        lockup: 'liquid',
                        balances: {
                            staked: amount('1000000000000000000'),
                            pending: amount('0'),
                            unstaking: amount('0'),
                            withdrawable: amount('0'),
                            rewards: amount('0'),
                        },
                    }),
                ],
            },
        });

        expect(selectStakingPotentialRewards(state, ethDescriptor, 10)).toBe('0.05');
    });

    it('leaves out hidden accounts and accounts of another device', () => {
        const state = createState({
            accounts: [
                mockEthAccount({ descriptor: 'eth1', availableBalance: '1000000000000000000' }),
                mockEthAccount({
                    descriptor: 'eth2',
                    availableBalance: '1000000000000000000',
                    visible: false,
                }),
                mockEthAccount({
                    descriptor: 'eth3',
                    availableBalance: '1000000000000000000',
                    deviceState: OTHER_DEVICE_STATIC_SESSION_ID,
                }),
            ],
        });

        expect(selectStakingPotentialRewards(state, ethDescriptor, 10)).toBe('0.1');
    });

    it('earns nothing without a rate', () => {
        const state = createState({
            accounts: [
                mockEthAccount({ descriptor: 'eth1', availableBalance: '1000000000000000000' }),
            ],
        });

        expect(selectStakingPotentialRewards(state, ethDescriptor, null)).toBe('0');
    });
});

describe('selectYieldPotentialRewards', () => {
    const usdcVault = { networkSymbol: eth, underlyingTokenContract: usdcContract, apy: 5 };

    it('earns the rate on the vault token every account of the network holds', () => {
        const state = createState({
            accounts: [
                mockEthAccount({ descriptor: 'eth1', tokens: [mockUsdc('100')] }),
                mockEthAccount({ descriptor: 'eth2', tokens: [mockUsdc('60.5')] }),
                mockEthAccount({ descriptor: 'eth3' }),
            ],
        });

        expect(selectYieldPotentialRewards(state, usdcVault)).toBe('8.025');
    });

    it('counts the native balance in for a vault of the wrapped native token', () => {
        const state = createState({
            accounts: [
                mockEthAccount({
                    descriptor: 'eth1',
                    formattedBalance: '2',
                    tokens: [
                        mockAccountToken({
                            contract: wethContract,
                            symbol: 'WETH',
                            decimals: 18,
                            balance: '1',
                        }),
                    ],
                }),
            ],
        });

        expect(
            selectYieldPotentialRewards(state, {
                networkSymbol: eth,
                underlyingTokenContract: wethContract,
                apy: 10,
            }),
        ).toBe('0.3');
    });

    it('earns nothing without a rate or without a balance to deposit', () => {
        const state = createState({
            accounts: [mockEthAccount({ descriptor: 'eth1', tokens: [mockUsdc('100')] })],
        });

        expect(selectYieldPotentialRewards(state, { ...usdcVault, apy: null })).toBe('0');
        expect(selectYieldPotentialRewards(createState({ accounts: [] }), usdcVault)).toBe('0');
    });
});
