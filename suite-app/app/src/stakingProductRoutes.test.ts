import { getStakingDashboardRouteName } from '@suite/router';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- the routes are checked against the registered products, which only the app package may import together
import { createStakingProductsCompositionRoot } from '@suite-common/earn-staking-products';

describe('staking product routes', () => {
    it('opens a product dashboard only for the registered TRX product', () => {
        const productDashboards = createStakingProductsCompositionRoot()
            .map(({ descriptor }) => getStakingDashboardRouteName(descriptor.id))
            .filter(routeName => routeName !== 'wallet-staking');

        expect(productDashboards).toEqual(['earn-staking-trx']);
    });
});
