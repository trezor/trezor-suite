import {
    mockStakingProductDescriptor,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';

import { getEarnTransactionFlow } from './getEarnTransactionFlow';

const ownNames = mockStakingProductDescriptor({ transactionFlows: {} });
const step = mockStakingStep();

describe('getEarnTransactionFlow', () => {
    it.each([
        ['stake', 'stake'],
        ['unstake', 'unstake'],
        ['withdraw', 'withdraw'],
        ['claim', 'claim'],
        ['vote', 'vote'],
        ['redelegate', 'vote'],
    ] as const)('reports %s as the %s flow when the product names no other', (operation, flow) => {
        expect(getEarnTransactionFlow({ descriptor: ownNames, operation, step })).toBe(flow);
    });

    it('reports an operation under the flow the product names for it', () => {
        const eth = mockStakingProductDescriptor({ transactionFlows: { withdraw: 'claim' } });
        const ada = mockStakingProductDescriptor({
            operations: ['stake', 'redelegate'],
            transactionFlows: { redelegate: 'vote' },
        });

        expect(getEarnTransactionFlow({ descriptor: eth, operation: 'withdraw', step })).toBe(
            'claim',
        );
        expect(getEarnTransactionFlow({ descriptor: eth, operation: 'stake', step })).toBe('stake');
        expect(getEarnTransactionFlow({ descriptor: ada, operation: 'redelegate', step })).toBe(
            'vote',
        );
    });

    it('reports a step under the flow it names, whatever the operation', () => {
        const freeze = mockStakingStep({ id: 'freeze', kind: 'freeze', transactionFlow: 'freeze' });
        const eth = mockStakingProductDescriptor({ transactionFlows: { withdraw: 'claim' } });

        expect(
            getEarnTransactionFlow({ descriptor: ownNames, operation: 'stake', step: freeze }),
        ).toBe('freeze');
        expect(
            getEarnTransactionFlow({ descriptor: eth, operation: 'withdraw', step: freeze }),
        ).toBe('freeze');
    });
});
