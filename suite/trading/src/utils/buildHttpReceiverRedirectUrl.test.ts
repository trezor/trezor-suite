import { buildHttpReceiverRedirectUrl } from './buildHttpReceiverRedirectUrl';

describe('buildHttpReceiverRedirectUrl', () => {
    it('appends token query for HTTP receiver address', () => {
        expect(
            buildHttpReceiverRedirectUrl(
                { url: 'http://127.0.0.1:21335/buy-redirect', token: 'tk-1' },
                '/coinmarket-redirect/foo',
            ),
        ).toBe('http://127.0.0.1:21335/buy-redirect?p=%2Fcoinmarket-redirect%2Ffoo&token=tk-1');
    });

    it('omits token query for deeplink (empty token)', () => {
        expect(
            buildHttpReceiverRedirectUrl(
                { url: 'trezorsuite://buy-redirect', token: '' },
                '/coinmarket-redirect/foo',
            ),
        ).toBe('trezorsuite://buy-redirect?p=%2Fcoinmarket-redirect%2Ffoo');
    });
});
