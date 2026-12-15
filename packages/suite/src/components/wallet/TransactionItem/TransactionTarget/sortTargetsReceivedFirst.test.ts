import { type Target, createSimpleTarget, createTokenTarget } from '@suite-common/wallet-core';

import { sortTargetsReceivedFirst } from './sortTargetsReceivedFirst';

const USDC_CONTRACT = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const DAI_CONTRACT = '0x6b175474e89094c44da98b954eedeac495271d0f';

const routerTarget = createSimpleTarget({
    n: 0,
    addresses: ['0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45'],
    isAddress: true,
    amount: '500000000000000000',
});

const getTokenTarget = (type: 'sent' | 'recv', contract: string) =>
    createTokenTarget({
        type,
        standard: 'ERC20',
        contract,
        symbol: 'TKN',
        decimals: 6,
        amount: '1640000000',
        from: '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45',
        to: '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8',
    });

describe(sortTargetsReceivedFirst.name, () => {
    it('puts the received leg of a swap before the paid one', () => {
        const receivedToken = getTokenTarget('recv', USDC_CONTRACT);
        const targets: Target[] = [routerTarget, receivedToken];

        expect(sortTargetsReceivedFirst({ targets, transactionType: 'sent' })).toEqual([
            receivedToken,
            routerTarget,
        ]);
    });

    it('keeps the order of the targets that all go the same way', () => {
        const targets: Target[] = [
            routerTarget,
            getTokenTarget('sent', USDC_CONTRACT),
            getTokenTarget('sent', DAI_CONTRACT),
        ];

        expect(sortTargetsReceivedFirst({ targets, transactionType: 'sent' })).toEqual(targets);
    });

    it('counts the plain targets of a received transaction as received', () => {
        const sentToken = getTokenTarget('sent', USDC_CONTRACT);
        const targets: Target[] = [sentToken, routerTarget];

        expect(sortTargetsReceivedFirst({ targets, transactionType: 'recv' })).toEqual([
            routerTarget,
            sentToken,
        ]);
    });

    it('does not reorder the array it was given', () => {
        const targets: Target[] = [routerTarget, getTokenTarget('recv', USDC_CONTRACT)];

        sortTargetsReceivedFirst({ targets, transactionType: 'sent' });

        expect(targets[0]).toBe(routerTarget);
    });
});
