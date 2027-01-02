import { getLoggableError } from './getLoggableError';

describe(getLoggableError.name, () => {
    it.each([new TypeError('private detail'), new ReferenceError('private detail')])(
        'keeps the name of %p without its message',
        error => {
            const logged = getLoggableError('Failed', error);

            expect(logged).toEqual(new Error(`Failed: ${error.name}`));
            expect(logged).toHaveProperty('stack', expect.not.stringContaining('private detail'));
        },
    );

    it('keeps the code and frames without copying a multiline message or custom name', () => {
        const error = new Error('private detail\n    at private detail:1:2');
        error.name = 'private name';
        error.stack = `${error.name}: ${error.message}\n    at submit (app.js:3:4)`;

        expect(getLoggableError('Failed', error, 'Cancelled')).toMatchObject({
            name: 'Error',
            message: 'Failed: Cancelled',
            stack: 'Error: Failed: Cancelled\n    at submit (app.js:3:4)',
        });
    });

    it('ignores arbitrary fields on a thrown object', () => {
        expect(getLoggableError('Failed', { name: 'private name' })).toBe('Failed: unknown error');
    });
});
