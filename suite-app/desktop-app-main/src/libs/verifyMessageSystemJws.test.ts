import { verifyMessageSystemJws } from './verifyMessageSystemJws';

// An empty config signed with the development key. Its signature has a high `s`.
const header = 'eyJhbGciOiJFUzI1NiJ9';
const payload =
    'ewogICAgInZlcnNpb24iOiAxLAogICAgInRpbWVzdGFtcCI6ICIyMDIxLTAzLTAzVDAzOjQ4OjE2KzAwOjAwIiwKICAgICJzZXF1ZW5jZSI6IDEsCiAgICAiYWN0aW9ucyI6IFtdCn0K';
const signature =
    'Qtemcj062ih5j2F7SaMw1Sgms8jhuo-312f9_2unPzLWKrewQNwaHxyZsZCk3M_6r4CKRcHsSzRTYNOF8k2W9A';

describe('verifyMessageSystemJws', () => {
    it('accepts a config signed with the message system key', () => {
        expect(verifyMessageSystemJws(`${header}.${payload}.${signature}`)).toBe(true);
    });

    it('rejects a config changed after it was signed', () => {
        const changedPayload = Buffer.from('{"version":1,"sequence":2,"actions":[]}').toString(
            'base64url',
        );

        expect(verifyMessageSystemJws(`${header}.${changedPayload}.${signature}`)).toBe(false);
    });
});

it('rejects development signatures in a codesign build', () => {
    jest.replaceProperty(process, 'env', { ...process.env, IS_CODESIGN_BUILD: 'true' });
    try {
        expect(verifyMessageSystemJws(`${header}.${payload}.${signature}`)).toBe(false);
    } finally {
        jest.restoreAllMocks();
    }
});
