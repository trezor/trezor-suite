import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { Row, Text } from '@trezor/components';
import { type BigNumber } from '@trezor/utils';

import { TrendBadge } from '#src/components/suite/Ticker/TrendBadge';
import { FiatChangeAmount } from '#src/views/home/HomeBalance/FiatChangeAmount';

type WeekChangeProps = {
    change: BigNumber | undefined;
    changePercent: BigNumber | undefined;
    'data-testid'?: string;
};

/** The 7-day change as it reads after a balance: percentage, signed fiat change, "7 days". */
export const WeekChange = ({ change, changePercent, 'data-testid': dataTest }: WeekChangeProps) => {
    if (change === undefined || changePercent === undefined) {
        return null;
    }

    return (
        <Row gap={12} alignItems="center" data-testid={dataTest}>
            <HiddenPlaceholder>
                <TrendBadge valueInFraction={changePercent.toNumber()} typographyStyle="body-md" />
            </HiddenPlaceholder>
            <HiddenPlaceholder>
                <FiatChangeAmount change={change} />
            </HiddenPlaceholder>
            <Text typographyStyle="body-md" color="contentTertiary">
                <Translation id="TR_NS_SEVEN_DAYS" />
            </Text>
        </Row>
    );
};
