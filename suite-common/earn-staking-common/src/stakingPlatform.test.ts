import { assertErr, ok, typeErrorToIssues } from '@evolu/common';

import { StakingPlatformSupport, StakingProductPlatforms } from './stakingPlatform';

describe('StakingPlatformSupport', () => {
    it('accepts manage access with an operation subset', () => {
        const support = { access: 'manage', operations: ['stake', 'unstake'] };

        expect(StakingPlatformSupport.fromUnknown(support)).toEqual(ok(support));
    });

    it.each(['read-only', 'listed', 'hidden'])('accepts %s access without operations', access => {
        expect(StakingPlatformSupport.fromUnknown({ access })).toEqual(ok({ access }));
    });

    it('rejects an unknown operation in the subset', () => {
        const result = StakingPlatformSupport.fromUnknown({
            access: 'manage',
            operations: ['fly'],
        });

        expect(result.ok).toBe(false);
    });

    it('rejects an unknown key on a platform entry', () => {
        const result = StakingPlatformSupport.fromUnknown({ access: 'manage', beta: true });

        assertErr(result);
        expect(typeErrorToIssues(StakingPlatformSupport, result.error)[0].message).toContain('is not allowed');
    });

    it('rejects an unknown access level', () => {
        expect(StakingPlatformSupport.fromUnknown({ access: 'view' }).ok).toBe(false);
    });
});

describe('StakingProductPlatforms', () => {
    it('requires an entry for every platform', () => {
        const result = StakingProductPlatforms.fromUnknown({ desktop: { access: 'manage' } });

        expect(result.ok).toBe(false);
    });

    it('rejects an unknown platform', () => {
        const result = StakingProductPlatforms.fromUnknown({
            desktop: { access: 'manage' },
            mobile: { access: 'read-only' },
            web: { access: 'manage' },
        });

        expect(result.ok).toBe(false);
    });
});
