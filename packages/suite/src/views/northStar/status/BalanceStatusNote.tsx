import { Translation } from '@suite/intl';
import { Column, Row, Spinner, Text } from '@trezor/components';

import { type WalletStatus } from './walletStatus';

type BalanceStatusNoteProps = {
    status: Pick<WalletStatus, 'isDiscoveryRunning' | 'hasMissingRates'>;
};

/**
 * What a total leaves unsaid: that accounts are still arriving, so it is not final, and that
 * holdings without a price are not in it. Nothing shows when the total is complete.
 */
export const BalanceStatusNote = ({ status }: BalanceStatusNoteProps) => {
    if (!status.isDiscoveryRunning && !status.hasMissingRates) {
        return null;
    }

    return (
        <Column gap={4} alignItems="flex-start" data-testid="@north-star/balance-note">
            {status.isDiscoveryRunning && (
                <div role="status" data-testid="@north-star/balance-note/loading">
                    <Row gap={8}>
                        <Spinner size={16} />
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            <Translation id="TR_NS_STATUS_LOADING_ACCOUNTS" />
                        </Text>
                    </Row>
                </div>
            )}
            {status.hasMissingRates && (
                <Text
                    typographyStyle="body-sm"
                    color="contentSecondary"
                    data-testid="@north-star/balance-note/unpriced"
                >
                    <Translation id="TR_NS_STATUS_UNPRICED_TOTAL" />
                </Text>
            )}
        </Column>
    );
};
