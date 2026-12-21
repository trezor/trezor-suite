import { getEvmGasPrices, toEvmSignTransaction } from './evmSignTransaction';

const POOL = '0x7967AcFc9EB46cA2d20076B61B05e224F2d0B8b3';
const DATA = '0x3a29dbae0000000000000000000000000000000000000000000000000000000000000001';

describe('getEvmGasPrices', () => {
    it('prices by the gas price when the level carries no fee pair', () => {
        expect(getEvmGasPrices({ feePerUnit: '50' })).toEqual({ gasPrice: '50' });
    });

    it('prices by the fee pair when the level carries it, the priority fee zero when missing', () => {
        expect(
            getEvmGasPrices({ feePerUnit: '20', maxFeePerGas: '20', maxPriorityFeePerGas: '1' }),
        ).toEqual({ maxFeePerGas: '20', maxPriorityFeePerGas: '1' });
        expect(getEvmGasPrices({ feePerUnit: '20', maxFeePerGas: '20' })).toEqual({
            maxFeePerGas: '20',
            maxPriorityFeePerGas: '0',
        });
    });
});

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
                gasPrices: { gasPrice: '50' },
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

    it('hex-encodes an EIP-1559 transaction priced by its fee pair', () => {
        expect(
            toEvmSignTransaction({
                to: POOL,
                value: '0',
                data: '33986ffa',
                gasLimit: '520000',
                nonce: '7',
                chainId: 560_048,
                gasPrices: { maxFeePerGas: '20', maxPriorityFeePerGas: '0' },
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
