import {
    DISCREET_PLACEHOLDER,
    discreetModeActions,
    discreetModeReducer,
} from '@suite-common/discreet-mode';
import { useFormatters } from '@suite-common/formatters';
import { Discreet, Text } from '@suite-native/atoms';
import { getTranslation } from '@suite-native/intl';
import {
    act,
    createLightStore,
    createStaticReducer,
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { DiscreetAmountText } from './DiscreetAmountText';
import { DiscreetTranslation } from './DiscreetTranslation';

const ethSymbol = asNetworkSymbol('eth');

describe('Discreet mode formatters', () => {
    it('updates amounts and translated vote counts when discreet mode changes', async () => {
        const voteLabelId = 'earn.tron.votesLeftBadge';
        const count = '2';
        const voteLabel = getTranslation(voteLabelId, { count });
        const maskedVoteLabel = voteLabel.replace(count, DISCREET_PLACEHOLDER);
        // Inline native text can contain a zero-width space for line height.
        const normalizer = (text: string) => text.replaceAll('\u200b', '');
        const { result } = await renderHookWithStoreProvider(useFormatters);
        const { CryptoAmountFormatter } = result.current;
        const defaultState = createStoreFromPreloadedState().getState();
        const store = createLightStore({
            reducer: {
                discreetMode: discreetModeReducer,
                wallet: createStaticReducer(defaultState.wallet),
                locale: createStaticReducer(defaultState.locale),
            },
        });
        const { getByText, queryByText } = await renderWithStoreProvider(
            <>
                <DiscreetAmountText
                    value={
                        <CryptoAmountFormatter value="1234567.89" symbol={ethSymbol} isBalance />
                    }
                />
                <Text>
                    <DiscreetTranslation id={voteLabelId} values={{ count }} />
                </Text>
            </>,
            { services: { store } },
        );

        expect(getByText('1,234,567.89 ETH')).toBeVisible();
        expect(getByText(voteLabel)).toBeVisible();

        await act(() => {
            store.dispatch(discreetModeActions.setDiscreetMode(true));
        });

        expect(getByText(maskedVoteLabel, { normalizer })).toBeVisible();
        expect(getByText(DISCREET_PLACEHOLDER, { includeHiddenElements: true })).not.toBeVisible();
        expect(queryByText(voteLabel, { includeHiddenElements: true, normalizer })).toBeNull();
        expect(queryByText('1,234,567.89 ETH', { includeHiddenElements: true })).toBeNull();
        expect(
            getByText(`${DISCREET_PLACEHOLDER} ETH`, { includeHiddenElements: true }),
        ).not.toBeVisible();

        await act(() => {
            store.dispatch(discreetModeActions.setDiscreetMode(false));
        });

        expect(getByText('1,234,567.89 ETH')).toBeVisible();
        expect(getByText(voteLabel)).toBeVisible();
    });

    it.each([
        { discreetMode: 'disabled', isActive: true, isParentForced: false, isConcealed: false },
        { discreetMode: 'disabled', isActive: false, isParentForced: true, isConcealed: true },
    ] as const)(
        'applies the amount privacy override (%j)',
        async ({ discreetMode, isActive, isParentForced, isConcealed }) => {
            const { result } = await renderHookWithStoreProvider(useFormatters);
            const { CryptoAmountFormatter } = result.current;
            const content = (
                <DiscreetAmountText
                    discreetMode={discreetMode}
                    value={
                        <CryptoAmountFormatter
                            value="1234567.89"
                            symbol={ethSymbol}
                            isBalance
                            formatStyle="compact-balance"
                        />
                    }
                />
            );
            const { getByText, queryByText } = await renderWithStoreProvider(
                isParentForced ? <Discreet isForcedDiscreetMode>{content}</Discreet> : content,
                { preloadedState: { discreetMode: { isActive } } },
            );

            if (isConcealed) {
                const amount = getByText(`${DISCREET_PLACEHOLDER} ETH`, {
                    includeHiddenElements: true,
                });
                expect(amount).toBeOnTheScreen();
                expect(amount).not.toBeVisible();
                expect(queryByText('1.23M ETH', { includeHiddenElements: true })).toBeNull();
            } else {
                expect(getByText('1.23M ETH')).toBeVisible();
            }
        },
    );
});
