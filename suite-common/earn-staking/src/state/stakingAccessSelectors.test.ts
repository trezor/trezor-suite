import { type DeviceRootState, deviceInitialState } from '@suite-common/device';
import {
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockStakingPosition,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { geolocationInitialState } from '@suite-common/geolocation';
import {
    Feature,
    type MessageSystemState,
    messageSystemInitialState,
} from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import type { RegionsRootState } from '@suite-common/regions';
import type { TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import type { AccountsRootState } from '@suite-common/wallet-core';
import { mockAccountKey, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol, asNetworkSymbols } from '@trezor/network-module-types';
import type { VersionArray } from '@trezor/utils';

import {
    type StakingAccountProductRootState,
    selectIsStakingAccountDelegatedOutside,
    selectIsStakingManageableSymbol,
    selectIsStakingOperationDisabled,
    selectIsStakingPromotedSymbol,
    selectStakeableStakingProductDescriptorBySymbol,
    selectStakeableStakingProductDescriptorsBySymbol,
    selectStakingAccountRateProductDescriptor,
    selectStakingAccountShownProductDescriptor,
    selectStakingOperationMessageContent,
    selectStakingProductAccess,
    selectStakingPromoProductDescriptors,
} from './stakingAccessSelectors';
import { type StakingRootState, stakingInitialState } from './stakingReducer';
import { mockStakingState } from '../../mocks';

const disableFeatures = (domains: readonly string[]): MessageSystemState =>
    ({
        ...messageSystemInitialState,
        config: {
            version: 1,
            timestamp: '2023-01-01',
            sequence: 1,
            actions: [
                {
                    message: {
                        id: 'disabled',
                        priority: 1,
                        dismissible: false,
                        category: ['feature'],
                        content: { en: 'Disabled', cs: 'Vypnuto' },
                        feature: domains.map(domain => ({ domain, flag: false })),
                    },
                },
            ],
            experiments: [],
        },
        validMessages: { banner: [], context: [], modal: [], feature: ['disabled'] },
    }) as unknown as MessageSystemState;

const manage = mockStakingProductDescriptor();
const testnet = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('thod'),
    messageSystemFeatures: {},
});
const subset = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    type: 'native',
    platforms: {
        desktop: { access: 'manage', operations: ['stake', 'unstake'] },
        mobile: { access: 'listed' },
    },
});
const external = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('sol'),
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: [],
    consentKey: null,
    platforms: { desktop: { access: 'read-only' }, mobile: { access: 'read-only' } },
    isCountedInAccountTotals: false,
});
const readOnly = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    type: 'native',
    platforms: { desktop: { access: 'read-only' }, mobile: { access: 'hidden' } },
});
const gated = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('trx'),
    providerId: stakingProviderIdSchema.parse('curated'),
    type: 'native',
    operations: ['stake', 'unstake', 'withdraw', 'claim', 'vote'],
    rateKind: 'apr',
    rewardsKind: 'claimable',
    platforms: { desktop: { access: 'manage' }, mobile: { access: 'read-only' } },
    messageSystemFeatures: { stake: 'trx.staking.stake', claim: 'trx.staking.claim' },
    minFirmware: { claim: '2.12.2' },
});

// In reverse network order, so the promo selector has to sort.
const DESCRIPTORS = [gated, readOnly, external, subset, testnet, manage];

// Stake paused on mobile alone: the platform manages a subset without it.
const paused = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('eth'),
    type: 'native',
    platforms: {
        desktop: { access: 'manage' },
        mobile: { access: 'manage', operations: ['unstake'] },
    },
});

type AccessState = StakingRootState & RegionsRootState & DeviceRootState & NetworksRootState;

const createDevice = (firmware: VersionArray, viewOnly = false): TrezorDevice => {
    const device = mockSuiteDevice({ connected: !viewOnly, remember: viewOnly });

    if (device.type !== 'acquired') {
        throw new Error('Expected an acquired device');
    }

    const [major_version, minor_version, patch_version] = firmware;

    return {
        ...device,
        features: { ...device.features, major_version, minor_version, patch_version },
    };
};

type StateParams = {
    platform?: 'desktop' | 'mobile';
    disabled?: readonly string[];
    device?: TrezorDevice;
    descriptors?: readonly StakingProductDescriptor[];
};

const createState = ({
    platform = 'desktop',
    disabled = [],
    device = createDevice([2, 12, 2]),
    descriptors = DESCRIPTORS,
}: StateParams = {}): AccessState => ({
    earn: { staking: mockStakingState({ platform, descriptors }) },
    geolocation: geolocationInitialState,
    messageSystem: disabled.length > 0 ? disableFeatures(disabled) : messageSystemInitialState,
    device: { ...deviceInitialState, selectedDevice: device },
    networks: mockNetworksState(asNetworkSymbols(['btc', 'eth', 'thod', 'sol', 'ada', 'trx'])),
});

describe('regional staking restrictions', () => {
    it('hides opportunities and keeps exits, Cardano governance and Tron resources available', () => {
        const cardano = mockStakingProductDescriptor({
            networkSymbol: asNetworkSymbol('ada'),
            type: 'native',
            operations: ['stake', 'unstake', 'claim', 'vote'],
        });
        const domain = Feature.regions.presenceRestriction;
        const state: AccessState = {
            ...createState({ descriptors: [manage, subset, cardano, gated] }),
            messageSystem: mockMessageSystemStateWithFeatureFlags(
                { [domain]: true },
                { [domain]: { countries: ['GB'] } },
            ),
            geolocation: { ...geolocationInitialState, countryCode: 'GB' },
        };

        expect(selectStakingPromoProductDescriptors(state, false)).toEqual([]);
        expect(selectIsStakingPromotedSymbol(state, gated.networkSymbol, 'offered')).toBe(false);
        expect(selectStakingProductAccess(state, manage.id)).toEqual({
            access: 'manage',
            operations: ['unstake', 'withdraw'],
            disabled: {},
        });
        expect(selectStakingProductAccess(state, subset.id).operations).toEqual(['unstake']);
        expect(selectStakingProductAccess(state, cardano.id).operations).toEqual([
            'unstake',
            'claim',
            'vote',
        ]);
        expect(selectStakingProductAccess(state, gated.id).operations).toEqual([
            'stake',
            'unstake',
            'withdraw',
            'claim',
        ]);

        const unrestricted: AccessState = {
            ...state,
            geolocation: { ...geolocationInitialState, countryCode: 'CZ' },
        };
        expect(selectStakingProductAccess(unrestricted, manage.id).operations).toContain('stake');
        expect(selectStakingProductAccess(unrestricted, gated.id).operations).toContain('vote');
    });
});

describe('selectStakingProductAccess', () => {
    it('hides a product that is not registered', () => {
        const unknown = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('dsol') });

        expect(selectStakingProductAccess(createState(), unknown.id)).toEqual({
            access: 'hidden',
            operations: [],
            disabled: {},
        });
    });

    it('hides every product before the platform is registered', () => {
        const state = { ...createState(), earn: { staking: stakingInitialState } };

        expect(selectStakingProductAccess(state, manage.id).access).toBe('hidden');
    });

    it('returns the platform entry as is when it is not manage', () => {
        expect(selectStakingProductAccess(createState(), readOnly.id)).toEqual({
            access: 'read-only',
            operations: [],
            disabled: {},
        });
        expect(
            selectStakingProductAccess(createState({ platform: 'mobile' }), readOnly.id),
        ).toEqual({ access: 'hidden', operations: [], disabled: {} });
        expect(selectStakingProductAccess(createState({ platform: 'mobile' }), subset.id)).toEqual({
            access: 'listed',
            operations: [],
            disabled: {},
        });
    });

    it('manages with the descriptor operations by default', () => {
        expect(selectStakingProductAccess(createState(), manage.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake', 'withdraw'],
            disabled: {},
        });
    });

    it('limits management to the platform subset', () => {
        expect(selectStakingProductAccess(createState(), subset.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake'],
            disabled: {},
        });
    });

    it('withholds an operation the message system disabled and says so', () => {
        const state = createState({ disabled: ['eth.staking.stake'] });

        expect(selectStakingProductAccess(state, manage.id)).toEqual({
            access: 'manage',
            operations: ['unstake', 'withdraw'],
            disabled: { stake: { kind: 'message-system', feature: 'eth.staking.stake' } },
        });
    });

    it('keeps an operation without a message system feature', () => {
        const state = createState({ disabled: ['sol.staking.stake', 'sol.staking.unstake'] });

        expect(selectStakingProductAccess(state, subset.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake'],
            disabled: {},
        });
    });

    it('stays manageable with every operation withheld and its reason', () => {
        const state = createState({
            disabled: ['eth.staking.stake', 'eth.staking.unstake', 'eth.staking.claim'],
        });

        expect(selectStakingProductAccess(state, manage.id)).toEqual({
            access: 'manage',
            operations: [],
            disabled: {
                stake: { kind: 'message-system', feature: 'eth.staking.stake' },
                unstake: { kind: 'message-system', feature: 'eth.staking.unstake' },
                withdraw: { kind: 'message-system', feature: 'eth.staking.claim' },
            },
        });
    });

    it.each([
        { name: 'at the minimum firmware', firmware: [2, 12, 2] as VersionArray },
        { name: 'above the minimum firmware', firmware: [3, 0, 0] as VersionArray },
    ])('allows a gated operation $name', ({ firmware }) => {
        const state = createState({ device: createDevice(firmware) });

        expect(selectStakingProductAccess(state, gated.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake', 'withdraw', 'claim', 'vote'],
            disabled: {},
        });
    });

    it('withholds a gated operation below the minimum firmware', () => {
        const state = createState({ device: createDevice([2, 12, 1]) });

        expect(selectStakingProductAccess(state, gated.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake', 'withdraw', 'vote'],
            disabled: { claim: { kind: 'firmware', minFirmware: '2.12.2' } },
        });
    });

    it('withholds a gated operation while the firmware version is unknown', () => {
        const state: AccessState = {
            ...createState(),
            device: { ...deviceInitialState, selectedDevice: undefined },
        };

        expect(selectStakingProductAccess(state, gated.id).disabled).toEqual({
            claim: { kind: 'firmware', minFirmware: '2.12.2' },
        });
    });

    it('reports the message system before the firmware when both withhold an operation', () => {
        const state = createState({
            disabled: ['trx.staking.claim'],
            device: createDevice([2, 12, 1]),
        });

        expect(selectStakingProductAccess(state, gated.id).disabled).toEqual({
            claim: { kind: 'message-system', feature: 'trx.staking.claim' },
        });
    });

    it('leaves view-only mode to the apps', () => {
        const state = createState({ device: createDevice([2, 12, 2], true) });

        expect(selectStakingProductAccess(state, manage.id)).toEqual({
            access: 'manage',
            operations: ['stake', 'unstake', 'withdraw'],
            disabled: {},
        });
    });

    it('returns the same reference for the same inputs', () => {
        const state = createState();

        expect(selectStakingProductAccess(state, manage.id)).toBe(
            selectStakingProductAccess(state, manage.id),
        );
    });
});

describe('selectIsStakingOperationDisabled', () => {
    it('reads the switch of an operation the platform does not offer', () => {
        const state = createState({ platform: 'mobile', disabled: ['trx.staking.stake'] });

        expect(selectStakingProductAccess(state, gated.id).access).toBe('read-only');
        expect(selectIsStakingOperationDisabled(state, gated.id, 'stake')).toBe(true);
        expect(selectIsStakingOperationDisabled(state, gated.id, 'claim')).toBe(false);
    });

    it('is false while the switch is on, without a feature or without the product', () => {
        const state = createState({ disabled: ['trx.staking.stake'] });

        expect(selectIsStakingOperationDisabled(state, manage.id, 'stake')).toBe(false);
        expect(selectIsStakingOperationDisabled(state, gated.id, 'unstake')).toBe(false);
        expect(
            selectIsStakingOperationDisabled(
                state,
                mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('dsol') }).id,
                'stake',
            ),
        ).toBe(false);
    });
});

describe('selectStakingOperationMessageContent', () => {
    it('resolves the message of a disabled operation in the locale', () => {
        const state = createState({ disabled: ['eth.staking.stake'] });

        expect(selectStakingOperationMessageContent(state, manage.id, 'stake', 'en')).toBe(
            'Disabled',
        );
        expect(selectStakingOperationMessageContent(state, manage.id, 'stake', 'cs')).toBe(
            'Vypnuto',
        );
    });

    it.each([
        { name: 'an operation without a message', operation: 'unstake' as const },
        { name: 'an operation without a feature key', operation: 'vote' as const },
    ])('is null for $name', ({ operation }) => {
        const state = createState({ disabled: ['eth.staking.stake'] });

        expect(selectStakingOperationMessageContent(state, manage.id, operation, 'en')).toBeNull();
    });

    it('is null for a product that is not registered', () => {
        const unknown = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('dsol') });

        expect(selectStakingOperationMessageContent(createState(), unknown.id, 'stake', 'en')).toBe(
            null,
        );
    });
});

describe('selectStakeableStakingProductDescriptorsBySymbol', () => {
    it('lists the products of the network that offer stake and are shown on the platform', () => {
        const state = createState();

        expect(
            selectStakeableStakingProductDescriptorsBySymbol(state, asNetworkSymbol('sol')),
        ).toEqual([subset]);
        expect(
            selectStakeableStakingProductDescriptorsBySymbol(state, asNetworkSymbol('ada')),
        ).toEqual([readOnly]);
    });

    it('leaves out a product hidden on the platform', () => {
        const state = createState({ platform: 'mobile' });

        expect(
            selectStakeableStakingProductDescriptorsBySymbol(state, asNetworkSymbol('ada')),
        ).toBe(selectStakeableStakingProductDescriptorsBySymbol(state, asNetworkSymbol('btc')));
    });

    it('leaves out a product whose platform subset omits stake', () => {
        expect(
            selectStakeableStakingProductDescriptorsBySymbol(
                createState({ platform: 'mobile', descriptors: [paused] }),
                asNetworkSymbol('eth'),
            ),
        ).toEqual([]);
        expect(
            selectStakeableStakingProductDescriptorsBySymbol(
                createState({ descriptors: [paused] }),
                asNetworkSymbol('eth'),
            ),
        ).toEqual([paused]);
    });

    it('keeps the reference across a recreated state', () => {
        expect(
            selectStakeableStakingProductDescriptorsBySymbol(createState(), asNetworkSymbol('eth')),
        ).toBe(
            selectStakeableStakingProductDescriptorsBySymbol(createState(), asNetworkSymbol('eth')),
        );
    });
});

describe('selectStakeableStakingProductDescriptorBySymbol', () => {
    it('is the first stakeable product of the network', () => {
        expect(
            selectStakeableStakingProductDescriptorBySymbol(createState(), asNetworkSymbol('sol')),
        ).toEqual(subset);
    });

    it('is null without a stakeable product on the platform', () => {
        const state = createState({ platform: 'mobile' });

        expect(
            selectStakeableStakingProductDescriptorBySymbol(state, asNetworkSymbol('ada')),
        ).toBeNull();
        expect(
            selectStakeableStakingProductDescriptorBySymbol(state, asNetworkSymbol('btc')),
        ).toBeNull();
    });
});

const adaEverstake = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    type: 'native',
    operations: ['stake', 'unstake', 'claim', 'vote'],
    platforms: { desktop: { access: 'manage' }, mobile: { access: 'read-only' } },
});
const adaFivebinaries = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    providerId: stakingProviderIdSchema.parse('fivebinaries'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    consentKey: null,
    platforms: { desktop: { access: 'manage' }, mobile: { access: 'read-only' } },
});
const adaExternal = mockStakingProductDescriptor({
    networkSymbol: asNetworkSymbol('ada'),
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    consentKey: null,
    platforms: { desktop: { access: 'manage' }, mobile: { access: 'read-only' } },
});

const everstakeAccount = mockWalletAccount({ symbol: asNetworkSymbol('ada') });
const fivebinariesAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: asAccountDescriptor('fivebinaries'),
});
const externalAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: asAccountDescriptor('external'),
});
const unstakedAdaAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: asAccountDescriptor('unstaked'),
});
const undelegatedAdaAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    descriptor: asAccountDescriptor('undelegated'),
});
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const solAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
const btcAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });
const unknownAccountKey = mockAccountKey({ descriptor: 'unknown', symbol: asNetworkSymbol('eth') });

const adaPosition = (productId: typeof adaEverstake.id) =>
    mockStakingPosition({
        productId,
        lockup: 'liquid',
        unlocks: [],
        operations: ['unstake', 'claim', 'vote'],
    });

const createAccountState = (
    platform: 'desktop' | 'mobile' = 'desktop',
): AccessState & AccountsRootState => ({
    ...createState({ platform }),
    earn: {
        staking: mockStakingState({
            platform,
            descriptors: [manage, adaEverstake, adaFivebinaries, adaExternal, subset, external],
            positions: {
                [everstakeAccount.key]: [adaPosition(adaEverstake.id)],
                [fivebinariesAccount.key]: [adaPosition(adaFivebinaries.id)],
                [externalAccount.key]: [adaPosition(adaExternal.id)],
                [undelegatedAdaAccount.key]: [{ ...adaPosition(adaExternal.id), targets: [] }],
                [ethAccount.key]: [mockStakingPosition()],
                [solAccount.key]: [mockStakingPosition({ productId: external.id, operations: [] })],
            },
        }),
    },
    wallet: {
        accounts: [
            everstakeAccount,
            fivebinariesAccount,
            externalAccount,
            unstakedAdaAccount,
            undelegatedAdaAccount,
            ethAccount,
            solAccount,
            btcAccount,
        ],
    },
});

describe('selectIsStakingManageableSymbol', () => {
    it('is true for a network whose stakeable product the platform manages', () => {
        expect(selectIsStakingManageableSymbol(createState(), asNetworkSymbol('sol'))).toBe(true);
        expect(
            selectIsStakingManageableSymbol(
                createState({ platform: 'mobile' }),
                asNetworkSymbol('eth'),
            ),
        ).toBe(true);
    });

    it('is false for a product the platform only shows or does not list', () => {
        expect(selectIsStakingManageableSymbol(createState(), asNetworkSymbol('ada'))).toBe(false);
        expect(
            selectIsStakingManageableSymbol(
                createState({ platform: 'mobile' }),
                asNetworkSymbol('sol'),
            ),
        ).toBe(false);
    });

    it('is false for a network without a product', () => {
        expect(selectIsStakingManageableSymbol(createState(), asNetworkSymbol('btc'))).toBe(false);
    });

    it('is false while the platform manages a subset without stake', () => {
        expect(
            selectIsStakingManageableSymbol(
                createState({ platform: 'mobile', descriptors: [paused] }),
                asNetworkSymbol('eth'),
            ),
        ).toBe(false);
        expect(
            selectIsStakingManageableSymbol(
                createState({ descriptors: [paused] }),
                asNetworkSymbol('eth'),
            ),
        ).toBe(true);
    });
});

describe('selectIsStakingPromotedSymbol', () => {
    it('promotes a mainnet product the platform shows or manages', () => {
        const state = createState();

        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('sol'), 'offered')).toBe(true);
        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('sol'), 'manageable')).toBe(
            true,
        );
        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('ada'), 'offered')).toBe(true);
    });

    it('does not promote a product the platform cannot stake into as manageable', () => {
        expect(
            selectIsStakingPromotedSymbol(createState(), asNetworkSymbol('ada'), 'manageable'),
        ).toBe(false);
    });

    it('never promotes a testnet or a network without a product', () => {
        const state = createState();

        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('thod'), 'offered')).toBe(
            false,
        );
        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('thod'), 'manageable')).toBe(
            false,
        );
        expect(selectIsStakingPromotedSymbol(state, asNetworkSymbol('btc'), 'offered')).toBe(false);
    });
});

describe('selectStakingAccountRateProductDescriptor', () => {
    it('is the product of the account counted position', () => {
        const state = createAccountState();

        expect(selectStakingAccountRateProductDescriptor(state, fivebinariesAccount.key)).toEqual(
            adaFivebinaries,
        );
        expect(selectStakingAccountRateProductDescriptor(state, ethAccount.key)).toEqual(manage);
    });

    it('is the stakeable product of the network for an account without a counted position', () => {
        const state = createAccountState();

        expect(selectStakingAccountRateProductDescriptor(state, unstakedAdaAccount.key)).toEqual(
            adaEverstake,
        );
        expect(selectStakingAccountRateProductDescriptor(state, solAccount.key)).toEqual(subset);
    });

    it('is the stakeable product of the network for a position delegated nowhere', () => {
        expect(
            selectStakingAccountRateProductDescriptor(
                createAccountState(),
                undelegatedAdaAccount.key,
            ),
        ).toEqual(adaEverstake);
    });

    it('is null without a stakeable product or without the account', () => {
        const state = createAccountState();

        expect(selectStakingAccountRateProductDescriptor(state, btcAccount.key)).toBeNull();
        expect(selectStakingAccountRateProductDescriptor(state, unknownAccountKey)).toBeNull();
    });
});

describe('selectStakingAccountShownProductDescriptor', () => {
    it('is the product of the account counted position, delegated or not', () => {
        const state = createAccountState();

        expect(selectStakingAccountShownProductDescriptor(state, ethAccount.key)).toEqual(manage);
        expect(
            selectStakingAccountShownProductDescriptor(state, undelegatedAdaAccount.key),
        ).toEqual(adaExternal);
    });

    it('is the stakeable product of the network for an account without a counted position', () => {
        const state = createAccountState();

        expect(selectStakingAccountShownProductDescriptor(state, unstakedAdaAccount.key)).toEqual(
            adaEverstake,
        );
        expect(selectStakingAccountShownProductDescriptor(state, solAccount.key)).toEqual(subset);
    });

    it('is null without a stakeable product or without the account', () => {
        const state = createAccountState();

        expect(selectStakingAccountShownProductDescriptor(state, btcAccount.key)).toBeNull();
        expect(selectStakingAccountShownProductDescriptor(state, unknownAccountKey)).toBeNull();
    });
});

describe('selectStakingAccountShownProductDescriptor for a requested product', () => {
    // A Cardano stake key delegates to one pool, so its products exclude each other on an account.
    const exclusiveEverstake: StakingProductDescriptor = {
        ...adaEverstake,
        exclusivity: 'account',
    };
    const exclusiveFivebinaries: StakingProductDescriptor = {
        ...adaFivebinaries,
        exclusivity: 'account',
    };

    const createResolverState = (
        descriptors: readonly StakingProductDescriptor[] = [
            manage,
            exclusiveEverstake,
            exclusiveFivebinaries,
            subset,
            external,
        ],
    ): StakingAccountProductRootState => ({
        earn: {
            staking: mockStakingState({
                descriptors,
                positions: {
                    [everstakeAccount.key]: [adaPosition(exclusiveEverstake.id)],
                    [fivebinariesAccount.key]: [adaPosition(exclusiveFivebinaries.id)],
                    [solAccount.key]: [
                        mockStakingPosition({ productId: external.id, operations: [] }),
                    ],
                },
            }),
        },
        wallet: {
            accounts: [
                everstakeAccount,
                fivebinariesAccount,
                unstakedAdaAccount,
                ethAccount,
                solAccount,
            ],
        },
    });

    it('is the requested product while the account holds a position in it', () => {
        const state = createResolverState();

        expect(
            selectStakingAccountShownProductDescriptor(
                state,
                fivebinariesAccount.key,
                exclusiveFivebinaries.id,
            ),
        ).toBe(exclusiveFivebinaries);
        expect(selectStakingAccountShownProductDescriptor(state, solAccount.key, external.id)).toBe(
            external,
        );
    });

    it('is the exclusive product the account holds when another one was requested', () => {
        const state = createResolverState();

        expect(
            selectStakingAccountShownProductDescriptor(
                state,
                fivebinariesAccount.key,
                exclusiveEverstake.id,
            ),
        ).toBe(exclusiveFivebinaries);
        expect(
            selectStakingAccountShownProductDescriptor(
                state,
                everstakeAccount.key,
                exclusiveFivebinaries.id,
            ),
        ).toBe(exclusiveEverstake);
    });

    it('keeps a requested product that takes new stake, whatever else the account holds', () => {
        const state = createResolverState();

        expect(
            selectStakingAccountShownProductDescriptor(
                state,
                unstakedAdaAccount.key,
                exclusiveEverstake.id,
            ),
        ).toBe(exclusiveEverstake);
        // Solana products do not exclude each other, so the external stake moves nothing.
        expect(selectStakingAccountShownProductDescriptor(state, solAccount.key, subset.id)).toBe(
            subset,
        );
    });

    it('is the product the network stakes on when the requested one holds nothing and takes no stake', () => {
        const state = createResolverState();

        expect(
            selectStakingAccountShownProductDescriptor(
                state,
                unstakedAdaAccount.key,
                exclusiveFivebinaries.id,
            ),
        ).toBe(exclusiveEverstake);
        expect(selectStakingAccountShownProductDescriptor(state, ethAccount.key, external.id)).toBe(
            subset,
        );
    });

    it('stays on the requested product when the network stakes on nothing', () => {
        const state = createResolverState([external]);

        expect(selectStakingAccountShownProductDescriptor(state, ethAccount.key, external.id)).toBe(
            external,
        );
    });

    it.each([
        {
            name: 'exclusive products',
            state: createResolverState(),
            expectedByAccount: {
                [everstakeAccount.key]: exclusiveEverstake,
                [fivebinariesAccount.key]: exclusiveFivebinaries,
                [unstakedAdaAccount.key]: exclusiveEverstake,
                [ethAccount.key]: manage,
                [solAccount.key]: subset,
            },
        },
        {
            name: 'all accounts',
            state: createAccountState(),
            expectedByAccount: {
                [everstakeAccount.key]: adaEverstake,
                [fivebinariesAccount.key]: adaFivebinaries,
                [externalAccount.key]: adaExternal,
                [unstakedAdaAccount.key]: adaEverstake,
                [undelegatedAdaAccount.key]: adaExternal,
                [ethAccount.key]: manage,
                [solAccount.key]: subset,
                [btcAccount.key]: null,
            },
        },
    ])('keeps the product selected on arrival for $name', ({ state, expectedByAccount }) => {
        for (const { key } of state.wallet.accounts) {
            const shown = selectStakingAccountShownProductDescriptor(state, key);

            expect(shown).toEqual(expectedByAccount[key]);
            if (shown !== null) {
                expect(selectStakingAccountShownProductDescriptor(state, key, shown.id)).toEqual(
                    shown,
                );
            }
        }
    });

    it('is null for a product that is not registered', () => {
        expect(
            selectStakingAccountShownProductDescriptor(
                createResolverState(),
                ethAccount.key,
                testnet.id,
            ),
        ).toBeNull();
    });
});

describe('selectIsStakingAccountDelegatedOutside', () => {
    it('is true for a counted position on a product that offers no stake', () => {
        const state = createAccountState();

        expect(selectIsStakingAccountDelegatedOutside(state, fivebinariesAccount.key)).toBe(true);
        expect(selectIsStakingAccountDelegatedOutside(state, externalAccount.key)).toBe(true);
    });

    it('is false on a stakeable product and without a position', () => {
        const state = createAccountState();

        expect(selectIsStakingAccountDelegatedOutside(state, everstakeAccount.key)).toBe(false);
        expect(selectIsStakingAccountDelegatedOutside(state, ethAccount.key)).toBe(false);
        expect(selectIsStakingAccountDelegatedOutside(state, unstakedAdaAccount.key)).toBe(false);
    });

    it('ignores an uncounted position', () => {
        expect(selectIsStakingAccountDelegatedOutside(createAccountState(), solAccount.key)).toBe(
            false,
        );
    });

    it('is false for a registered stake key without a pool', () => {
        expect(
            selectIsStakingAccountDelegatedOutside(createAccountState(), undelegatedAdaAccount.key),
        ).toBe(false);
    });

    it('answers the same on a platform where the product is read-only', () => {
        const state = createAccountState('mobile');

        expect(selectIsStakingAccountDelegatedOutside(state, fivebinariesAccount.key)).toBe(true);
        expect(selectIsStakingAccountDelegatedOutside(state, everstakeAccount.key)).toBe(false);
    });

    it('is false on a product whose platform subset omits stake', () => {
        const state: AccessState & AccountsRootState = {
            ...createState({ platform: 'mobile', descriptors: [paused] }),
            earn: {
                staking: mockStakingState({
                    platform: 'mobile',
                    descriptors: [paused],
                    positions: {
                        [ethAccount.key]: [mockStakingPosition({ productId: paused.id })],
                    },
                }),
            },
            wallet: { accounts: [ethAccount] },
        };

        expect(selectIsStakingAccountDelegatedOutside(state, ethAccount.key)).toBe(false);
    });
});

describe('selectStakingPromoProductDescriptors', () => {
    it('lists the mainnet products in network order while testnets are off', () => {
        expect(
            selectStakingPromoProductDescriptors(createState(), false).map(({ id }) => id),
        ).toEqual([manage.id, subset.id, readOnly.id, gated.id]);
    });

    it('adds the testnet products while testnets are on', () => {
        expect(
            selectStakingPromoProductDescriptors(createState(), true).map(({ id }) => id),
        ).toEqual([manage.id, testnet.id, subset.id, readOnly.id, gated.id]);
    });

    it('leaves out products hidden on the platform', () => {
        expect(
            selectStakingPromoProductDescriptors(createState({ platform: 'mobile' }), false).map(
                ({ id }) => id,
            ),
        ).toEqual([manage.id, subset.id, gated.id]);
    });

    it('leaves out a product whose platform subset omits stake', () => {
        expect(
            selectStakingPromoProductDescriptors(
                createState({ platform: 'mobile', descriptors: [paused] }),
                false,
            ),
        ).toEqual([]);
    });

    it('keeps the reference across a recreated state', () => {
        expect(selectStakingPromoProductDescriptors(createState(), false)).toBe(
            selectStakingPromoProductDescriptors(createState(), false),
        );
    });
});
