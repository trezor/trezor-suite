import {
    type RawNotation,
    createMessage,
    generateKey,
    readPrivateKey,
    readSignature,
    sign,
} from 'openpgp';

import { SIGNED_VERSION_NOTATION, verifySignature, verifySignedVersion } from './update-checker';

const downloadedFile = '/path/to/Trezor-Suite.AppImage';
const fileContent = new TextEncoder().encode('mock update file content');

const generateArmoredKeys = () =>
    generateKey({
        type: 'ecc',
        curve: 'curve25519Legacy',
        userIDs: [{ name: 'Test Signer', email: 'test@example.com' }],
        format: 'armored',
    });

const signContent = async (
    content: Uint8Array,
    armoredPrivateKey: string,
    signatureNotations: RawNotation[] = [],
) =>
    sign({
        message: await createMessage({ binary: content }),
        signingKeys: await readPrivateKey({ armoredKey: armoredPrivateKey }),
        detached: true,
        format: 'armored',
        signatureNotations,
    });

const createNotation = (value: string, overrides: Partial<RawNotation> = {}): RawNotation => ({
    name: SIGNED_VERSION_NOTATION,
    value: new TextEncoder().encode(value),
    humanReadable: true,
    critical: false,
    ...overrides,
});

// Notation Data subpacket body (RFC 4880, 5.2.3.16): flags, name length, value length, name, value.
// openpgp lib does not provide a way to write notation into unhashed area, so it's implemented here to test against it (see case below).
const encodeNotationSubpacketBody = (name: string, value: string) => {
    const nameBytes = new TextEncoder().encode(name);
    const valueBytes = new TextEncoder().encode(value);

    return new Uint8Array([
        0x80,
        0,
        0,
        0,
        0,
        nameBytes.length,
        0,
        valueBytes.length,
        ...nameBytes,
        ...valueBytes,
    ]);
};

const mockReadFile = (content: Uint8Array) => jest.fn((_path: string) => Promise.resolve(content));

describe(verifySignature.name, () => {
    let signingKeys: Awaited<ReturnType<typeof generateArmoredKeys>>;
    let otherKeys: Awaited<ReturnType<typeof generateArmoredKeys>>;

    beforeAll(async () => {
        [signingKeys, otherKeys] = await Promise.all([
            generateArmoredKeys(),
            generateArmoredKeys(),
        ]);
    });

    it('resolves when the file is signed by the signing key', async () => {
        const readFile = mockReadFile(fileContent);
        const signatureFile = await signContent(fileContent, signingKeys.privateKey);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile,
            }),
        ).resolves.toEqual({ signedVersion: undefined });
        expect(readFile).toHaveBeenCalledWith(downloadedFile);
    });

    it('rejects when the file content does not match the signature', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(new TextEncoder().encode('tampered update file content')),
            }),
        ).rejects.toThrow('Signed digest did not match');
    });

    it('rejects when the file is signed by a different key', async () => {
        const signatureFile = await signContent(fileContent, otherKeys.privateKey);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).rejects.toThrow('Could not find signing key with key ID');
    });

    it('rejects when the signature file is not a valid armored signature', async () => {
        await expect(
            verifySignature({
                downloadedFile,
                signatureFile: 'not a signature',
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).rejects.toThrow('Misformed armored text');
    });

    it('rejects when the signing key is not a valid armored key', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: 'not a key',
                readFile: mockReadFile(fileContent),
            }),
        ).rejects.toThrow('Misformed armored text');
    });

    it('rejects when the file cannot be read', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: () => Promise.reject(new Error('ENOENT')),
            }),
        ).rejects.toThrow('ENOENT');
    });

    it('returns the signed version notation', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey, [
            createNotation('27.1.1'),
            createNotation('unrelated', { name: 'other@trezor.io' }),
        ]);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).resolves.toEqual({ signedVersion: '27.1.1' });
    });

    it('ignores a version notation added to the unhashed area of a genuine signature', async () => {
        const signature = await readSignature({
            armoredSignature: await signContent(fileContent, signingKeys.privateKey),
        });
        signature.packets[0]?.unhashedSubpackets.push({
            type: 20, // Notation Data
            critical: false,
            body: encodeNotationSubpacketBody(SIGNED_VERSION_NOTATION, '99.0.0'),
        });
        const signatureFile = signature.armor();
        const tamperedSignature = await readSignature({ armoredSignature: signatureFile });
        expect(
            tamperedSignature.packets[0]?.unhashedSubpackets.map(subpacket => subpacket.type),
        ).toContain(20);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).resolves.toEqual({ signedVersion: undefined });
    });

    it('rejects when the signature carries more than one version notation', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey, [
            createNotation('27.1.1'),
            createNotation('99.0.0'),
        ]);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).rejects.toThrow('more than one');
    });

    // Not a guard of our own: it's openpgp.js responsibility to reject a valid signature carrying a critical notation it does not know.
    // The test case is here mainly to illustrate why release signing (gnupg-sign.sh) must keep the notation non-critical.
    it('rejects a critical version notation, as Suite versions without the version check do', async () => {
        const signatureFile = await signContent(fileContent, signingKeys.privateKey, [
            createNotation('27.1.1', { critical: true }),
        ]);

        await expect(
            verifySignature({
                downloadedFile,
                signatureFile,
                signingKey: signingKeys.publicKey,
                readFile: mockReadFile(fileContent),
            }),
        ).rejects.toThrow(`Unknown critical notation: ${SIGNED_VERSION_NOTATION}`);
    });
});

describe(verifySignedVersion.name, () => {
    const currentVersion = '27.1.0';

    it('passes when the signed version is the update version and newer than the current one', () => {
        expect(() =>
            verifySignedVersion({
                signedVersion: '27.2.1',
                updateVersion: '27.2.1',
                currentVersion,
            }),
        ).not.toThrow();
    });

    it.each([
        {
            title: 'the signature carries no version',
            signedVersion: undefined,
            updateVersion: '27.2.1',
            error: 'carries no',
        },
        {
            title: 'the signed version is malformed',
            signedVersion: '27.2.1-beta',
            updateVersion: '27.2.1-beta',
            error: 'is malformed',
        },
        {
            title: 'the update version is unknown',
            signedVersion: '27.2.1',
            updateVersion: undefined,
            error: 'does not match',
        },
        {
            title: 'the update version differs from the signed one',
            signedVersion: '27.1.5',
            updateVersion: '27.2.1',
            error: 'does not match',
        },
        {
            title: 'the signed version equals the current one',
            signedVersion: currentVersion,
            updateVersion: currentVersion,
            error: 'is not newer',
        },
        {
            title: 'the signed version is older than the current one',
            signedVersion: '26.12.3',
            updateVersion: '26.12.3',
            error: 'is not newer',
        },
    ])('throws when $title', ({ signedVersion, updateVersion, error }) => {
        expect(() => verifySignedVersion({ signedVersion, updateVersion, currentVersion })).toThrow(
            error,
        );
    });
});
