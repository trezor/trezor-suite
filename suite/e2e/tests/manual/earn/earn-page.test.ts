import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

test.describe.skip('Earn page', { tag: ['@group=manual'] }, () => {
    test(
        'Staking and yield tables',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the Earn page lists available staking and yield opportunities.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Suite with ETH, SOL, ADA and TRX enabled and a funded account eligible for a vault',
                ],
                steps: [
                    'Navigate to the "Earn" page',
                    'Confirm the staking table lists supported assets (ETH, SOL, ADA, TRX)',
                    'Confirm the yield table lists supported yield opportunities',
                    'Confirm balances of eligible accounts are reflected in the tables',
                    'Compare the rates with their source values and units. Check TRX uses APR and the yield vault uses its APY',
                    'Where a breakdown is available, check that the displayed rate agrees with the listed components',
                    'For an unavailable rate, verify the row does not advertise an estimated return of zero',
                    'Open a staking row and verify the network and account on the position detail',
                    'Return to Earn, open the funded yield row and verify the vault, network and account before depositing',
                    'Open the funded account and click the yield badge on its eligible token. Verify Earn highlights the row for that account and vault',
                    'On a staking-only account with a rate, check that activating the Earn shortcut reaches the corresponding staking opportunity',
                    'If a bonus rewards promo is available, click "Claim bonus rewards" and check the list of rewards',
                ],
                category: TestCategory.Staking,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );

    test(
        'Earn positions screen',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the "My positions" screen lists the staking and yield positions of the wallet.',
                prerequisites: [
                    'Seeded Trezor device',
                    'Connected Trezor Suite',
                    'Wallet with at least one staking position and one yield position',
                    'Second wallet without any staking or yield position',
                ],
                steps: [
                    'Navigate to the "Earn" page and open "My positions" from the balance card',
                    'Confirm the page header says "My positions" and the "Earn" item stays highlighted in the sidebar',
                    'Match each position to its account, network and staked asset or vault. Compare its crypto amount and rate with the corresponding Earn row',
                    'Check the fiat amount where a price is available. If a price is missing, verify the funded position remains listed',
                    'For a WETH vault, check the ETH icon and symbol',
                    'Open a staking position and check the account and staked amount on the position detail',
                    'Go back, open a yield position and verify the vault, network and account on its detail',
                    'Enable discreet mode and confirm the position amounts are hidden',
                    'Switch to the wallet without positions and confirm the empty state with the "Go to Earn" button is shown',
                    'Click "Go to Earn" and confirm the app navigates to the "Earn" page',
                ],
                category: TestCategory.Staking,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async () => {},
    );
});
