import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe.skip('Trading network edge cases', { tag: ['@group=manual'] }, () => {
    test(
        'XLM token activation in Trade',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that swapping or buying to an inactive Stellar trustline prompts Activate token in Trade before the trade can continue.',
                prerequisites: [
                    'Seeded Trezor device with Stellar support',
                    'Connected Trezor Suite with a funded XLM account (enough above reserve for a trustline)',
                    'Target Stellar token not yet activated on the receive account',
                ],
                steps: [
                    'Open Trade → Swap (or Buy) with To / You buy set to an inactive Stellar token on the Suite XLM account',
                    'Fill a valid amount so the form would otherwise continue',
                    'Confirm the primary CTA becomes Activate token instead of Swap / Continue',
                    'Start activation; confirm the activation fee / modal; approve on the Trezor device',
                    'Confirm the token is activated (toast / Tokens list)',
                    'Return to the trade form; confirm Swap / Continue is available and complete or abandon the trade as needed',
                ],
                category: TestCategory.Swap,
                priority: TestPriority.High,
                stream: TestStream.Trade,
            }),
        },
        async () => {},
    );

    test(
        'Tron cold address and fee messaging in Trade',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies Tron Sell/Swap fee compose and activation / bandwidth / energy messaging when trading TRX (cold-recipient fee path).',
                prerequisites: [
                    'Seeded Trezor device with Tron support (not T1B1)',
                    'Connected Trezor Suite with a funded TRX account',
                ],
                steps: [
                    'Open Trade → Sell or Swap with From / You sell set to Tron (TRX)',
                    'Fill a valid amount so quotes and Network fee / fee details load',
                    'Confirm fee estimation completes for the trade (Suite uses a derived unused cold recipient for compose where applicable)',
                    'If selling/sending toward a new or inactive Tron destination in related flows, confirm Activation fee messaging is communicated',
                    'Confirm bandwidth / energy vs burned TRX fee messaging when shown on review',
                    'Confirm no fee level can be selected on Tron; proceed to device confirm and verify the fee fields on the device match Suite',
                ],
                category: TestCategory.TradeTab,
                priority: TestPriority.High,
                stream: TestStream.Trade,
            }),
        },
        async () => {},
    );
});
