import type { FeeInfo } from '@suite-common/wallet-types';

import { toStakingFeeInfo } from './toStakingFeeInfo';

const feeInfo: FeeInfo = {
    blockHeight: 21_000_000,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    feeLimit: 21_000,
    levels: [
        {
            label: 'high',
            feePerUnit: '3',
            feeLimit: '21000',
            maxFeePerGas: '3',
            maxPriorityFeePerGas: '1.5',
            baseFeePerGas: '1',
            blocks: 1,
        },
        {
            label: 'normal',
            feePerUnit: '2.1',
            feeLimit: '21000',
            maxFeePerGas: '2.1',
            maxPriorityFeePerGas: '1',
            baseFeePerGas: '1',
            blocks: 3,
        },
        { label: 'custom', feePerUnit: '0', blocks: -1 },
    ],
};

describe('toStakingFeeInfo', () => {
    it('keeps only the rates of the network levels, which the kits price with', () => {
        expect(toStakingFeeInfo(feeInfo)).toEqual({
            levels: [
                {
                    label: 'high',
                    feePerUnit: '3',
                    maxFeePerGas: '3',
                    maxPriorityFeePerGas: '1.5',
                },
                {
                    label: 'normal',
                    feePerUnit: '2.1',
                    maxFeePerGas: '2.1',
                    maxPriorityFeePerGas: '1',
                },
            ],
        });
    });

    it('leaves out the optional fields a level does not carry', () => {
        expect(
            toStakingFeeInfo({
                ...feeInfo,
                levels: [{ label: 'normal', feePerUnit: '5000', feePerTx: '5000', blocks: 1 }],
            }).levels,
        ).toEqual([{ label: 'normal', feePerUnit: '5000' }]);
    });

    it('drops the economy tier and the custom placeholder', () => {
        const { levels } = toStakingFeeInfo({
            ...feeInfo,
            levels: [
                { label: 'economy', feePerUnit: '1', blocks: 12 },
                { label: 'low', feePerUnit: '1', blocks: 6 },
                { label: 'custom', feePerUnit: '0', blocks: -1 },
            ],
        });

        expect(levels).toEqual([{ label: 'low', feePerUnit: '1' }]);
    });

    it('drops a level whose rate is not a number, as the preloaded tron level is', () => {
        const { levels } = toStakingFeeInfo({
            ...feeInfo,
            levels: [{ label: 'normal', feePerUnit: '-1', blocks: -1 }],
        });

        expect(levels).toEqual([]);
    });

    it('maps a network without fee info onto no levels', () => {
        expect(toStakingFeeInfo({ ...feeInfo, levels: [] })).toEqual({ levels: [] });
    });
});
