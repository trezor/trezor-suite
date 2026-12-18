import { type FieldError, type ResolverOptions } from 'react-hook-form';

import { String, minLength, object } from '@evolu/common';

import { createFormValidation } from './createFormValidation';

const fieldSchema = object({ name: minLength(1)(String), code: minLength(1)(String) });

const createDeps = () =>
    createFormValidation(fieldSchema, {
        name: { MinLength1: () => 'name required' },
        code: { MinLength1: () => 'code required' },
    });

const resolverOptions = {} as ResolverOptions<typeof fieldSchema.Input>;

describe(createFormValidation.name, () => {
    it('reports every invalid field and renders each with its own renderer', async () => {
        const { resolver, renderError } = createDeps();

        const { errors } = await resolver({ name: '', code: '' }, undefined, resolverOptions);

        expect(renderError('name', errors.name)).toBe('name required');
        expect(renderError('code', errors.code)).toBe('code required');
    });

    it('returns the validated values without errors', async () => {
        const { resolver } = createDeps();

        const result = await resolver({ name: 'Ada', code: '42' }, undefined, resolverOptions);

        expect(result).toEqual({ values: { name: 'Ada', code: '42' }, errors: {} });
    });

    it('keeps a form whose error belongs to no field from submitting', async () => {
        const { resolver } = createDeps();

        const { errors } = await resolver(
            null as unknown as typeof fieldSchema.Input,
            undefined,
            resolverOptions,
        );

        expect((errors.root as FieldError | undefined)?.type).toBe('Object');
    });
});
