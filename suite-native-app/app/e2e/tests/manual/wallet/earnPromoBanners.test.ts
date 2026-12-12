import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { it } from '../../../support/wrappedIt';

describe.skip('Manual', () => {
    it(
        'Earn shortcuts on Home and the Solana account overview',
        {
            testCase: 'Home and account promotions open Earn and can be dismissed independently',
            prerequisites: [
                'Connected multi-coin device with a funded Solana account eligible for staking',
                'ETH vault and DeFi yield campaigns enabled and no Earn banners dismissed',
            ],
            steps: [
                'On Home, find the ETH vault banner in the carousel. Tap its action and verify the Earn screen opens',
                'Return Home and repeat with the DeFi yield banner',
                'Dismiss the DeFi yield banner and restart the app. Check the ETH vault banner remains and the dismissed banner stays hidden',
                'Compare the staking rate on the eligible SOL asset with the Solana offer on Earn',
                'Open the Solana account overview and tap Explore on its staking banner. Verify the Earn screen opens',
                'Return to the Solana account, dismiss its banner and reopen the same account. Verify the banner stays hidden',
            ],
            category: TestCategory.Earn,
            priority: TestPriority.Medium,
            stream: TestStream.Earn,
        },
        async () => {},
    );
});
