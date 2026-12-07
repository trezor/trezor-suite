import { BigNumber } from '@trezor/utils';

export const formatTronApr = (apr: number | null | undefined): number | null =>
    apr != null ? new BigNumber(apr).decimalPlaces(2, BigNumber.ROUND_HALF_UP).toNumber() : null;
