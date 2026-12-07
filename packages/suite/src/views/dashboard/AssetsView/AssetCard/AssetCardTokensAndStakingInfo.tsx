import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column, Divider, Icon, Row, Text } from '@trezor/components';
import { PiggyBankFilledIcon } from '@trezor/icons';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { CoinBalance } from '#src/components/suite/CoinBalance';
import { TokenIconSetWrapper } from '#src/components/wallet/TokenIconSetWrapper';

type AssetCardTokensAndStakingInfoProps = {
    symbol: NetworkSymbol;
    tokensFiatBalance: string;
    assetStakingBalance: string;
    shouldRenderStaking: boolean;
    shouldRenderTokens: boolean;
    accounts: Account[];
};

export const AssetCardTokensAndStakingInfo = ({
    symbol,
    tokensFiatBalance,
    assetStakingBalance,
    shouldRenderStaking,
    shouldRenderTokens,
    accounts,
}: AssetCardTokensAndStakingInfoProps) => (
    <Column gap={10}>
        <Divider strokeWidth={1} margin={0} />
        {shouldRenderStaking && (
            <Row justifyContent="space-between" margin={{ horizontal: 8 }}>
                <Row gap={8}>
                    <Icon
                        as={PiggyBankFilledIcon}
                        size={20}
                        intent="neutral"
                        priority="secondary"
                    />
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_EARN_STAKING" />
                    </Text>
                </Row>
                {assetStakingBalance && (
                    <>
                        <HiddenPlaceholder>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <CoinBalance value={assetStakingBalance} symbol={symbol} />
                            </Text>
                        </HiddenPlaceholder>
                        <HiddenPlaceholder>
                            <Text typographyStyle="body-sm">
                                <BaseCurrencyValue amount={assetStakingBalance} symbol={symbol} />
                            </Text>
                        </HiddenPlaceholder>
                    </>
                )}
            </Row>
        )}
        {shouldRenderTokens && (
            <Row justifyContent="space-between" margin={{ horizontal: 8 }}>
                <Row gap={8}>
                    <TokenIconSetWrapper accounts={accounts} symbol={symbol} />
                    <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                        <Translation id="TR_NAV_TOKENS" />
                    </Text>
                </Row>
                <Text typographyStyle="body-sm">
                    <BaseCurrencyValue
                        amount={tokensFiatBalance ?? '0'}
                        symbol={symbol}
                        shouldConvert={false}
                    />
                </Text>
            </Row>
        )}
    </Column>
);
