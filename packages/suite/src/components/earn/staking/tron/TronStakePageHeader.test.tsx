import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { events } from '@suite/analytics';
import { type StakingSessionStep } from '@suite-common/earn-staking';
import { mockStakingSession, mockStakingState } from '@suite-common/earn-staking/mocks';
import { mockStakingPlan, mockStakingStep } from '@suite-common/earn-staking-common/mocks';

import {
    createStakingTestState,
    mockPosition,
    products,
    renderStakingTestComponent,
    trxAccount,
    trxProduct,
} from '#src/components/earn/staking/stakingTestState';

import { TronStakePageHeader } from './TronStakePageHeader';

jest.mock('@suite/router', () => ({
    ...jest.requireActual('@suite/router'),
    goBackThunk: jest.fn(() => () => undefined),
}));

type PageHeaderProps = { onBack: () => void };

// The layout's page header reads the router history, which this test has no use for.
jest.mock('#src/components/earn/common/EarnAccountPageHeader', () => ({
    EarnAccountPageHeader: ({ onBack }: PageHeaderProps) => (
        <button type="button" data-testid="back" onClick={onBack} />
    ),
}));

const BACK_BUTTON = 'back';

const position = mockPosition(trxProduct.id, { operations: ['stake', 'unstake', 'vote'] });

const renderHeader = (step?: StakingSessionStep) => {
    const base = createStakingTestState({ accounts: [trxAccount] });
    const session = mockStakingSession({
        accountKey: trxAccount.key,
        plan: mockStakingPlan({
            productId: trxProduct.id,
            operation: 'unstake',
            steps: [mockStakingStep({ id: 'unstake', kind: 'unstake', awaitConfirmation: true })],
        }),
    });

    return renderStakingTestComponent(<TronStakePageHeader account={trxAccount} />, {
        state: {
            ...base,
            router: {
                ...base.router,
                route: { ...base.router.route, name: 'earn-tron-unstake' },
            } as typeof base.router,
            earn: {
                staking: mockStakingState({
                    descriptors: products,
                    positions: { [trxAccount.key]: [position] },
                    sessions: step === undefined ? [] : [{ ...session, steps: [step] }],
                }),
            },
        },
    });
};

const unstakeStep = {
    id: 'unstake',
    kind: 'unstake',
    awaitConfirmation: true,
    error: null,
} as const;

describe('TronStakePageHeader', () => {
    it('reports the flow as closed when the page is left before it starts', async () => {
        const user = userEvent.setup();
        const { report } = renderHeader();

        await user.click(screen.getByTestId(BACK_BUTTON));

        expect(report).toHaveBeenCalledWith({
            type: events.stakingUnstakeEvent.name,
            payload: { action: 'close', networkSymbol: 'trx', step: 'unstake-form-modal' },
        });
    });

    it('reports the flow as closed when the page is left while its transaction confirms', async () => {
        const user = userEvent.setup();
        const { report } = renderHeader({
            ...unstakeStep,
            review: 'app-and-device',
            status: 'awaiting',
            txid: 'tx-unstake',
            replacements: [],
        });

        await user.click(screen.getByTestId(BACK_BUTTON));

        expect(report).toHaveBeenCalledTimes(1);
    });

    it('reports no close once the flow is complete', async () => {
        const user = userEvent.setup();
        const { report } = renderHeader({
            ...unstakeStep,
            review: 'app-and-device',
            status: 'done',
            txid: 'tx-unstake',
        });

        await user.click(screen.getByTestId(BACK_BUTTON));

        expect(report).not.toHaveBeenCalled();
    });
});
