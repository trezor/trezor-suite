import { restoreOrigOutputsOrderFixtures } from './__fixtures__/restoreOrigOutputsOrder';
import { restoreOrigOutputsOrder } from './restoreOrigOutputsOrder';

describe('restoreOrigOutputsOrder', () => {
    it.each(restoreOrigOutputsOrderFixtures)('$description', ({ outputs, origOutputs, result }) => {
        // @ts-expect-error: params are only partial
        expect(restoreOrigOutputsOrder(outputs, origOutputs, 'txid')).toEqual(result);
    });
});
