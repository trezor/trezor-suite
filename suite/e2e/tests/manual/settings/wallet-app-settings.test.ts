import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe.skip('MEV protection', { tag: ['@group=manual'] }, () => {
    test(
        'MEV protection',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that MEV protection can be toggled and is applied to Ethereum transactions.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Funded Ethereum account',
                    'Funded Bitcoin account',
                ],
                steps: [
                    'Navigate to "Settings" > "Application" > "Security"',
                    'Locate the "MEV protection" toggle and enable it',
                    'Navigate to a funded Ethereum account and open the "Send" form',
                    'Fill in a valid recipient and amount',
                    'Send the transaction and confirm the actual routing changes: cross-check in blinklabs whether the transaction can be found',
                    'Disable the setting in Settings',
                    'Send another transaction with the setting disabled and confirm in blinklabs that the transaction cannot be found',
                    'With the setting still disabled, send a transaction from the funded Bitcoin account and confirm it is broadcast successfully',
                ],
                category: TestCategory.Settings,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'MEV protection on yield approval and deposit',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the yield approval and deposit transactions follow the MEV protection setting.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Ethereum account with a yield-eligible token without prior approval for the vault',
                ],
                steps: [
                    'Enable "MEV protection" in "Settings" > "Application" > "Security"',
                    'Start a yield deposit, send the approval and confirm it was routed through the protected RPC',
                    'Send the deposit and confirm it was routed through the protected RPC',
                    'Disable "MEV protection" and repeat the approval and the deposit; confirm both are broadcast without the protected RPC',
                ],
                category: TestCategory.Settings,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );
});
