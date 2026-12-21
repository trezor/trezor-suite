import type { VerifyUpdateFile } from 'electron-updater';
import fs from 'fs';
import { createMessage, readKey, readSignature, verify } from 'openpgp';

import { removeTrailingSlashes, serializeError, versionUtils } from '@trezor/utils';

/**
 * OpenPGP notation that release signing (scripts/gnupg-sign.sh) puts into the signature of every update file,
 * carrying the Suite version of that file. It must stay non-critical: Suite versions without this check and
 * `gpg --verify` would reject a signature with an unknown critical notation.
 */
export const SIGNED_VERSION_NOTATION = 'suite-desktop-version@trezor.io';

// Only major.minor.patch is accepted, which is stricter than what `semver` or `versionUtils` allow.
const STRICT_VERSION_REGEX = /^\d+\.\d+\.\d+$/;

type GetSignatureFileProps = { feedURL: string; originalUpdateFileName: string };

const GET_SIGNATURE_TIMEOUT = 10_000; // [ms]
/**
 * Get signature files, which are available next to installation files.
 */
export const getSignatureFile = async ({
    originalUpdateFileName,
    feedURL,
}: GetSignatureFileProps) => {
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => abortController.abort(), GET_SIGNATURE_TIMEOUT);

    try {
        const signatureFileURL = `${removeTrailingSlashes(feedURL)}/${originalUpdateFileName}.asc`;
        const signatureFile = await fetch(signatureFileURL, { signal: abortController.signal });

        if (!signatureFile.ok) {
            throw new Error(
                `Failed to fetch signature file from ${signatureFileURL}: ${signatureFile.status} ${signatureFile.statusText}.`,
            );
        }

        return await signatureFile.text();
    } finally {
        clearTimeout(timeoutId);
    }
};

type VerifySignatureProps = {
    downloadedFile: string;
    signatureFile: string;
    signingKey: string;
    readFile: (path: string) => Promise<Uint8Array>;
};
type VerifiedSignedVersion = { signedVersion: string | undefined };

export const verifySignature = async ({
    downloadedFile,
    signatureFile,
    signingKey,
    readFile,
}: VerifySignatureProps): Promise<VerifiedSignedVersion> => {
    // Read downloaded file and create message to verify
    const file = await readFile(downloadedFile);
    const message = await createMessage({ binary: file });

    // Load pubkey and signature
    const pubkey = await readKey({ armoredKey: signingKey });
    const signature = await readSignature({
        armoredSignature: signatureFile,
    });

    // Check file against signature
    const verified = await verify({
        message,
        signature,
        verificationKeys: pubkey,
        format: 'binary',
    });

    // Get result (validity of the signature)
    const firstSignature = verified.signatures[0];
    if (!firstSignature) {
        throw new Error('No signatures found.');
    }
    const valid = await firstSignature.verified;
    if (!valid) {
        throw new Error('Invalid signature.');
    }

    // The version notation must come from the signature that was just verified, so the version cannot be changed without invalidating it.
    // openpgp.js does this, it parses notations only from its hashed area.
    // It must not be in the unhashed area, where anyone could modify it freely.
    const { packets } = await firstSignature.signature;
    const versionNotations = (packets[0]?.rawNotations ?? []).filter(
        ({ name }) => name === SIGNED_VERSION_NOTATION,
    );
    if (versionNotations.length > 1) {
        throw new Error(`Signature carries more than one ${SIGNED_VERSION_NOTATION} notation.`);
    }
    const [versionNotation] = versionNotations;
    const signedVersion = versionNotation
        ? new TextDecoder().decode(versionNotation.value)
        : undefined;

    return { signedVersion };
};

type VerifySignedVersionProps = {
    signedVersion: string | undefined;
    // Version of the update as announced by the (unsigned) update manifest.
    updateVersion: string | undefined;
    currentVersion: string;
};

/**
 * Prevents installing an older genuine release: the signed version must be the announced update version and newer than the running app.
 * Signatures made before the notation existed carry no version at all;
 * Suite runtime will no longer accept signatures without it so that downgrade is fully prevented.
 */
export const verifySignedVersion = ({
    signedVersion,
    updateVersion,
    currentVersion,
}: VerifySignedVersionProps) => {
    if (signedVersion === undefined) {
        throw new Error(`Signature carries no ${SIGNED_VERSION_NOTATION} notation.`);
    }
    if (!STRICT_VERSION_REGEX.test(signedVersion)) {
        throw new Error(`Signed version ${JSON.stringify(signedVersion)} is malformed.`);
    }
    if (signedVersion !== updateVersion) {
        throw new Error(
            `Signed version ${signedVersion} does not match the update version ${JSON.stringify(updateVersion)}.`,
        );
    }
    // This is already verified in `electron-updater`, which would not emit 'update-available' event otherwise,
    // but it is prudent to independently verify the version monotonicity again, this place befits the purpose.
    if (!versionUtils.isNewer(signedVersion, currentVersion)) {
        throw new Error(
            `Signed version ${signedVersion} is not newer than the current version ${currentVersion}.`,
        );
    }
};

type CreateVerifyUpdateFileParams = {
    feedURL: string;
    signingKey: string;
    getUpdateVersion: () => string | undefined;
    currentVersion: string;
    onVerifyStart?: () => void;
};

export const createVerifyUpdateFile =
    ({
        feedURL,
        signingKey,
        getUpdateVersion,
        currentVersion,
        onVerifyStart,
    }: CreateVerifyUpdateFileParams): VerifyUpdateFile =>
    async ({ updateFilePath, originalUpdateFileName }) => {
        onVerifyStart?.();

        try {
            const signatureFile = await getSignatureFile({ originalUpdateFileName, feedURL });

            const { signedVersion } = await verifySignature({
                downloadedFile: updateFilePath,
                signatureFile,
                signingKey,
                readFile: fs.promises.readFile,
            });

            verifySignedVersion({
                signedVersion,
                updateVersion: getUpdateVersion(),
                currentVersion,
            });

            return { response: 'success' };
        } catch (error) {
            return {
                response: 'failure',
                message: serializeError(error),
            };
        }
    };
