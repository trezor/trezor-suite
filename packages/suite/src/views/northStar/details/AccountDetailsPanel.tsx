import { type NetworkSymbol } from '@trezor/network-module-types';

import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { SidePanelFrame } from '../sidePanel/SidePanelFrame';

type AccountDetailsPanelProps = {
    multichainAccountId: MultichainAccountId;
    networkSymbol?: NetworkSymbol;
    onClose: () => void;
};

export const AccountDetailsPanel = ({ onClose }: AccountDetailsPanelProps) => (
    <SidePanelFrame title="Account details" onClose={onClose}>
        {null}
    </SidePanelFrame>
);
