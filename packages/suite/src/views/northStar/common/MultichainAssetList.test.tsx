import '@suite-common/test-utils/globalOverrides';

import { createTestCompositionRoot, fireEvent, screen } from '@suite-common/test-utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { ASSET_LIST_PART_SIZE, MultichainAssetList } from './MultichainAssetList';
import { type MockSuiteState, mockInitialAppState } from '../../../../mocks/mockInitialAppState';
import { type MultichainAssetKey } from '../multichainAccounts/multichainAccountTypes';

// A row reads the store for its asset; the list only decides which rows there are.
jest.mock('./MultichainAssetRow', () => ({
    MultichainAssetRow: ({ assetKey }: { assetKey: string }) => (
        <button type="button">{assetKey}</button>
    ),
}));

const getKeys = (count: number) =>
    Array.from({ length: count }, (_, order) => `asset-${order}` as MultichainAssetKey);

const renderList = (count: number) => {
    const { services } = createTestCompositionRoot<object, MockSuiteState>({
        preloadedState: mockInitialAppState,
        services: () => ({}),
    });

    return renderWithProviders(services, <MultichainAssetList assetKeys={getKeys(count)} />);
};

const getRowCount = () => screen.getAllByRole('button', { name: /^asset-/ }).length;

// jsdom has no IntersectionObserver, so the parts that scrolling brings in stay out: what is left
// is the button, which is what a browser without the observer shows too.
describe('MultichainAssetList', () => {
    it('renders a short list whole, with nothing to show more of', () => {
        renderList(ASSET_LIST_PART_SIZE);

        expect(getRowCount()).toBe(ASSET_LIST_PART_SIZE);
        expect(screen.queryByTestId('@north-star/asset-list/show-all')).not.toBeInTheDocument();
    });

    it('renders the first part of a long list and says how many there are', () => {
        renderList(115);

        expect(getRowCount()).toBe(ASSET_LIST_PART_SIZE);
        expect(screen.getByTestId('@north-star/asset-list/show-all')).toHaveTextContent(
            'Show all 115 assets',
        );
    });

    it('shows every row once asked to, and drops the button', () => {
        renderList(115);

        fireEvent.click(screen.getByTestId('@north-star/asset-list/show-all'));

        expect(getRowCount()).toBe(115);
        expect(screen.queryByTestId('@north-star/asset-list/show-all')).not.toBeInTheDocument();
    });
});
