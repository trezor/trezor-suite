import { useFormatters } from '@suite-common/formatters';
import { isApyAvailable } from '@suite-common/wallet-utils';
import { Translation } from '@suite-native/intl';

type ApyValueProps = {
    apy: number | null | undefined;
    isNotEarning?: boolean;
    withLabel?: boolean;
    rateType?: 'apy' | 'apr';
};

export const ApyValue = ({
    apy,
    isNotEarning = false,
    withLabel = false,
    rateType = 'apy',
}: ApyValueProps) => {
    const { PercentageFormatter } = useFormatters();

    const rate = isNotEarning ? 0 : apy;

    if (rate == null || (!isNotEarning && !isApyAvailable(rate))) {
        return (
            <>
                <Translation id="earn.notAvailableShort" />
                {withLabel && (
                    <>
                        {' '}
                        <Translation id={rateType === 'apr' ? 'earn.aprAbbr' : 'earn.apyAbbr'} />
                    </>
                )}
            </>
        );
    }

    const value = (
        <>
            {!isNotEarning && '~'}
            {PercentageFormatter.format(rate, { withSymbol: true })}
        </>
    );

    if (!withLabel) {
        return value;
    }

    return (
        <Translation
            id={rateType === 'apr' ? 'earn.aprValueWithLabel' : 'earn.apyValueWithLabel'}
            values={{ value }}
        />
    );
};
