import { FormattedDate } from 'react-intl';

import { parseTransactionDateKey } from '@suite-common/wallet-utils';
import { Text } from '@trezor/components';

type DayHeaderProps = {
    dateKey: string;
};

export const DayHeader = ({ dateKey }: DayHeaderProps) => {
    const parsedDate = parseTransactionDateKey(dateKey);

    // A transaction the backend gave no time has no day to name.
    const isDateValid = !isNaN(parsedDate.getTime());

    return (
        <Text typographyStyle="body-sm-strong" as="div">
            {isDateValid && (
                <FormattedDate value={parsedDate} day="numeric" month="long" year="numeric" />
            )}
        </Text>
    );
};
