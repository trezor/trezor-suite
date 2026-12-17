import { renderWithBasicProvider } from '@suite-native/test-utils';

import { CoinControlPickerHeader } from './CoinControlPickerHeader';

describe('CoinControlPickerHeader', () => {
    it('should render delete button when there are selected utxos', async () => {
        const { getByTestId } = await renderWithBasicProvider(
            <CoinControlPickerHeader hasSelection onClear={jest.fn()} />,
        );

        expect(getByTestId('coin-control-delete-button')).toBeTruthy();
    });

    it('should not render delete button when there are no selected utxos', async () => {
        const { queryByTestId } = await renderWithBasicProvider(
            <CoinControlPickerHeader hasSelection={false} onClear={jest.fn()} />,
        );

        expect(queryByTestId('coin-control-delete-button')).toBeNull();
    });
});
