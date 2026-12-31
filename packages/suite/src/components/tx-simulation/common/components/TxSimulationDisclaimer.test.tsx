import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { messages } from '@suite/intl';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type NetworkTxSimulationResult } from '@suite-common/tx-simulation';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TxSimulationDisclaimer } from './TxSimulationDisclaimer';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const createFlaggedResults = (description: string) => {
    const validation = { status: 'Success', result_type: 'Malicious', description };

    return [
        { method: 'ethereumSignTransaction', payload: { validation } },
        { method: 'solanaSignTransaction', payload: { result: { validation } } },
        { method: 'stellarSignTransaction', payload: { validation } },
    ] as unknown as NetworkTxSimulationResult[];
};

const renderDisclaimer = (result: NetworkTxSimulationResult) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    renderWithProviders(services, <TxSimulationDisclaimer result={result} isAccepted={false} />);

    return screen.getByTestId('@tx-simulation-modal/error-banner');
};

const title = messages.TR_SIMULATION_MALICIOUS.defaultMessage;
const checkbox = messages.TR_SIMULATION_DISCLAIMER_OVERRIDE.defaultMessage;

describe('TxSimulationDisclaimer', () => {
    it.each(createFlaggedResults('Known <a href="https://example.com">drainer</a>'))(
        'shows the reason of the simulation as plain text for $method',
        result => {
            const banner = renderDisclaimer(result);

            expect(banner.textContent).toBe(
                `${title}Known <a href="https://example.com">drainer</a>${checkbox}`,
            );
        },
    );

    it.each(createFlaggedResults(''))(
        'shows only the title and the checkbox without a reason for $method',
        result => {
            expect(renderDisclaimer(result).textContent).toBe(`${title}${checkbox}`);
        },
    );
});
