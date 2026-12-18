import { redactUserPathFromString } from './redactUserPath';

describe('redactUserPathFromString', () => {
    it('redacts username from unix path', () => {
        expect(redactUserPathFromString('/Users/satoshi/Library/file.txt')).toBe(
            '/Users/[*]/Library/file.txt',
        );
    });

    it('redacts username from windows path', () => {
        expect(redactUserPathFromString('C:\\Users\\satoshi\\AppData\\file.txt')).toBe(
            'C:\\Users\\[*]\\AppData\\file.txt',
        );
    });

    it('redacts username from windows path with escaped backslashes', () => {
        expect(redactUserPathFromString('C:\\\\Users\\\\satoshi\\\\AppData')).toBe(
            'C:\\\\Users\\\\[*]\\\\AppData',
        );
    });

    it('redacts username from lowercase users directory', () => {
        expect(redactUserPathFromString('/users/satoshi/file.txt')).toBe('/users/[*]/file.txt');
    });

    it('redacts username containing a space', () => {
        expect(redactUserPathFromString('/Users/Satoshi Nakamoto/file.txt')).toBe(
            '/Users/[*]/file.txt',
        );
    });

    it('stops redacting at quotes and brackets', () => {
        expect(redactUserPathFromString('{"path":"/Users/satoshi","other":"value"}')).toBe(
            '{"path":"/Users/[*]","other":"value"}',
        );
        expect(redactUserPathFromString("['/Users/satoshi']")).toBe("['/Users/[*]']");
    });

    it('redacts all occurrences', () => {
        expect(redactUserPathFromString('/Users/alice/a and /Users/bob/b')).toBe(
            '/Users/[*]/a and /Users/[*]/b',
        );
    });

    it('leaves an already redacted path unchanged', () => {
        const paths = ['/Users/[*]/file.txt', 'C:\\Users\\[*]\\file.txt', '/home/[*]/file.txt'];

        paths.forEach(path => expect(redactUserPathFromString(path)).toBe(path));
    });

    it('redacts username from windows path in a file URL', () => {
        expect(
            redactUserPathFromString('file:///C:/Users/satoshi/AppData/Local/Programs/index.html'),
        ).toBe('file:///C:/Users/[*]/AppData/Local/Programs/index.html');
        expect(redactUserPathFromString('/C:/Users/satoshi/AppData/Local/index.html')).toBe(
            '/C:/Users/[*]/AppData/Local/index.html',
        );
    });

    it('redacts username from linux home path', () => {
        expect(redactUserPathFromString('/home/satoshi/.config/@trezor/suite-desktop')).toBe(
            '/home/[*]/.config/@trezor/suite-desktop',
        );
        expect(redactUserPathFromString('file:///home/satoshi/Downloads/index.html')).toBe(
            'file:///home/[*]/Downloads/index.html',
        );
    });

    it('redacts URL-encoded username', () => {
        expect(redactUserPathFromString('/C:/Users/Satoshi%20Nakamoto/AppData/index.html')).toBe(
            '/C:/Users/[*]/AppData/index.html',
        );
        expect(redactUserPathFromString('/home/Satoshi%20Nakamoto/index.html')).toBe(
            '/home/[*]/index.html',
        );
        expect(redactUserPathFromString('/Users/sato%C5%A1i/Library/index.html')).toBe(
            '/Users/[*]/Library/index.html',
        );
    });

    it('redacts username from path with URL-encoded separators', () => {
        expect(redactUserPathFromString('?path=%2FUsers%2Fsatoshi%2FLibrary%2Ffile.txt')).toBe(
            '?path=%2FUsers%2F[*]%2FLibrary%2Ffile.txt',
        );
        expect(redactUserPathFromString('?path=C%3A%5CUsers%5Csatoshi%5Cfile.txt')).toBe(
            '?path=C%3A%5CUsers%5C[*]%5Cfile.txt',
        );
        expect(redactUserPathFromString('?path=%2fhome%2fsatoshi%2ffile.txt')).toBe(
            '?path=%2fhome%2f[*]%2ffile.txt',
        );
    });

    it('leaves text without user path unchanged', () => {
        expect(redactUserPathFromString('/opt/Trezor Suite/resources/app.asar')).toBe(
            '/opt/Trezor Suite/resources/app.asar',
        );
        expect(redactUserPathFromString('app:///index.html#/accounts')).toBe(
            'app:///index.html#/accounts',
        );
        expect(redactUserPathFromString('/homepage/satoshi')).toBe('/homepage/satoshi');
        expect(redactUserPathFromString('no path here')).toBe('no path here');
    });
});
