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
    'type' | 'feedbackFeature' | 'vaultId'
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

    it.each([
        { type: 'deposit', category: 'yield', vaultId: 'public-vault-id' },
        { type: 'withdraw', category: 'yield', vaultId: 'public-vault-id' },
        { type: 'redeem', category: 'yield', vaultId: 'public-vault-id' },
        { type: 'claim', category: 'yield', vaultId: undefined },
        { type: 'wrap', category: 'yield', vaultId: undefined },
        { type: 'unwrap', category: 'yield', vaultId: undefined },
        { type: 'stake', category: 'staking', vaultId: undefined },
        { type: 'unstake', category: 'staking', vaultId: undefined },
    ] as const)('reports an accepted $category $type', async ({ type, category, vaultId }) => {
        const hasYieldInteraction =
            category === 'yield' && ['deposit', 'withdraw', 'redeem', 'claim'].includes(type);

        const report = await submitFeedback({ type, feedbackFeature: category, vaultId });

        expect(sendFeedbackThunk).toHaveBeenCalledWith({
            type: 'SUGGESTION',
            payload: expect.objectContaining({
                feature: category,
                context: type,
                vaultId,
                description: 'Private feedback text',
            }),
        });
        expect(report).toHaveBeenCalledTimes(hasYieldInteraction ? 3 : 2);
        expect(report).toHaveBeenNthCalledWith(1, {
            type: 'feedback/rating-selected',
            payload: { rating: '4', category, context: type, provider: vaultId },
        });
        expect(report).toHaveBeenNthCalledWith(2, {
            type: 'feedback/sent',
            payload: { category, context: type, provider: vaultId },
        });
        if (hasYieldInteraction) {
            expect(report).toHaveBeenNthCalledWith(3, {
                type: 'yield/interaction',
                payload: { element: 'feedback-submit', value: '4', vaultId },
            });
        }
    });

    it('reports only the rating when the submission is rejected', async () => {
        mockUnwrap.mockRejectedValueOnce(new Error('Rejected'));

        const report = await submitFeedback({ type: 'deposit', vaultId: 'public-vault-id' });

        expect(report).toHaveBeenCalledTimes(1);
        expect(report).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'feedback/rating-selected' }),
        );
    });
});
