import { mockStakingProductDescriptor } from '@suite-common/earn-staking-common/mocks';

import { getEarnTransactionFlow } from './getEarnTransactionFlow';

const ownNames = mockStakingProductDescriptor({ transactionFlows: {} });

describe('getEarnTransactionFlow', () => {
    it.each([
        ['stake', 'stake'],
        ['unstake', 'unstake'],
        ['withdraw', 'withdraw'],
        ['claim', 'claim'],
        ['vote', 'vote'],
        ['redelegate', 'vote'],
    ] as const)('reports %s as the %s flow when the product names no other', (operation, flow) => {
        expect(getEarnTransactionFlow(ownNames, operation)).toBe(flow);
    });

    it('reports an operation under the flow the product names for it', () => {
        const eth = mockStakingProductDescriptor({ transactionFlows: { withdraw: 'claim' } });
        const ada = mockStakingProductDescriptor({
            operations: ['stake', 'redelegate'],
            transactionFlows: { redelegate: 'vote' },
        });

        expect(getEarnTransactionFlow(eth, 'withdraw')).toBe('claim');
        expect(getEarnTransactionFlow(eth, 'stake')).toBe('stake');
        expect(getEarnTransactionFlow(ada, 'redelegate')).toBe('vote');
    });
});
