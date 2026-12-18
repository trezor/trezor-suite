import { Text, type TextProps } from '@suite-native/atoms';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { type FormatterProps } from '../types';

type TransactionIdFormatterProps = FormatterProps<WalletAccountTransaction['txid']> & TextProps;

export const TransactionIdFormatter = ({ value, ...rest }: TransactionIdFormatterProps) => (
    <Text variant="body-sm" numberOfLines={1} ellipsizeMode="tail" {...rest}>
        {value}
    </Text>
);
