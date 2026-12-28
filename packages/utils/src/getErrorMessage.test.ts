import { getErrorMessage } from './getErrorMessage';

describe(getErrorMessage.name, () => {
    it.each([
        ['an Error', new Error('failed'), 'failed'],
        ['a subclass of Error', new TypeError('failed'), 'failed'],
        ['an Error with an empty message', new Error(), ''],
        ['a plain object with a message', { code: -32602, message: 'failed' }, 'failed'],
        ['an object with a message that is not a text', { message: 1 }, '[object Object]'],
        ['an object without a message', { code: 'ECONNRESET' }, '[object Object]'],
        ['a string', 'failed', 'failed'],
        ['a number', 404, '404'],
        ['undefined', undefined, 'undefined'],
        ['null', null, 'null'],
    ])('returns the text of %s', (_, error, expected) => {
        expect(getErrorMessage(error)).toBe(expected);
    });
});
