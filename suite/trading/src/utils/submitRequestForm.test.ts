import { type DesktopApiDep } from '@suite/desktop-app-api';
import { isDesktop } from '@trezor/env-utils';

import { submitRequestForm } from './submitRequestForm';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isDesktop: jest.fn(),
}));

const RECEIVER_ADDRESS = { url: 'http://127.0.0.1:21335/buy-post', token: 'tk-1' };
const FORM_ACTION = 'https://provider.example/buy';
const FIELDS = { amount: '100', note: 'a&b' };

const getHttpReceiverAddress = jest.fn().mockResolvedValue(RECEIVER_ADDRESS);
const deps: DesktopApiDep<'getHttpReceiverAddress'> = { desktopApi: { getHttpReceiverAddress } };

describe('submitRequestForm', () => {
    const windowOpen = jest.spyOn(window, 'open').mockImplementation(() => null);
    const formSubmit = jest.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation();

    beforeEach(() => {
        jest.useFakeTimers();
        jest.clearAllMocks();
        jest.mocked(isDesktop).mockReturnValue(false);
        document.body.innerHTML = '';
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    afterAll(() => {
        jest.restoreAllMocks();
    });

    it('does nothing for an IFRAME form', async () => {
        await submitRequestForm(deps, 'IFRAME', FORM_ACTION, '_self', FIELDS);

        expect(windowOpen).not.toHaveBeenCalled();
        expect(formSubmit).not.toHaveBeenCalled();
    });

    it('opens a GET form action in the requested target after a delay', async () => {
        await submitRequestForm(deps, 'GET', FORM_ACTION, '_self', FIELDS);
        expect(windowOpen).not.toHaveBeenCalled();

        jest.advanceTimersByTime(100);
        expect(windowOpen).toHaveBeenCalledWith(FORM_ACTION, '_self');
    });

    it('opens a GET form action in a new window on desktop', async () => {
        jest.mocked(isDesktop).mockReturnValue(true);

        await submitRequestForm(deps, 'GET', FORM_ACTION, '_self', FIELDS);
        jest.advanceTimersByTime(100);

        expect(windowOpen).toHaveBeenCalledWith(FORM_ACTION, '_blank');
    });

    it('opens a POST form through the desktop HTTP receiver', async () => {
        jest.mocked(isDesktop).mockReturnValue(true);

        await submitRequestForm(deps, 'POST', FORM_ACTION, '_self', FIELDS);

        expect(getHttpReceiverAddress).toHaveBeenCalledWith('/buy-post');
        expect(windowOpen).toHaveBeenCalledWith(
            `${RECEIVER_ADDRESS.url}?token=tk-1&a=${encodeURIComponent(FORM_ACTION)}&amount=100&note=a%26b`,
            '_blank',
        );
        expect(formSubmit).not.toHaveBeenCalled();
    });

    it('submits a POST form with hidden fields on web', async () => {
        await submitRequestForm(deps, 'POST', FORM_ACTION, '_self', FIELDS);

        const form = document.body.querySelector('form');
        const inputs = Array.from(form?.querySelectorAll('input') ?? []).map(
            ({ type, name, value }) => ({ type, name, value }),
        );

        expect(form?.method).toBe('post');
        expect(form?.action).toBe(FORM_ACTION);
        expect(inputs).toEqual([
            { type: 'hidden', name: 'amount', value: '100' },
            { type: 'hidden', name: 'note', value: 'a&b' },
        ]);
        expect(formSubmit).toHaveBeenCalledTimes(1);
        expect(windowOpen).not.toHaveBeenCalled();
    });
});
