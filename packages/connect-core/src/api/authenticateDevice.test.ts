import type { VerifyAuthenticityProofParams } from '@trezor/device-authenticity';
import { verifyAuthenticityProof } from '@trezor/device-authenticity';
import {
    BLACKLIST_CONFIG,
    CONFIG,
    defaultMCUProps,
    defaultOptigaProps,
    defaultTropicProps,
} from '@trezor/device-authenticity/mocks/mockDeviceAuthenticityData';
import type { MessagesSchema as PROTO } from '@trezor/protobuf';

import AuthenticateDevice from './authenticateDevice';
import type { Device } from '../device/Device';

// The proofs are verified for real, only the random challenge is replaced by the one they sign.
jest.mock('@trezor/device-authenticity', () => {
    const actual = jest.requireActual('@trezor/device-authenticity');
    const { CHALLENGE } = jest.requireActual(
        '@trezor/device-authenticity/mocks/mockDeviceAuthenticityData',
    );

    return {
        ...actual,
        getRandomChallenge: () => Buffer.from(CHALLENGE, 'hex'),
        verifyAuthenticityProof: jest.fn(actual.verifyAuthenticityProof),
    };
});

type DeviceModel = VerifyAuthenticityProofParams['deviceModel'];
type Proofs = Partial<PROTO.AuthenticityProof>;

type ProofFixture = {
    proofType: VerifyAuthenticityProofParams['proofType'];
    resultKey: 'optigaResult' | 'tropicResult' | 'mcuResult';
    deviceModel: DeviceModel;
    invalid: Proofs;
    withoutSignature: Proofs;
    withoutCertificates: Proofs;
};

const optigaProof = {
    optiga_certificates: defaultOptigaProps.certificates,
    optiga_signature: defaultOptigaProps.signature,
};
const tropicProof = {
    tropic_certificates: defaultTropicProps.certificates,
    tropic_signature: defaultTropicProps.signature,
};
const mcuProof = {
    mcu_certificates: defaultMCUProps.certificates,
    mcu_signature: defaultMCUProps.signature,
};
const allProofs = { ...optigaProof, ...tropicProof, ...mcuProof };

const NO_TROPIC = { tropicDeviceAuthentication: 'no-support' };
const NO_MCU = { mcuDeviceAuthentication: 'no-support' };

const makeInvalid = (signature: string) => `aa${signature.slice(2)}`;

const authenticateDevice = (
    deviceModel: DeviceModel,
    proofs: Proofs,
    unavailableCapabilities: Record<string, string> = {},
) => {
    const message: PROTO.AuthenticityProof = {
        optiga_certificates: [],
        optiga_signature: '',
        tropic_certificates: [],
        mcu_certificates: [],
        ...proofs,
    };
    const method = new AuthenticateDevice({
        payload: {
            method: 'authenticateDevice',
            expectedDeviceModel: deviceModel,
            config: CONFIG,
            blacklistConfig: BLACKLIST_CONFIG,
        },
    });
    method.setDevice({
        features: { internal_model: deviceModel },
        unavailableCapabilities: {
            authenticityProofChunk: 'update-required',
            ...unavailableCapabilities,
        },
        getCommands: () => ({ typedCall: () => Promise.resolve({ message }) }),
    } as unknown as Device);

    return method.run();
};

const getVerifiedProofTypes = () =>
    jest.mocked(verifyAuthenticityProof).mock.calls.map(([{ proofType }]) => proofType);

const MISSING = { valid: false, error: 'RESPONSE_PAYLOAD_MISSING' };

describe('AuthenticateDevice', () => {
    beforeEach(() => {
        jest.mocked(verifyAuthenticityProof).mockClear();
    });

    describe.each<ProofFixture>([
        {
            proofType: 'optiga',
            resultKey: 'optigaResult',
            deviceModel: 'T2B1',
            invalid: { optiga_signature: makeInvalid(defaultOptigaProps.signature) },
            withoutSignature: { optiga_signature: '' },
            withoutCertificates: { optiga_certificates: [] },
        },
        {
            proofType: 'tropic',
            resultKey: 'tropicResult',
            deviceModel: 'T3W1',
            invalid: { tropic_signature: makeInvalid(defaultTropicProps.signature) },
            withoutSignature: { tropic_signature: undefined },
            withoutCertificates: { tropic_certificates: [] },
        },
        {
            proofType: 'mcu',
            resultKey: 'mcuResult',
            deviceModel: 'T3W1',
            invalid: { mcu_signature: makeInvalid(defaultMCUProps.signature) },
            withoutSignature: { mcu_signature: undefined },
            withoutCertificates: { mcu_certificates: [] },
        },
    ])(
        '$proofType proof',
        ({ proofType, resultKey, deviceModel, invalid, withoutSignature, withoutCertificates }) => {
            it('accepts a valid proof', async () => {
                const result = await authenticateDevice(deviceModel, allProofs);

                expect(result[resultKey]).toMatchObject({ valid: true });
            });

            it('rejects an invalid proof', async () => {
                const result = await authenticateDevice(deviceModel, { ...allProofs, ...invalid });

                expect(result[resultKey]).toMatchObject({
                    valid: false,
                    error: 'INVALID_DEVICE_SIGNATURE',
                });
            });

            it.each([
                ['signature', withoutSignature],
                ['certificates', withoutCertificates],
            ])('fails without the %s', async (_, missing) => {
                const result = await authenticateDevice(deviceModel, { ...allProofs, ...missing });

                expect(result[resultKey]).toEqual(MISSING);
                expect(getVerifiedProofTypes()).not.toContain(proofType);
            });
        },
    );

    it('verifies the proofs in a fixed order', async () => {
        await authenticateDevice('T3W1', allProofs);

        expect(getVerifiedProofTypes()).toEqual(['optiga', 'tropic', 'mcu']);
    });

    it.each([
        ['both abilities', {}, MISSING, MISSING],
        ['no Tropic ability', NO_TROPIC, null, MISSING],
        ['no MCU ability', NO_MCU, MISSING, null],
        ['neither ability', { ...NO_TROPIC, ...NO_MCU }, null, null],
    ])(
        'requires Optiga always and the others by ability: device with %s',
        async (_, unavailableCapabilities, tropicResult, mcuResult) => {
            const result = await authenticateDevice('T3W1', {}, unavailableCapabilities);

            expect(result).toEqual({ optigaResult: MISSING, tropicResult, mcuResult });
        },
    );

    it('verifies a proof even if the device is not required to send it', async () => {
        const proofs = {
            ...allProofs,
            tropic_signature: makeInvalid(defaultTropicProps.signature),
        };
        const result = await authenticateDevice('T3W1', proofs, { ...NO_TROPIC, ...NO_MCU });

        expect(result.tropicResult).toMatchObject({ error: 'INVALID_DEVICE_SIGNATURE' });
        expect(result.mcuResult).toMatchObject({ valid: true });
    });
});
