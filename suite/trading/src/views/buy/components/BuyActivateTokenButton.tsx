import { useState } from 'react';

import { Translation } from '@suite/intl';
import { type Account, type StellarTokenInfo } from '@suite-common/wallet-types';
import { Button } from '@trezor/components';
import { StellarManageTokenModal } from '@trezor/network-stellar-suite';

type BuyActivateTokenButtonProps = {
    account: Account;
    token: StellarTokenInfo;
    onModalClose: () => void;
};

// TODO: Activate the token through the Stellar network module (#36416).
export const BuyActivateTokenButton = ({
    account,
    token,
    onModalClose,
}: BuyActivateTokenButtonProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const closeModal = () => {
        setIsModalOpen(false);
        onModalClose();
    };

    return (
        <>
            <Button onClick={() => setIsModalOpen(true)} intent="brand" size="large" width="100%">
                <Translation id="TR_ACTIVATE_TOKEN" values={{ token: token.symbol }} />
            </Button>
            {isModalOpen && (
                <StellarManageTokenModal
                    mode="activate"
                    account={account}
                    symbol={account.symbol}
                    contractAddress={token.contract}
                    onCancel={closeModal}
                />
            )}
        </>
    );
};
