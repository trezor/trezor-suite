import { createTransform } from 'redux-persist';

import { DEFAULT_BLOCKCHAIN } from '@suite-common/wallet-core';
import { type Blockchain } from '@suite-common/wallet-types';

export const blockchainPersistTransform = createTransform<
    Blockchain,
    Pick<Blockchain, 'backends'> | undefined
>(
    ({ backends }) => (backends && Object.keys(backends).length > 0 ? { backends } : undefined),
    outboundState => ({
        ...DEFAULT_BLOCKCHAIN,
        backends: outboundState ? outboundState.backends : {},
    }),
);
