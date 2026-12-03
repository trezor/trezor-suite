import { type ReactNode } from 'react';

import { ReceiveContext, useReceiveContextState } from './receiveContext';

type ReceiveContextProviderProps = {
    children: ReactNode;
    onOpenDestinationTagGuide: () => void;
};

export const ReceiveContextProvider = ({
    children,
    onOpenDestinationTagGuide,
}: ReceiveContextProviderProps) => {
    const receiveContext = useReceiveContextState({ onOpenDestinationTagGuide });

    return <ReceiveContext.Provider value={receiveContext}>{children}</ReceiveContext.Provider>;
};
