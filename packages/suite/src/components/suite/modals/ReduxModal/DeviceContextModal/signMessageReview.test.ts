import { getSignMessageReview } from './signMessageReview';

const typedData = JSON.stringify({
    types: { Mail: [{ name: 'contents', type: 'string' }] },
    primaryType: 'Mail',
    domain: { name: 'Ether Mail', chainId: 1 },
    message: { contents: 'Hello, {name}!' },
});

describe(getSignMessageReview.name, () => {
    it.each(['signMessage', 'ethereumSignMessage'])(
        'treats %s as a plain message even when its text is JSON-shaped',
        requestType => {
            const review = getSignMessageReview({ requestType, message: typedData });

            expect(review.isTypedData).toBe(false);
            expect(review.messageText).toBe(typedData);
            expect(review.domainText).toBeUndefined();
        },
    );

    it('shows typed data verbatim, punctuation included', () => {
        const review = getSignMessageReview({
            requestType: 'ethereumSignTypedData',
            message: typedData,
        });
        const { domain, message } = JSON.parse(typedData);

        expect(review.isTypedData).toBe(true);
        expect(review.domainText).toBe(JSON.stringify(domain, null, 2));
        expect(review.messageText).toBe(JSON.stringify(message, null, 2));
        expect(review.messageText).toContain('{name}');
    });

    it('falls back to the shape of the message for an older Connect build', () => {
        expect(getSignMessageReview({ message: typedData }).isTypedData).toBe(true);
        expect(getSignMessageReview({ message: 'hello' }).isTypedData).toBe(false);
    });

    it('keeps a message that only looks like typed data plain when Connect says it is plain', () => {
        const review = getSignMessageReview({
            requestType: 'ethereumSignMessage',
            message: '{"a":1}',
        });

        expect(review.isTypedData).toBe(false);
        expect(review.messageText).toBe('{"a":1}');
    });
});
