import { type ReactNode, useId } from 'react';

import { SideActionHostNameContext, useSideBarEdge } from './sideBarContexts';

type SideActionProviderProps = {
    children: ReactNode;
};

export const SideActionProvider = ({ children }: SideActionProviderProps) => {
    const edge = useSideBarEdge();
    const hostName = useId();

    return (
        <SideActionHostNameContext.Provider value={edge ? hostName : undefined}>
            {children}
        </SideActionHostNameContext.Provider>
    );
};
