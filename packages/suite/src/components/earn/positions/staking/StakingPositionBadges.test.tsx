import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import {
    type StakingPosition,
    type StakingPositionTarget,
    type StakingProductDescriptor,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';
import { mockNetworksServices } from '@suite-common/networks/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { StakingPositionBadges } from './StakingPositionBadges';
import { type MockSuiteState } from '../../../../../mocks/mockInitialAppState';
import {
    ADA,
    ZERO_BALANCES,
    adaProduct,
    amount,
    createEarnStakingTableState,
    ethProduct,
    mockAccount,
    mockStakedPosition,
    trxProduct,
} from '../../dashboard/staking/earnStakingTableTestState';

const HUNDRED_TRX = '100000000';
const FORTY_TRX = '40000000';

const TWO_ETH = '2000000000000000000';

const HUNDRED_ADA = '100000000';

const votesLeftMessage: MessageDescriptor = messages.TR_EARN_STAKING_TRX_VOTES_LEFT_BADGE;
/** The badge text without its number, which the badge renders as a separate element. */
const VOTES_LEFT = createIntl({ locale: 'en' })
    .formatMessage(votesLeftMessage, { count: 40 })
    .replace('40', '')
    .trim();

const adaExternalProduct = mockStakingProductDescriptor({
    networkSymbol: ADA,
    providerId: stakingProviderIdSchema.parse('external'),
    type: 'native',
    operations: ['unstake', 'claim', 'vote'],
    options: [],
    consentKey: null,
});

const adaTarget: StakingPositionTarget = {
    address: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
    providerId: adaExternalProduct.providerId,
    amount: amount(HUNDRED_ADA),
};

const BADGES_ACCOUNT_KEY = mockAccount({ symbol: ADA, descriptor: 'ADA' }).key;

type RenderPositionBadgesParams = {
    position: StakingPosition;
    descriptor: StakingProductDescriptor;
    rate: number;
};

// The badges describe the position they are given, so the store holds no position at all.
const renderPositionBadges = ({ position, descriptor, rate }: RenderPositionBadgesParams) => {
    const preloadedState = createEarnStakingTableState();
    const { services } = createTestCompositionRoot<void, MockSuiteState>({ preloadedState });

    renderWithProviders(
        { ...services, networks: mockNetworksServices() },
        <StakingPositionBadges
            accountKey={BADGES_ACCOUNT_KEY}
            position={position}
            descriptor={descriptor}
            rate={rate}
            rateKind={descriptor.rateKind}
        />,
    );
};

const stakedTrxBalances: StakingPosition['balances'] = {
    ...ZERO_BALANCES,
    staked: amount(HUNDRED_TRX),
};

const renderBadges = (
    unallocatedVotingPower: string,
    balances: StakingPosition['balances'] = stakedTrxBalances,
) => {
    const details: StakingPosition['details'] = {
        kind: 'tron-staking',
        frozen: { energy: amount(HUNDRED_TRX), bandwidth: amount('0') },
        delegated: { energy: amount('0'), bandwidth: amount('0') },
        votingPower: amount(HUNDRED_TRX),
        unallocatedVotingPower: amount(unallocatedVotingPower),
        rewardClaimAvailableAt: null,
    };

    renderPositionBadges({
        position: mockStakedPosition(trxProduct.id, HUNDRED_TRX, { details, balances }),
        descriptor: trxProduct,
        rate: 4.2,
    });
};

const renderEthBadges = (balances: StakingPosition['balances']) =>
    renderPositionBadges({
        position: mockStakedPosition(ethProduct.id, TWO_ETH, { balances }),
        descriptor: ethProduct,
        rate: 3.4,
    });

describe('StakingPositionBadges', () => {
    it('asks to assign votes instead of showing an APR when no vote is assigned', () => {
        renderBadges(HUNDRED_TRX);

        expect(
            screen.getByText(messages.TR_EARN_STAKING_TRX_NO_VOTES_BADGE.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/APR/)).not.toBeInTheDocument();
    });

    it('limits the APR to the assigned votes when some votes are left', () => {
        renderBadges(FORTY_TRX);

        expect(screen.getByText(/APR on assigned votes/)).toBeInTheDocument();
        expect(screen.getByText(VOTES_LEFT, { exact: false })).toBeInTheDocument();
    });

    it('shows the plain APR when every vote is assigned', () => {
        renderBadges('0');

        expect(screen.getByText(/APR$/)).toBeInTheDocument();
        expect(screen.queryByText(VOTES_LEFT, { exact: false })).not.toBeInTheDocument();
    });

    it('shows a whole Ethereum position ready to withdraw instead of its APY', () => {
        renderEthBadges({ ...ZERO_BALANCES, withdrawable: amount(TWO_ETH) });

        expect(
            screen.getByText(messages.TR_EARN_STAKING_READY_TO_WITHDRAW.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/APY/)).not.toBeInTheDocument();
    });

    it('shows a whole Tron position ready to withdraw instead of its APR', () => {
        renderBadges('0', { ...ZERO_BALANCES, withdrawable: amount(HUNDRED_TRX) });

        expect(
            screen.getByText(messages.TR_EARN_STAKING_READY_TO_WITHDRAW.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/APR/)).not.toBeInTheDocument();
    });

    it('shows a whole position that is unstaking instead of its rate', () => {
        renderEthBadges({ ...ZERO_BALANCES, unstaking: amount(TWO_ETH) });

        expect(
            screen.getByText(messages.TR_EARN_STAKING_UNSTAKING.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/APY/)).not.toBeInTheDocument();
    });

    it('keeps the rate while part of the position still earns', () => {
        renderEthBadges({
            ...ZERO_BALANCES,
            staked: amount(TWO_ETH),
            withdrawable: amount(TWO_ETH),
        });

        expect(screen.getByText(/APY/)).toBeInTheDocument();
        expect(
            screen.queryByText(messages.TR_EARN_STAKING_READY_TO_WITHDRAW.defaultMessage),
        ).not.toBeInTheDocument();
    });

    it('marks a position delegated to a pool its product takes no new stake for', () => {
        renderPositionBadges({
            position: mockStakedPosition(adaExternalProduct.id, HUNDRED_ADA, {
                targets: [adaTarget],
            }),
            descriptor: adaExternalProduct,
            rate: 2.4,
        });

        expect(
            screen.getByText(messages.TR_EARN_STAKING_ADA_EXTERNAL_POOL.defaultMessage),
        ).toBeInTheDocument();
        expect(screen.queryByText(/APY/)).not.toBeInTheDocument();
    });

    it('keeps the rate of a position delegated to a pool its product stakes on', () => {
        renderPositionBadges({
            position: mockStakedPosition(adaProduct.id, HUNDRED_ADA, { targets: [adaTarget] }),
            descriptor: adaProduct,
            rate: 2.4,
        });

        expect(screen.getByText(/APY/)).toBeInTheDocument();
        expect(
            screen.queryByText(messages.TR_EARN_STAKING_ADA_EXTERNAL_POOL.defaultMessage),
        ).not.toBeInTheDocument();
    });

    it('warns of reduced rewards on a position of an outdated provider', () => {
        renderPositionBadges({
            position: mockStakedPosition(adaExternalProduct.id, HUNDRED_ADA, {
                targets: [adaTarget],
                warnings: [
                    { code: 'outdated-provider', providerId: adaExternalProduct.providerId },
                ],
            }),
            descriptor: adaExternalProduct,
            rate: 2.4,
        });

        expect(screen.getByText(messages.TR_EARN_NO_REWARDS.defaultMessage)).toBeInTheDocument();
    });
});
