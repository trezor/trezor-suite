import { type ComponentType } from 'react';

import { type NetworkSymbol } from '@trezor/network-module-types';

// Temporary type for FormattedCryptoAmount that is coupled in packages/suite
export type ReceiveAmountComponent = ComponentType<{ value: string; networkSymbol: NetworkSymbol }>;
