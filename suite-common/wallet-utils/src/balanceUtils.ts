import { BigNumber } from '@trezor/utils';

export const isZero = (value: string) => {
    const valueBig = new BigNumber(value);

    return valueBig.isZero();
};

export const isPositiveBalance = (value: string) => new BigNumber(value).isGreaterThan(0);
