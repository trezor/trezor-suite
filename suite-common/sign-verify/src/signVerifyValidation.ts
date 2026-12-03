import { withChecks, z } from '@trezor/zod';

export const isFilled = (value: string) => value !== '';

/** A typed value that must not be empty. */
export const requiredStringSchema = withChecks(z.string(), { required: isFilled });
