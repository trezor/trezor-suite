import { Translation } from '@suite/intl';
import { type AccountKey } from '@suite-common/wallet-types';
import { Paragraph } from '@trezor/components';

import { TransactionPanelBody } from './TransactionPanelBody';
import { useTransactionPanelData } from './useTransactionPanelData';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';

type TransactionPanelProps = {
    accountKey: AccountKey;
    txid: string;
    onClose: () => void;
};

/** Transaction details in the side panel, next to the list the transaction was opened from. */
export const TransactionPanel = ({ accountKey, txid, onClose }: TransactionPanelProps) => {
    const data = useTransactionPanelData({ accountKey, txid });

    return (
        <SidePanelFrame
            title={<Translation id="TR_NS_TX_DETAILS" />}
            onClose={onClose}
            data-testid="@north-star/transaction-panel"
        >
            {data === null ? (
                <Paragraph typographyStyle="body-md" color="contentSecondary">
                    <Translation id="TR_NS_TX_NOT_FOUND" />
                </Paragraph>
            ) : (
                <TransactionPanelBody
                    transaction={data.transaction}
                    account={data.account}
                    network={data.network}
                    canSpeedUp={data.canSpeedUp}
                    canCancel={data.canCancel}
                />
            )}
        </SidePanelFrame>
    );
};
