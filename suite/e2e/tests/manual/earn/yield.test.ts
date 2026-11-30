import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe.skip('Yield', { tag: ['@group=manual'] }, () => {
    test(
        'Yield deposit with ETH wrap and approval flow',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a user can deposit into a yield opportunity, including wrapping ETH and token approval.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Funded Ethereum account (ETH without prior approval for the yield contract)',
                ],
                steps: [
                    'Navigate to the "Earn" page and select a yield opportunity for ETH',
                    'Start the "Deposit" flow and fill in an amount',
                    'Confirm the flow offers wrapping ETH (ETH → WETH) as the first step',
                    'Confirm the wrap transaction on the Trezor device',
                    'Confirm the approval step is required and start it',
                    'Confirm the approval transaction on the device',
                    'Confirm the deposit step follows and approve the deposit transaction on the device',
                    'Confirm the confirmation page shows the "from" and "to" values correctly',
                    'Confirm all transactions appear in history and the deposited position is displayed in the yield overview',
                ],
                category: TestCategory.ETH,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'Yield withdraw with ETH unwrap',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that a user can withdraw from a yield position, including unwrapping WETH back to ETH.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Ethereum account with an active yield position',
                ],
                steps: [
                    'Navigate to the yield position and start the "Withdraw" flow',
                    'Fill in the amount to withdraw (check percentage/Max buttons)',
                    'Confirm the withdraw transaction on the Trezor device',
                    'Confirm the flow offers unwrapping (WETH → ETH)',
                    'Confirm the unwrap transaction on the device',
                    'Confirm the withdrawn ETH is added to the available account balance',
                ],
                category: TestCategory.ETH,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'Yield claim rewards',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can claim yield rewards.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Ethereum account with a yield position and claimable rewards',
                ],
                steps: [
                    'Navigate to the yield position with claimable rewards',
                    'Click "Claim rewards"',
                    'Confirm the claim transaction on the Trezor device',
                    'Confirm the claim transaction appears in history',
                    'Confirm the claimed rewards are reflected in the account balance and the position rewards reset',
                ],
                category: TestCategory.ETH,
                priority: TestPriority.Medium,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'Yield vault detail screen',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the yield vault detail shows the position, the vault information, the available actions and the vault transactions.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Ethereum account with an active yield position and vault transactions in its history',
                    'The same account still holds some of the depositable token',
                ],
                steps: [
                    'Navigate to "Earn" > "My positions" and click the yield position',
                    'Confirm the balance card shows the position in fiat and the vault token amount',
                    'Confirm the info card shows the APY, estimated yearly rewards, reward payout, the amount the position represents, the provider and the vault name',
                    'Hover the APY and confirm the breakdown explains how it is composed',
                    'Confirm the estimated yearly rewards are plausible for the position and the APY',
                    'Click "Deposit more" and confirm the deposit flow opens for this vault; go back and confirm the app returns to the vault detail',
                    'Click "Withdraw" and confirm the withdraw flow opens for this vault; go back and confirm the app returns to the vault detail',
                    'Confirm the transaction list shows only the transactions of this vault (deposits, withdrawals)',
                    'Enable discreet mode and confirm the balance, rewards and represented amount are hidden',
                    'Open the vault detail on an account without a position and confirm "Deposit now" (or "Buy" when the account holds no depositable token) is offered and the position-only rows are not shown',
                ],
                category: TestCategory.ETH,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );
});
