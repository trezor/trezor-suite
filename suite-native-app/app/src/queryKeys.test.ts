import { queryKeys } from './queryKeys';

describe('queryKeys', () => {
    it.each(Object.entries(queryKeys))(
        'files the %s registry under its own scope',
        (scope, registry) => {
            expect(registry._def).toEqual([scope]);
        },
    );
});
