import { type ResolvedStakingProductAccess } from '@suite-common/earn-staking';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { Feature } from '@suite-common/message-system';

import { getStakingClaimBlockedReason } from './getStakingClaimBlockedReason';
import {
    ZERO_BALANCES,
    adaProduct,
    amount,
    mockStakedPosition,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const ONE_TRX = '1000000';

const MANAGED: ResolvedStakingProductAccess = {
    access: 'manage',
    operations: ['stake', 'unstake', 'withdraw', 'claim', 'vote'],
    disabled: {},
};

const SWITCHED_OFF: ResolvedStakingProductAccess = {
    access: 'manage',
    operations: ['stake', 'unstake', 'withdraw', 'vote'],
    disabled: { claim: { kind: 'message-system', feature: Feature.claim.trx } },
};

const FIRMWARE_OUTDATED: ResolvedStakingProductAccess = {
    access: 'manage',
    operations: [],
    disabled: { claim: { kind: 'firmware', minFirmware: '2.12.2' } },
};

const READ_ONLY: ResolvedStakingProductAccess = {
    access: 'read-only',
    operations: [],
    disabled: {},
};

const tronPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(trxProduct.id, ONE_TRX, {
        balances: { ...ZERO_BALANCES, staked: amount(ONE_TRX), rewards: amount(ONE_TRX) },
        operations: ['stake', 'unstake', 'claim', 'vote'],
        ...overrides,
    });

const tronPositionOnCooldown = (overrides: Partial<StakingPosition> = {}) =>
    tronPosition({ operations: ['stake', 'unstake', 'vote'], ...overrides });

const cardanoPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockStakedPosition(adaProduct.id, ONE_TRX, { operations: ['unstake', 'vote'], ...overrides });

describe('getStakingClaimBlockedReason', () => {
    it('blocks nothing while the position offers the claim', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPosition(),
                access: MANAGED,
                isClaimOnCooldown: false,
            }),
        ).toBeNull();
    });

    it('names the cooldown, during which the position does not offer the claim', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPositionOnCooldown(),
                access: MANAGED,
                isClaimOnCooldown: true,
            }),
        ).toBe('cooldown');
    });

    it('names the cooldown and not a pending vote, which does not hold the claim', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPositionOnCooldown({
                    pendingTransactions: [{ txid: 'vote-txid', operation: 'vote' }],
                }),
                access: MANAGED,
                isClaimOnCooldown: true,
            }),
        ).toBe('cooldown');
    });

    it.each([
        ['outside the cooldown', tronPosition(), false],
        ['during the cooldown', tronPositionOnCooldown(), true],
    ])('names the message-system switch %s', (_name, position, isClaimOnCooldown) => {
        expect(
            getStakingClaimBlockedReason({ position, access: SWITCHED_OFF, isClaimOnCooldown }),
        ).toBe('switched-off');
    });

    it('leaves the claim open below the minimum firmware, where a click asks for the update', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPosition(),
                access: FIRMWARE_OUTDATED,
                isClaimOnCooldown: false,
            }),
        ).toBeNull();
    });

    it('names the missing DRep', () => {
        expect(
            getStakingClaimBlockedReason({
                position: cardanoPosition({ warnings: [{ code: 'missing-drep' }] }),
                access: MANAGED,
                isClaimOnCooldown: false,
            }),
        ).toBe('missing-drep');
    });

    it.each([
        ['a pending claim', MANAGED],
        ['a pending claim below the minimum firmware', FIRMWARE_OUTDATED],
    ])('names %s', (_name, access) => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPosition({
                    pendingTransactions: [{ txid: 'claim-txid', operation: 'claim' }],
                }),
                access,
                isClaimOnCooldown: false,
            }),
        ).toBe('transaction-pending');
    });

    it('names the pending transaction for which the position withholds the claim', () => {
        expect(
            getStakingClaimBlockedReason({
                position: cardanoPosition({
                    pendingTransactions: [{ txid: 'unstake-txid', operation: 'unstake' }],
                }),
                access: MANAGED,
                isClaimOnCooldown: false,
            }),
        ).toBe('transaction-pending');
    });

    it('leaves the claim open while another transaction is pending', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPosition({
                    pendingTransactions: [{ txid: 'vote-txid', operation: 'vote' }],
                }),
                access: MANAGED,
                isClaimOnCooldown: false,
            }),
        ).toBeNull();
    });

    it('has no explanation for a product the platform only shows', () => {
        expect(
            getStakingClaimBlockedReason({
                position: tronPosition(),
                access: READ_ONLY,
                isClaimOnCooldown: false,
            }),
        ).toBe('not-offered');
    });
});
