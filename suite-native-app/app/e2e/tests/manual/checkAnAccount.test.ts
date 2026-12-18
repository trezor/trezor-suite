import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { it } from '../../support/wrappedIt';

describe.skip('Manual', () => {
    it(
        'Check an account',
        {
            testCase: 'Check an account',
            prerequisites: ['an app with an account BTC already imported'],
            steps: [
                'Navigate to Accounts and select a Bitcoin account to open its account overview',
                'Verify the account label, balance and settings action are displayed',
                'Select the Bitcoin row to open the asset detail and verify the transaction history is displayed',
                'Click on any transaction to open tx detail page',
                'Verify tx detail info is displayed and check buttons: Parameters, Compare values, Inputs & Outputs',
            ],
            category: TestCategory.Accounts,
            priority: TestPriority.High,
            stream: TestStream.Growth,
        },
        async () => {},
    );
});
