import { AccountLabel } from '@suite/account';
import { Address } from '@suite/address';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Row, Text } from '@trezor/components';

export type AssetAmountRowHeaderProps = {
    label: TranslationKey;
    direction: 'send' | 'receive';
    testIdPrefix: string;
    account?: Account;
    address?: string;
};

export const AssetAmountRowHeader = ({
    label,
    direction,
    testIdPrefix,
    account,
    address,
}: AssetAmountRowHeaderProps) => {
    const { translationString } = useTranslation();
    const accountLabelPrefix = translationString(direction === 'receive' ? 'TR_TO' : 'TR_FROM');

    return (
        <Row justifyContent="space-between">
            <Text intent="neutral" priority="secondary" typographyStyle="body-sm">
                <Translation id={label} />
            </Text>
            {(!!account || !!address) && (
                <Text
                    intent="neutral"
                    priority="secondary"
                    typographyStyle="body-sm"
                    as="div"
                    data-testid={`${testIdPrefix}-account`}
                >
                    <Row>
                        {accountLabelPrefix.toLowerCase()}&nbsp;
                        {account ? (
                            <Text maxWidth={200} as="div">
                                <AccountLabel
                                    account={account}
                                    showAccountTypeBadge
                                    accountTypeBadgeSize="small"
                                />
                            </Text>
                        ) : (
                            !!address && <Address isCopyAllowed isTruncated value={address} />
                        )}
                    </Row>
                </Text>
            )}
        </Row>
    );
};
