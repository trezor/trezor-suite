import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { Column, Icon, Table, Text } from '@trezor/components';
import { PiggyBankFilledIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { BaseCurrencyValue } from '#src/components/suite/BaseCurrencyValue';
import { CoinBalance } from '#src/components/suite/CoinBalance';

import { AssetTableExtraRowsSection as Section } from './AssetTableExtraRowsSection';

interface AssetStakingRowProps {
    stakingTotalBalance: string;
    symbol: NetworkSymbol;
    shouldRenderTokenRow: boolean;
}

export const AssetStakingRow = ({
    stakingTotalBalance,
    symbol,
    shouldRenderTokenRow,
}: AssetStakingRowProps) => {
    if (!stakingTotalBalance) return null;

    return (
        <Table.Row hasBorderTop={false}>
            <Table.Cell align="center">
                <Section $dashedLinePosition={shouldRenderTokenRow ? 'topToBottom' : 'topToMiddle'}>
                    <Icon as={PiggyBankFilledIcon} intent="neutral" priority="secondary" />
                </Section>
            </Table.Cell>
            <Table.Cell padding={{ left: 0 }}>
                <Translation id="TR_EARN_STAKING" />
            </Table.Cell>
            <Table.Cell colSpan={4}>
                {stakingTotalBalance && (
                    <Column alignItems="flex-start" justifyContent="center" gap={2}>
                        <HiddenPlaceholder>
                            <BaseCurrencyValue amount={stakingTotalBalance} symbol={symbol} />
                        </HiddenPlaceholder>
                        <HiddenPlaceholder>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <CoinBalance value={stakingTotalBalance} symbol={symbol} />
                            </Text>
                        </HiddenPlaceholder>
                    </Column>
                )}
            </Table.Cell>
        </Table.Row>
    );
};
