import { type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';

import { sendFeedbackThunk } from '@suite-common/feedback';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { fireEvent, renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { mock } from '@trezor/dependency-injection';

import { EarnCompleteScreenContent } from './EarnCompleteScreenContent';

type MockScreenProps = PropsWithChildren<{ footer: ReactNode }>;
type FeedbackProps = Pick<
    ComponentProps<typeof EarnCompleteScreenContent>,
    'type' | 'feedbackContext'
>;

const mockUnwrap = jest.fn();

jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    Screen: ({ children, footer }: MockScreenProps) => (
        <>
            {children}
            {footer}
        </>
    ),
}));

jest.mock('@suite-common/feedback', () => ({
    ...jest.requireActual('@suite-common/feedback'),
    sendFeedbackThunk: jest.fn(() => () => ({ unwrap: mockUnwrap })),
}));

const vault: FeedbackProps['feedbackContext'] = { feature: 'yield', vaultId: 'public-vault-id' };
const rewards: FeedbackProps['feedbackContext'] = {
    feature: 'yield',
    networkSymbol: 'base',
    tokenSymbols: ['MORPHO', 'USDC'],
};
const wrappedNative: FeedbackProps['feedbackContext'] = {
    feature: 'yield',
    networkSymbol: 'eth',
    tokenSymbols: ['WETH'],
};
const stakingProduct: FeedbackProps['feedbackContext'] = {
    feature: 'staking',
    productId: 'eth:eth:everstake:pooled',
};

const submitFeedback = async (props: FeedbackProps) => {
    const services: NativeAnalyticsDep = {
        analytics: mockNativeAnalytics(mock<NativeAnalyticsDep['analytics']['report']>()),
    };
    await renderWithStoreProvider(
        <EarnCompleteScreenContent
            buttonTranslationId="generic.buttons.close"
            onButtonPress={mock()}
            rows={[]}
            title="Complete"
            {...props}
        />,
        { services, preloadedState: { device: { selectedDevice: undefined } } },
    );

    await fireEvent.press(screen.getByTestId('@feedback-form/rating/4'));
    await fireEvent.changeText(
        screen.getByTestId('@feedback-form/description-input'),
        'Private feedback text',
    );
    await fireEvent.press(screen.getByTestId('@feedback-form/submit-button'));

    return services.analytics.report;
};

describe('Earn completion feedback', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockUnwrap.mockResolvedValue(undefined);
    });

    it.each<FeedbackProps & { hasYieldInteraction: boolean }>([
        { type: 'deposit', feedbackContext: vault, hasYieldInteraction: true },
        { type: 'withdraw', feedbackContext: vault, hasYieldInteraction: true },
        { type: 'redeem', feedbackContext: vault, hasYieldInteraction: true },
        { type: 'claim', feedbackContext: rewards, hasYieldInteraction: true },
        { type: 'wrap', feedbackContext: wrappedNative, hasYieldInteraction: false },
        { type: 'unwrap', feedbackContext: wrappedNative, hasYieldInteraction: false },
        { type: 'stake', feedbackContext: stakingProduct, hasYieldInteraction: false },
        { type: 'unstake', feedbackContext: stakingProduct, hasYieldInteraction: false },
        { type: 'claim', feedbackContext: stakingProduct, hasYieldInteraction: false },
    ])(
        'reports an accepted $feedbackContext.feature $type',
        async ({ type, feedbackContext, hasYieldInteraction }) => {
            const { feature, vaultId, productId, networkSymbol, tokenSymbols } = feedbackContext;
            const identifiers = { provider: vaultId, productId, networkSymbol, tokenSymbols };

            const report = await submitFeedback({ type, feedbackContext });

            expect(sendFeedbackThunk).toHaveBeenCalledWith({
                type: 'SUGGESTION',
                payload: expect.objectContaining({
                    category: 'feature',
                    feature,
                    context: type,
                    vaultId,
                    productId,
                    networkSymbol,
                    tokenSymbols,
                    rating: '4',
                    description: 'Private feedback text',
                }),
            });
            expect(report).toHaveBeenCalledTimes(hasYieldInteraction ? 3 : 2);
            expect(report).toHaveBeenNthCalledWith(1, {
                type: 'feedback/rating-selected',
                payload: { rating: '4', category: feature, context: type, ...identifiers },
            });
            expect(report).toHaveBeenNthCalledWith(2, {
                type: 'feedback/sent',
                payload: { category: feature, context: type, ...identifiers },
            });
            if (hasYieldInteraction) {
                expect(report).toHaveBeenNthCalledWith(3, {
                    type: 'yield/interaction',
                    payload: {
                        element: 'feedback-submit',
                        value: '4',
                        vaultId,
                        networkSymbol,
                        tokenSymbols,
                    },
                });
            }
        },
    );

    it('reports only the rating when the submission is rejected', async () => {
        mockUnwrap.mockRejectedValueOnce(new Error('Rejected'));

        const report = await submitFeedback({ type: 'deposit', feedbackContext: vault });

        expect(report).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'feedback/rating-selected' }),
        );
    });
});
