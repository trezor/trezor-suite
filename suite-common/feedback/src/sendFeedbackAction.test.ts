import { notificationsActions } from '@suite-common/toast-notifications';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { type Feedback } from './feedback';
import { sendFeedbackThunk } from './sendFeedbackAction';

const feedback: Feedback = {
    type: 'SUGGESTION',
    payload: {
        category: 'feature',
        feature: 'staking',
        description: 'Feedback',
        rating: '4',
        platform: 'desktop',
        os: 'macos',
        user_agent: '',
        suite_version: '26.12.0',
        suite_revision: '',
        window_dimensions: '1280x800',
        firmware_version: '',
        firmware_revision: '',
        firmware_type: '',
    },
};

describe(sendFeedbackThunk.typePrefix, () => {
    afterEach(() => jest.restoreAllMocks());

    it('confirms an accepted submission', async () => {
        jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));
        const { actions, dispatch } = createMockDispatch({ getState: () => ({}), extra: {} });

        const result = await dispatch(sendFeedbackThunk(feedback));

        expect(sendFeedbackThunk.fulfilled.match(result)).toBe(true);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({ type: 'user-feedback-send-success' }),
            }),
        );
    });

    it.each(['server', 'network'] as const)('rejects a %s error', async failure => {
        const fetch = jest.spyOn(globalThis, 'fetch');
        const consoleError = jest.spyOn(console, 'error').mockImplementation();
        const networkError = new TypeError('Network error');
        if (failure === 'server') {
            fetch.mockResolvedValue(new Response(null, { status: 503 }));
        } else {
            fetch.mockRejectedValue(networkError);
        }
        const { actions, dispatch } = createMockDispatch({ getState: () => ({}), extra: {} });

        const result = await dispatch(sendFeedbackThunk(feedback));

        expect(sendFeedbackThunk.rejected.match(result)).toBe(true);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: notificationsActions.addToast.type,
                payload: expect.objectContaining({ type: 'user-feedback-send-error' }),
            }),
        );
        expect(consoleError.mock.calls).toEqual(
            failure === 'network' ? [['failed to send user feedback', networkError]] : [],
        );
    });
});
