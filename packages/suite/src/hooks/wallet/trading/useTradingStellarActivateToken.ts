import { useState } from 'react';

import { type CryptoId } from 'invity-api';

import { useQuery } from '@suite-common/react-query';
import { cryptoIdToNetworkAndContractAddress } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';

import { suiteQueryKeys } from '#src/constants/suite/queryKeys';

interface UseTradingStellarActivateTokenProps {
    account?: Account;
    receiveCryptoId?: CryptoId;
}

export const useTradingStellarActivateToken = ({
    account,
    receiveCryptoId,
}: UseTradingStellarActivateTokenProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const { data: inactiveTokens, refetch } = useQuery({
        ...suiteQueryKeys.inactiveTokens(account),
        enabled: account?.symbol === 'xlm',
        initialData: [],
    });

    const { network: selectedAssetNetwork, contractAddress: selectedAssetContractAddress } =
        cryptoIdToNetworkAndContractAddress(receiveCryptoId);

    const inactiveToken =
        selectedAssetNetwork?.networkType === 'stellar'
            ? inactiveTokens?.find(token => token.contract === selectedAssetContractAddress)
            : undefined;

    const onModalOpen = () => setIsModalOpen(true);

    const onModalClose = () => {
        setIsModalOpen(false);
        refetch();
    };

    return {
        inactiveToken,
        modal: {
            isOpen: isModalOpen,
            onOpen: onModalOpen,
            onClose: onModalClose,
        },
    };
};
