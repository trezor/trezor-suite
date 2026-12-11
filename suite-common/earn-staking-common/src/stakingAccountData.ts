import { z } from '@trezor/zod';

import { stakingAmountSchema } from './stakingAmount';

/**
 * What a product reads for an account from outside of the account itself, as the requests a
 * withdrawal queue keeps in its contract. Told apart by kind, as the details of a position are.
 */
export const stakingAccountDataSchema = z.discriminatedUnion('kind', [
    z.strictObject({
        kind: z.literal('withdrawal-queue'),
        /** What waits in the queue. */
        unstaking: stakingAmountSchema,
        /** What the queue has finalized and a claim pays out. */
        withdrawable: stakingAmountSchema,
    }),
]);

export type StakingAccountData = z.infer<typeof stakingAccountDataSchema>;
