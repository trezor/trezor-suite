import { toStakingCustomFee } from './toStakingCustomFee';

describe('toStakingCustomFee', () => {
    const noFee = { feePerUnit: '', feeLimit: '', maxFeePerGas: '', maxPriorityFeePerGas: '' };
    const gasPriceFee = {
        ...noFee,
        selectedFee: 'custom',
        feePerUnit: '20',
        feeLimit: '250000',
        networkType: 'ethereum',
        isEip1559: false,
    } as const;
    const eip1559Fee = {
        ...gasPriceFee,
        maxFeePerGas: '25',
        maxPriorityFeePerGas: '2',
        isEip1559: true,
    } as const;

    it('has no custom fee at another level or before a rate is entered', () => {
        expect(toStakingCustomFee({ ...gasPriceFee, selectedFee: 'normal' })).toBeUndefined();
        expect(toStakingCustomFee({ ...gasPriceFee, feePerUnit: '' })).toBeUndefined();
    });

    it('takes the gas price with the gas limit', () => {
        expect(toStakingCustomFee(gasPriceFee)).toEqual({ feePerUnit: '20', feeLimit: '250000' });
    });

    it('takes the EIP-1559 pair with the gas limit', () => {
        expect(toStakingCustomFee(eip1559Fee)).toEqual({
            feePerUnit: '20',
            feeLimit: '250000',
            maxFeePerGas: '25',
            maxPriorityFeePerGas: '2',
        });
    });

    it.each(['feeLimit', 'maxFeePerGas', 'maxPriorityFeePerGas'] as const)(
        'has no custom fee while the %s the form requires is empty',
        field => {
            expect(toStakingCustomFee({ ...eip1559Fee, [field]: '' })).toBeUndefined();
        },
    );

    it('leaves the EIP-1559 fields out where the form asks for a gas price', () => {
        expect(toStakingCustomFee({ ...eip1559Fee, isEip1559: false })).toEqual({
            feePerUnit: '20',
            feeLimit: '250000',
        });
    });

    it('takes the rate alone on a network without a gas limit', () => {
        expect(
            toStakingCustomFee({
                ...noFee,
                selectedFee: 'custom',
                feePerUnit: '20',
                networkType: 'bitcoin',
                isEip1559: false,
            }),
        ).toEqual({ feePerUnit: '20' });
    });
});
