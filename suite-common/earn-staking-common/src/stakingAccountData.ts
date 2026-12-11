import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';

export const stakingAccountDataSchema = z.discriminatedUnion('kind', [
    z.strictObject({
        kind: z.literal('withdrawal-queue'),
        unstaking: stakingAmountSchema,
        withdrawable: stakingAmountSchema,
    }),
]);

export type StakingAccountData = z.infer<typeof stakingAccountDataSchema>;
