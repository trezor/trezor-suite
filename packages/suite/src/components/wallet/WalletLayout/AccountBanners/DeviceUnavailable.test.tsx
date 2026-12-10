import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { DeviceUnavailable } from './DeviceUnavailable';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const intl = createIntl({ locale: 'en' });
const passphraseDisabledMessage: MessageDescriptor = messages.TR_ACCOUNT_PASSPHRASE_DISABLED;

describe('DeviceUnavailable', () => {
    // A connected device is unavailable for a wallet it cannot unlock, such as a passphrase wallet
    // once passphrase is switched off on the device.
    it.each([
        { hasPassphraseProtection: false, isShown: true },
        { hasPassphraseProtection: true, isShown: false },
    ])(
        'offers to enable passphrase on an unavailable device with passphrase $hasPassphraseProtection: $isShown',
        ({ hasPassphraseProtection, isShown }) => {
            const { services } = createTestCompositionRoot<void, MockSuiteState>({
                preloadedState: {
                    ...mockInitialAppState,
                    device: {
                        ...mockInitialAppState.device,
                        selectedDevice: mockSuiteDevice(
                            { connected: true, available: false },
                            { passphrase_protection: hasPassphraseProtection },
                        ),
                    },
                },
            });

            renderWithProviders(services, <DeviceUnavailable />);

            expect(
                screen.queryAllByText(intl.formatMessage(passphraseDisabledMessage)),
            ).toHaveLength(isShown ? 1 : 0);
        },
    );
});
