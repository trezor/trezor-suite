import { createContext, useContext, useState } from 'react';

import { throwError } from '@trezor/utils';

type ReceiveModal = 'accountModal' | 'customAddressModal' | 'utxoAddressModal';

type UseReceiveContextStateParams = {
    onOpenDestinationTagGuide: () => void;
};

export const useReceiveContextState = ({
    onOpenDestinationTagGuide,
}: UseReceiveContextStateParams) => {
    const [activeModal, setActiveModal] = useState<ReceiveModal>();

    const open = (id: ReceiveModal) => {
        setActiveModal(id);
    };

    const close = () => {
        setActiveModal(undefined);
    };

    return { activeModal, open, close, openDestinationTagGuide: onOpenDestinationTagGuide };
};

type ReceiveContextValue = ReturnType<typeof useReceiveContextState>;

export const ReceiveContext = createContext<ReceiveContextValue | undefined>(undefined);

export const useReceiveContext = () =>
    useContext(ReceiveContext) ??
    throwError('useReceiveContext must be used within a ReceiveContextProvider');
