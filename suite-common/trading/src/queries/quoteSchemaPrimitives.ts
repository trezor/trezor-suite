import { BigNumber } from '@trezor/utils';
import { z } from '@trezor/zod';

export const requiredText = z.string().regex(/\S/);
export const displayName = requiredText.optional().catch(undefined);

export const positiveAmount = z.string().refine(value => {
    const amount = new BigNumber(value);

    return amount.isFinite() && amount.gt(0);
});
