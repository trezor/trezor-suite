import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe.skip('Account overview', { tag: ['@group=manual'] }, () => {
    test(
        'Account graph and summary tiles',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the account graph and the All/Incoming/Outgoing tiles render correct data.',
                prerequisites: [
                    'Seeded Trezor device with transactions (e.g. "all" seed)',
                    'Connected Trezor Suite',
                ],
                steps: [
                    'Navigate to an account with transaction history',
                    'Confirm the account graph is rendered with data',
                    'Hover over the graph and confirm a tooltip with date and value is shown',
                    'Confirm the graph values never go below zero',
                    'Confirm the graph dates are correct',
                    'Switch the graph time range and confirm it re-renders for every range',
                    'Confirm the "All", "Incoming" and "Outgoing" tiles display values',
                    'Switch between the tiles and confirm the graph/summary updates accordingly',
                    'Cross-check the tile values roughly match the transaction history',
                ],
                category: TestCategory.Accounts,
                priority: TestPriority.High,
                stream: TestStream.Wallet,
            }),
        },
        async () => {},
    );

    test(
        'Asset list and staking on the account overview',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the account overview lists what the account holds, with the stake on a row of its own.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite with the asset-first Home experiment on',
                    'Ethereum account with tokens and an active stake',
                    'Account holding only its coin, without tokens or stake (e.g. Bitcoin)',
                ],
                steps: [
                    'Navigate to the Ethereum account and open the "Overview" tab',
                    'Confirm the balance card shows the account total in fiat',
                    'Confirm the asset table lists the coin, the stake and the tokens ordered by value, followed by the transactions',
                    'Confirm the stake is drawn as a "Staking" row with a piggy bank icon and its rate, without a price',
                    'Confirm no separate staking card is shown next to the balance',
                    'Click the "Staking" row and confirm the app navigates to the staking of the account',
                    'Confirm tokens held at zero are collapsed in a group that can be opened',
                    'Toggle the small balances switch in the table menu and confirm small balances are hidden and shown again',
                    'Navigate to the account holding only its coin and confirm its crypto balance is shown below the fiat total',
                    'Confirm no "Staking" row is shown for an account without a stake',
                ],
                category: TestCategory.Accounts,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'Tron energy and bandwidth',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that Tron account displays energy and bandwidth resources correctly.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Funded Tron account, ideally with frozen TRX (non-zero energy/bandwidth)',
                ],
                steps: [
                    'Navigate to the Tron account',
                    'Confirm the energy and bandwidth values are displayed on the account page',
                    'Confirm the values match the on-chain state (cross-check with a Tron explorer)',
                    'Send a TRX transaction and confirm bandwidth consumption is reflected afterwards',
                    'Confirm the send flow communicates when energy/bandwidth covers the fee vs. when TRX is burned',
                ],
                category: TestCategory.Coins,
                priority: TestPriority.Medium,
                stream: TestStream.Network,
            }),
        },
        async () => {},
    );
});
