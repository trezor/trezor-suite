import { CORE_CALL } from '@trezor/connect-common';
import { connectPopupMethods } from '@trezor/connect-common/src/callableMethods';

import { getMethod } from './method';

describe(getMethod.name, () => {
    it.each(connectPopupMethods)('leaves %s to Trezor Suite', async method => {
        await expect(
            getMethod({ id: '1', type: CORE_CALL, payload: { method } as any }),
        ).rejects.toMatchObject({
            code: 'Method_NotAllowed',
            message: `${method} is available only through Trezor Suite`,
        });
    });
});
