import { type StakingStep, cardanoPoolIdSchema } from '@suite-common/earn-staking-common';
import { z } from '@trezor/zod';

export const cardanoStepPayloadSchema = z.discriminatedUnion('kind', [
    z.strictObject({
        kind: z.literal('delegate'),
        register: z.boolean(),
        poolId: cardanoPoolIdSchema,
        drepId: z.string().min(1).nullable(),
    }),
    z.strictObject({ kind: z.literal('deregister') }),
    z.strictObject({ kind: z.literal('claim') }),
]);

export type CardanoStepPayload = z.infer<typeof cardanoStepPayloadSchema>;

export const parseCardanoStepPayload = (step: StakingStep): CardanoStepPayload =>
    cardanoStepPayloadSchema.parse(step.payload);

export const CARDANO_PRODUCT_ERROR_CODES = {
    stakeKeyNotRegistered: 'stake-key-not-registered',
    nothingToClaim: 'nothing-to-claim',
    missingDrep: 'missing-drep',
    invalidDrep: 'invalid-drep',
} as const;
