import { Text } from '@suite-native/atoms';
import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { ExchangeFlowApprovalStepLayout } from './ExchangeFlowApprovalStepLayout';

describe('ExchangeFlowApprovalStepLayout', () => {
    it.each([
        [false, true],
        [true, false],
    ])('renders the fee divider when isCompact is %s: %s', async (isCompact, isDividerVisible) => {
        await renderWithBasicProvider(
            <ExchangeFlowApprovalStepLayout
                title="Title"
                description="Description"
                isCompact={isCompact}
                limitContent={<Text>Limit row</Text>}
            >
                <Text>Fee row</Text>
            </ExchangeFlowApprovalStepLayout>,
        );

        expect(!!screen.queryByTestId('@exchange-flow/approval/fee-divider')).toBe(
            isDividerVisible,
        );
    });
});
