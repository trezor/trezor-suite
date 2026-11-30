/* eslint-disable @typescript-eslint/no-restricted-imports -- Part of the one package that imports zod itself. */
import { z } from 'zod';

/**
 * A string narrowed to a type by a type guard, e.g. a validated address type.
 *
 * A failing guard adds an issue that does not abort the parse, so the other fields' errors and the
 * object's own checks still run alongside it. `z.custom` would abort, and `.refine` would keep
 * `string`.
 */
export const narrowString = <TInput extends string, TNarrowed extends TInput>(
    isValid: (value: TInput) => value is TNarrowed,
    message: string,
) =>
    // Accepts every string, so it never aborts; the input type stays the form's own.
    z
        .custom<TInput>(value => typeof value === 'string')
        .transform((value, context): TNarrowed => {
            if (isValid(value)) {
                return value;
            }

            context.addIssue({ code: 'custom', message, continue: true });

            return z.NEVER;
        });
