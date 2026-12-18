import { Translation } from '@suite/intl';
import {
    TRON_UNLOCKS_REFRESH_INTERVAL_MS,
    formatStakingAmount,
    settleTronUnlocks,
} from '@suite-common/earn-staking';
import { ZERO_STAKING_AMOUNT } from '@suite-common/earn-staking-common';
import { selectFiatFromCryptoValue } from '@suite-common/wallet-core';
import { Table } from '@trezor/components';
import { useNow } from '@trezor/react-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TronUnstakingCardRow } from './TronUnstakingCardRow';
import { StakingPositionDetailCollapsibleCard } from '../../StakingPositionDetailCollapsibleCard';
import { useStakingPositionDetail } from '../../useStakingPositionDetail';

const HUG_CONTENT_COL_WIDTH = { width: '1%' };
const COL_WIDTHS = [{}, HUG_CONTENT_COL_WIDTH];

// Every Tron unfreeze is its own batch with its own unlock, so the card lists the batches instead
// of one timeline; a batch past its time settles into the withdrawable amount at the current minute.
export const TronUnstakingCard = () => {
    const { account, descriptor, position } = useStakingPositionDetail();

    const isTron = descriptor.networkType === 'tron';
    const nowMs = useNow(isTron ? TRON_UNLOCKS_REFRESH_INTERVAL_MS : null);

    const settled = isTron && position !== null ? settleTronUnlocks({ position, nowMs }) : null;

    const unstakingAmount = formatStakingAmount({
        amount: settled?.unstaking ?? ZERO_STAKING_AMOUNT,
        networkSymbol: account.symbol,
    });

    const fiatAmount = useSelector(state =>
        selectFiatFromCryptoValue(state, unstakingAmount, account.symbol),
    );

    if (settled === null || settled.unlocks.length === 0) {
        return null;
    }

    return (
        <StakingPositionDetailCollapsibleCard
            title={<Translation id="TR_EARN_TRON_UNSTAKING_TITLE" />}
            cryptoAmount={unstakingAmount}
            fiatAmount={fiatAmount}
            symbol={account.symbol}
            data-testid="@earn/staking-position/tron-unstaking-card"
        >
            <Table colWidths={COL_WIDTHS} typographyStyle="body-sm">
                <Table.Body>
                    {settled.unlocks.map(({ amount, availableAt }, index) => (
                        <TronUnstakingCardRow
                            key={`${availableAt}-${index}`}
                            index={index}
                            amount={formatStakingAmount({ amount, networkSymbol: account.symbol })}
                            availableAt={availableAt}
                            symbol={account.symbol}
                        />
                    ))}
                </Table.Body>
            </Table>
        </StakingPositionDetailCollapsibleCard>
    );
};
