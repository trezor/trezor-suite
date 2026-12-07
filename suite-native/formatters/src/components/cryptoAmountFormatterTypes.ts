import { type SignValue } from '@suite-common/suite-types';
import { type TextProps } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type DiscreetMode, type FormatterProps } from '../types';

export type CryptoAmountFormatterProps = FormatterProps<string | null | number> &
    TextProps & {
        symbol: NetworkSymbol;
        isBalance?: boolean;
        discreetMode?: DiscreetMode;
        isLoading?: boolean;
        signValue?: SignValue;
    };
