import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { it } from '../../support/wrappedIt';

describe.skip('Manual', () => {
    it(
        'Home section',
        {
            testCase: 'Home section',
            prerequisites: [
                'Already on-boarded application',
                'Device with transaction history is connected and discovery is finished',
            ],
            steps: [
                'Verify device name is present',
                'Verify the total portfolio balance is displayed in the selected base currency',
                'Verify assets with a balance are listed with their network, crypto amount and fiat value',
                'Verify Home button in navigation is rendered as active',
            ],
            category: TestCategory.Dashboard,
            priority: TestPriority.Critical,
            stream: TestStream.Growth,
        },
        async () => {},
    );
});
