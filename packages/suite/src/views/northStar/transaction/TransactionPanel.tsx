import { type AccountKey } from '@suite-common/wallet-types';

import { SidePanelFrame } from '../sidePanel/SidePanelFrame';

type TransactionPanelProps = {
    accountKey: AccountKey;
    txid: string;
    onClose: () => void;
};

export const TransactionPanel = ({ onClose }: TransactionPanelProps) => (
    <SidePanelFrame title="Transaction" onClose={onClose}>
        {null}
    </SidePanelFrame>
);
