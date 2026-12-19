import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation, type TranslationKey } from '@suite/intl';
import { getFiatCurrencyFlag } from '@suite-common/flags';
import { useFormatters } from '@suite-common/formatters';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { getDecimalsForBaseCurrency } from '@suite-common/wallet-utils';
import { isFiatBaseCurrencyCode } from '@trezor/blockchain-link-types';
import { Column, Flag, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

type DetailFiatRowProps = {
    label: TranslationKey;
    fiatCurrency?: string;
    amount?: string;
};

export const DetailFiatRow = ({ label, fiatCurrency, amount }: DetailFiatRowProps) => {
    const { BaseCurrencyAmountFormatter } = useFormatters();

    if (!fiatCurrency) {
        return null;
    }

    const hasAmount = !!amount && amount.trim() !== '';
    const flag = getFiatCurrencyFlag(fiatCurrency);
    const formatterOptions = {
        style: 'decimal',
        minimumFractionDigits: 0,
        maximumFractionDigits: isFiatBaseCurrencyCode(fiatCurrency)
            ? getDecimalsForBaseCurrency({ code: fiatCurrency, isInSats: false })
            : undefined,
    } as const;

    return (
        <Column width="100%" gap={8}>
            <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                <Translation id={label} />
            </Text>
            <Row gap={8} justifyContent="space-between">
                <Row gap={8} alignItems="center">
                    {!!flag && <Flag country={flag} size={40} />}
                    <Text data-testid="@trading/form/info/fiat-currency">
                        {fiatCurrency.toUpperCase()}
                    </Text>
                </Row>
                {hasAmount && (
                    <Text
                        typographyStyle="body-md-strong"
                        as="div"
                        data-testid="@trading/form/info/fiat-amount"
                    >
                        <HiddenPlaceholder>
                            <BaseCurrencyAmountFormatter
                                value={asBaseCurrencyAmount(new BigNumber(amount))}
                                currency={fiatCurrency}
                                {...formatterOptions}
                            />
                        </HiddenPlaceholder>
                    </Text>
                )}
            </Row>
        </Column>
    );
};
