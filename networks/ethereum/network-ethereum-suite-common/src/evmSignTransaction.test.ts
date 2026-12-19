import { toEvmSignTransaction } from './evmSignTransaction';

const POOL = '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3';
const DATA = '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001';

describe('toEvmSignTransaction', () => {
    it('hex-encodes a legacy transaction priced by its gas price', () => {
        expect(
            toEvmSignTransaction({
                to: POOL,
                value: '122222000000000000',
                data: DATA,
                gasLimit: '416102',
                nonce: '26',
                chainId: 1,
                fee: { feePerUnit: '50' },
            }),
        ).toEqual({
            to: POOL,
            value: '0x1b23842edbce000',
            chainId: 1,
            nonce: '0x1a',
            gasLimit: '0x65966',
            data: DATA,
            gasPrice: '0xba43b7400',
            maxFeePerGas: undefined,
            maxPriorityFeePerGas: undefined,
        });
    });

    it('prices an EIP-1559 transaction by its fee pair, the priority fee zero when missing', () => {
        expect(
            toEvmSignTransaction({
                to: POOL,
                value: '0',
                data: '33986ffa',
                gasLimit: '520000',
                nonce: '7',
                chainId: 560_048,
                fee: { feePerUnit: '20', maxFeePerGas: '20' },
            }),
        ).toEqual({
            to: POOL,
            value: '0x0',
            chainId: 560_048,
            nonce: '0x7',
            gasLimit: '0x7ef40',
            data: '0x33986ffa',
            gasPrice: undefined,
            maxFeePerGas: '0x4a817c800',
            maxPriorityFeePerGas: '0x0',
        });
    });
});
