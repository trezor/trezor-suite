import { Assert } from '@trezor/schema-utils';

import { TypedError } from '../constants/errors';
import { SelectAccount } from '../types/api/selectAccount';

export const validateSelectAccountParams = (params: unknown) => {
    Assert(SelectAccount, params);

    // The schema can't express the cross-field `minCount <= maxCount`, so reject an inverted
    // bound here — otherwise the picker opens with a Connect button that can never enable.
    // Narrow first: Assert lets an optional field be `null`, and `typeof null === 'object'`.
    const { selectionType } = params;
    const bounds =
        typeof selectionType === 'object' && selectionType !== null ? selectionType : undefined;
    if (
        bounds?.minCount !== undefined &&
        bounds.maxCount !== undefined &&
        bounds.minCount > bounds.maxCount
    ) {
        throw TypedError(
            'Method_InvalidParameter',
            'selectionType.minCount cannot be greater than selectionType.maxCount',
        );
    }
};
