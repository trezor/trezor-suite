import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';

export const evmUnsignedTxSchema = z.strictObject({
    to: z.string().min(1),
    data: z.string(),
    value: stakingAmountSchema,
    chainId: z.number().int().positive(),
});

export type EvmUnsignedTx = z.infer<typeof evmUnsignedTxSchema>;
