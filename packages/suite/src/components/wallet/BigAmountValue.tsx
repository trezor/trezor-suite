import styled from 'styled-components';

import { RedactNumericalValue } from '@suite/discreet-mode';
import { selectLanguage } from '@suite/settings';
import { useShouldRedactNumbers } from '@suite-common/discreet-mode';
import { type Locale } from '@suite-common/locale';
import { Row, Text } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';

const WholeValue = styled.span`
    font-variant-numeric: tabular-nums;
`;

const DecimalValue = styled.span`
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.565px;
`;

type BigAmountValueProps = {
    formattedStringAmount: string;
    'data-testid'?: string;
    size: 'large' | 'medium';
};

export const BigAmountValue = ({
    formattedStringAmount,
    'data-testid': dataTestId,
    size,
}: BigAmountValueProps) => {
    const language = useSelector(selectLanguage);

    // Todo: this is ugly hack, shall be refactored to some more safe alternative
    const shouldFormatLocale: Locale[] = ['en-US', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW'];
    const parts = shouldFormatLocale.includes(language)
        ? formattedStringAmount.split(/(\.)/)
        : formattedStringAmount.split(/(,)/);
    const whole = parts[0] ?? '';
    const separator = parts[1];
    const fractional = parts[2];

    const shouldRedactNumbers = useShouldRedactNumbers();

    return (
        <Row alignItems="baseline" data-testid={dataTestId}>
            <Text typographyStyle={size === 'large' ? 'headline-lg' : 'headline-md'}>
                <WholeValue>
                    {shouldRedactNumbers ? (
                        <RedactNumericalValue value={formattedStringAmount} />
                    ) : (
                        whole
                    )}
                </WholeValue>
            </Text>
            {!shouldRedactNumbers && (
                <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <DecimalValue>
                        {separator}
                        {fractional}
                    </DecimalValue>
                </Text>
            )}
        </Row>
    );
};
