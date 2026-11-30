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
                    'Connected Trezor Suite with stakeable networks enabled (e.g. ETH, SOL, ADA, TRX)',
                ],
                steps: [
                    'Navigate to the "Earn" page',
                    'Confirm the staking table lists supported assets (ETH, SOL, ADA, TRX)',
                    'Confirm the yield table lists supported yield opportunities',
                    'Confirm balances of eligible accounts are reflected in the tables',
                    'Click a staking row and confirm the app navigates to the staking flow/account',
                    'Click a yield row and confirm the app navigates to the yield flow',
                    'Confirm every staking/yield row displays an APY value',
                    'Open the APY detail/breakdown (hover or click the APY value)',
                    'Confirm the breakdown explains how the APY is composed (rewards, fees)',
                    'Confirm APY values are plausible (non-zero, within expected range for each asset)',
                    'Confirm the terms APY, APR and Rates are used correctly',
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
                    'Confirm every staking position is listed with its product name, account, fiat and crypto amount and rate badge',
                    'Confirm every yield position is listed with its vault name, account, fiat and crypto amount and APY badge',
                    'Confirm a WETH vault position is shown with the ETH icon and symbol',
                    'Cross-check the amounts with the "Earn" page and the account "Staking" tabs',
                    'Click a staking position and confirm the app navigates to the "Staking" tab of its account',
                    'Go back, click a yield position and confirm the app navigates to its vault detail',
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
