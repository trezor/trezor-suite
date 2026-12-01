import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { it } from '../../support/wrappedIt';

describe.skip('Manual', () => {
    it(
        'Basic dashboard check',
        {
            testCase: 'Basic dashboard check',
            prerequisites: ['an app with a funded account already imported'],
            steps: [
                'Verify the total balance and asset list are displayed on Home',
                'Verify imported assets with a balance are displayed in the list',
            ],
            category: TestCategory.Dashboard,
            priority: TestPriority.High,
            stream: TestStream.Growth,
        },
        async () => {},
    );
});
