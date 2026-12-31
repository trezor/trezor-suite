import { logConnectPopupError } from './logConnectPopupError';

describe(logConnectPopupError.name, () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('logs a fallback for a numeric error code without interrupting the popup', () => {
        const log = jest.spyOn(console, 'error').mockImplementation(() => {});
        const error = Object.assign(new Error('private detail'), { code: 20 });

        logConnectPopupError('Popup failed', error);

        expect(log).toHaveBeenCalledWith(new Error('Popup failed: Failure_UnknownCode'));
    });
});
