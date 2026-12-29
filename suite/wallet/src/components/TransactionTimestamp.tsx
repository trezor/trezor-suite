import { FormattedDate } from '@suite/intl';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

type TransactionTimestampProps = {
    transaction: WalletAccountTransaction;
    showDate?: boolean;
};

export const TransactionTimestamp = ({
    showDate = false,
    transaction,
}: TransactionTimestampProps) => {
    const { blockTime } = transaction;

    return blockTime && <FormattedDate value={new Date(blockTime * 1000)} time date={showDate} />;
};
