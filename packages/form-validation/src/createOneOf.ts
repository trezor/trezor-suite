import { createType, err, ok } from '@evolu/common';

/**
 * One of the options a picker offers. Unlike a `union` of literals, whose input is any string, its
 * input is the options themselves, so the form value of the picker keeps the options' type.
 */
export const createOneOf = <const TOption extends string>(options: readonly TOption[]) =>
    createType(
        'OneOf',
        (value: unknown) => {
            const option = options.find(candidate => candidate === value);

            return option === undefined ? err({ type: 'OneOf' as const, value }) : ok(option);
        },
        () => 'The value is not one of the options.',
    );
