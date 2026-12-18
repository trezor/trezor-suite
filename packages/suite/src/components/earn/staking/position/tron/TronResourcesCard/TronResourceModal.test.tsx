import '@suite-common/test-utils/globalOverrides';

import userEvent from '@testing-library/user-event';

import { TronResourceModal } from './TronResourceModal';
import {
    TRON_DETAILS,
    ZERO_BALANCES,
    amount,
    createStakingTestState,
    mockPosition,
    renderStakingTestComponent,
    trxAccount,
    trxProduct,
} from '../../../stakingTestState';
import { StakingPositionDetailProvider } from '../../useStakingPositionDetail';

const renderDialog = () => {
    const onClose = jest.fn();

    renderStakingTestComponent(
        <StakingPositionDetailProvider account={trxAccount} descriptor={trxProduct}>
            <TronResourceModal resourceType="energy" onClose={onClose} />
        </StakingPositionDetailProvider>,
        {
            state: createStakingTestState({
                accounts: [trxAccount],
                positions: {
                    [trxAccount.key]: [
                        mockPosition(trxProduct.id, {
                            balances: { ...ZERO_BALANCES, staked: amount('100000000') },
                            operations: ['stake', 'unstake', 'vote'],
                            details: TRON_DETAILS,
                        }),
                    ],
                },
            }),
        },
    );

    return { onClose };
};

describe('TronResourceModal', () => {
    it('closes on Escape', async () => {
        const { onClose } = renderDialog();

        await userEvent.keyboard('{Escape}');

        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
