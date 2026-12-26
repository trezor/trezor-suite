import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { SignMessageModal } from './SignMessageModal';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const typedData = {
    types: {
        EIP712Domain: [{ name: 'name', type: 'string' }],
        Item: [{ name: 'id', type: 'uint8' }],
        Order: [
            { name: 'note', type: 'string' },
            { name: 'items', type: 'Item[]' },
        ],
    },
    primaryType: 'Order',
    domain: { name: 'Shop' },
    message: { note: 'two words', items: [{ id: 1 }] },
};

const getLines = (testId: string) =>
    Array.from(screen.getByTestId(testId).children, ({ textContent }) => textContent);

describe('SignMessageModal', () => {
    it('shows every field of typed data as a line of its own', () => {
        const { services } = createTestCompositionRoot<void, MockSuiteState>({
            preloadedState: mockInitialAppState,
        });

        renderWithProviders(
            { ...services, networks: { networkIcon: mockNetworkIcon() } },
            <SignMessageModal
                device={mockSuiteDevice()}
                requestType="ethereumSignTypedData"
                message={JSON.stringify(typedData)}
            />,
        );

        expect(getLines('@sign-message-modal/domain')).toEqual(['name: Shop']);
        expect(getLines('@sign-message-modal/message')).toEqual([
            'note: two words',
            'items:',
            '  - id: 1',
        ]);
    });
});
