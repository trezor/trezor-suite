import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    selectEarnStakingOpportunities,
    selectEarnYieldOpportunities,
} from './earnOpportunitySelectors';
import {
    ADA,
    ETH,
    SOL,
    THOD,
    TRX,
    adaProduct,
    createEarnStakingTableState,
    ethProduct,
    messageSystemWithStakeOff,
    mockAccount,
    solProduct,
    trxProduct,
} from './staking/earnStakingTableTestState';

const BASE = asNetworkSymbol('base');

const ethAccount = mockAccount({ symbol: ETH, descriptor: '0xeth' });
const adaAccount = mockAccount({ symbol: ADA, descriptor: 'addr1ada' });
const thodAccount = mockAccount({ symbol: THOD, descriptor: '0xthod' });
const baseAccount = mockAccount({ symbol: BASE, descriptor: '0xbase' });

const mockVault = (id: string, network: YieldDtoV2['network'], rate: number) =>
    ({
        id,
        network,
        token: {
            address: '0x' + 'b'.repeat(40),
            symbol: 'USDC',
            name: 'USD Coin',
            decimals: 6,
            network,
        },
        outputToken: {
            address: '0x' + 'a'.repeat(40),
            symbol: 'vUSDC',
            name: `Vault ${id}`,
            decimals: 6,
            network,
        },
        rewardRate: { total: rate },
    }) as YieldDtoV2;

const ethVault = mockVault('ethereum-usdc', 'ethereum', 0.04);
const ethBestVault = mockVault('ethereum-usdc-best', 'ethereum', 0.06);
const baseVault = mockVault('base-usdc', 'base', 0.05);
const vaults = [ethVault, baseVault, ethBestVault];

describe('selectEarnStakingOpportunities', () => {
    const selectIds = (state: ReturnType<typeof createEarnStakingTableState>) =>
        selectEarnStakingOpportunities(state).map(({ id }) => id);

    it('lists the mainnet products the device could stake on, in network order', () => {
        expect(
            selectIds(createEarnStakingTableState({ accounts: [ethAccount, thodAccount] })),
        ).toEqual([ethProduct.id, solProduct.id, adaProduct.id, trxProduct.id]);
    });

    it('leaves out a network the device does not support and holds no account on', () => {
        const unavailableCapabilities = { [SOL]: 'no-support', [ADA]: 'no-support' } as const;

        expect(selectIds(createEarnStakingTableState({ unavailableCapabilities }))).toEqual([
            ethProduct.id,
            trxProduct.id,
        ]);
        expect(
            selectIds(
                createEarnStakingTableState({ accounts: [adaAccount], unavailableCapabilities }),
            ),
        ).toEqual([ethProduct.id, adaProduct.id, trxProduct.id]);
    });

    it('leaves out a network whose stake is switched off, unless an account is there', () => {
        const messageSystem = messageSystemWithStakeOff('ada.staking.stake');

        expect(selectIds(createEarnStakingTableState({ messageSystem }))).toEqual([
            ethProduct.id,
            solProduct.id,
            trxProduct.id,
        ]);
        expect(
            selectIds(createEarnStakingTableState({ accounts: [adaAccount], messageSystem })),
        ).toEqual([ethProduct.id, solProduct.id, adaProduct.id, trxProduct.id]);
    });

    it('keeps its reference while its content is the same', () => {
        const state = createEarnStakingTableState();

        expect(selectEarnStakingOpportunities({ ...state })).toBe(
            selectEarnStakingOpportunities(state),
        );
    });

    it('lists nothing on a device that can stake on no network', () => {
        const state = createEarnStakingTableState({
            unavailableCapabilities: {
                [ETH]: 'no-support',
                [SOL]: 'no-support',
                [ADA]: 'no-support',
                [TRX]: 'no-support',
            },
        });

        expect(selectEarnStakingOpportunities(state)).toEqual([]);
    });
});

describe('selectEarnYieldOpportunities', () => {
    const selectIds = (state: ReturnType<typeof createEarnStakingTableState>) =>
        selectEarnYieldOpportunities(state, vaults).map(({ yieldId }) => yieldId);

    it('lists the vaults of the networks the device supports, best rate first', () => {
        expect(selectIds(createEarnStakingTableState())).toEqual([ethBestVault.id, ethVault.id]);
    });

    it('lists the vaults of a network the device holds an account on', () => {
        expect(selectIds(createEarnStakingTableState({ accounts: [baseAccount] }))).toEqual([
            ethBestVault.id,
            baseVault.id,
            ethVault.id,
        ]);
    });

    it('leaves out the vaults of a network the device does not support and holds no account on', () => {
        const unavailableCapabilities = { [ETH]: 'no-support' } as const;

        expect(selectIds(createEarnStakingTableState({ unavailableCapabilities }))).toEqual([]);
        expect(
            selectIds(
                createEarnStakingTableState({ accounts: [ethAccount], unavailableCapabilities }),
            ),
        ).toEqual([ethBestVault.id, ethVault.id]);
    });

    it('keeps its reference while its content is the same', () => {
        const state = createEarnStakingTableState();

        expect(selectEarnYieldOpportunities({ ...state }, vaults)).toBe(
            selectEarnYieldOpportunities(state, vaults),
        );
    });
});
