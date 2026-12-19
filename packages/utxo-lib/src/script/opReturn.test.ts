import { decodeOpReturn, encodeOpReturn } from './opReturn';

describe('script/opReturn', () => {
    describe('encodeOpReturn and decodeOpReturn round-trip', () => {
        const cases = [
            { description: 'empty payload', dataHex: '', scriptHex: '6a00' },
            { description: 'one-byte 0x00', dataHex: '00', scriptHex: '6a0100' },
            { description: 'one-byte 0x01 (not OP_1)', dataHex: '01', scriptHex: '6a0101' },
            { description: 'one-byte 0x10 (not OP_16)', dataHex: '10', scriptHex: '6a0110' },
            { description: 'one-byte 0x81 (not OP_1NEGATE)', dataHex: '81', scriptHex: '6a0181' },
            {
                description: 'binary payload',
                dataHex: '000102ff8089abcd',
                scriptHex: '6a08000102ff8089abcd',
            },
            {
                description: '75-byte direct push boundary',
                dataHex: '61'.repeat(75),
                scriptHex: `6a4b${'61'.repeat(75)}`,
            },
            {
                description: '76-byte OP_PUSHDATA1 boundary',
                dataHex: '61'.repeat(76),
                scriptHex: `6a4c4c${'61'.repeat(76)}`,
            },
            {
                description: '80-byte OP_PUSHDATA1 payload',
                dataHex: '61'.repeat(80),
                scriptHex: `6a4c50${'61'.repeat(80)}`,
            },
            {
                description: '256-byte OP_PUSHDATA2 payload',
                dataHex: 'aa'.repeat(256),
                scriptHex: `6a4d0001${'aa'.repeat(256)}`,
            },
        ];

        cases.forEach(({ description, dataHex, scriptHex }) => {
            it(`encodes and decodes ${description}`, () => {
                const data = Buffer.from(dataHex, 'hex');
                const encoded = encodeOpReturn(data);
                expect(encoded.toString('hex')).toBe(scriptHex);

                const decoded = decodeOpReturn(encoded);
                expect(decoded?.toString('hex')).toBe(dataHex);
            });
        });
    });

    describe('decodeOpReturn rejects unsupported scripts', () => {
        const invalidCases = [
            { description: 'empty buffer', scriptHex: '' },
            { description: 'bare OP_RETURN without push', scriptHex: '6a' },
            {
                description: 'non-OP_RETURN script (P2WPKH)',
                scriptHex: '00141c02e2397a8a02ff71d3f26937d14a656469dd1f',
            },
            { description: 'OP_RETURN OP_1 (opcode push)', scriptHex: '6a51' },
            { description: 'OP_RETURN OP_16 (opcode push)', scriptHex: '6a60' },
            { description: 'OP_RETURN OP_1NEGATE (opcode push)', scriptHex: '6a4f' },
            { description: 'OP_RETURN OP_RESERVED', scriptHex: '6a50' },
            { description: 'non-minimal OP_PUSHDATA1 for 1 byte', scriptHex: '6a4c0101' },
            {
                description: 'non-minimal OP_PUSHDATA2 for 80 bytes',
                scriptHex: `6a4d5000${'61'.repeat(80)}`,
            },
            { description: 'multi-push OP_RETURN', scriptHex: '6a02010201ff' },
            { description: 'trailing opcode after push', scriptHex: '6a01aa00' },
            { description: 'truncated direct push', scriptHex: '6a040102' },
            { description: 'truncated OP_PUSHDATA1 length', scriptHex: '6a4c' },
            {
                description: 'truncated OP_PUSHDATA1 payload',
                scriptHex: `6a4c50${'61'.repeat(79)}`,
            },
        ];

        invalidCases.forEach(({ description, scriptHex }) => {
            it(`returns undefined for ${description}`, () => {
                expect(decodeOpReturn(Buffer.from(scriptHex, 'hex'))).toBeUndefined();
            });
        });
    });
});
