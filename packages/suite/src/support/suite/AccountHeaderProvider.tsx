import React, { createContext, useContext, useState } from 'react';

type AccountHeaderContextValue = {
    balanceSectionElement: HTMLElement | null;
    setBalanceSectionElement: (element: HTMLElement | null) => void;
};

const AccountHeaderContext = createContext<AccountHeaderContextValue | null>(null);

type AccountHeaderProviderProps = {
    balanceSectionElement?: HTMLElement | null;
    setBalanceSectionElement?: (element: HTMLElement | null) => void;
    children: React.ReactNode;
};

export const AccountHeaderProvider = ({
    balanceSectionElement: providedBalanceSectionElement,
    setBalanceSectionElement: providedSetBalanceSectionElement,
    children,
}: AccountHeaderProviderProps) => {
    const [internalElement, setInternalElement] = useState<HTMLElement | null>(null);
    const balanceSectionElement =
        providedSetBalanceSectionElement !== undefined
            ? (providedBalanceSectionElement ?? null)
            : internalElement;
    const setBalanceSectionElement = providedSetBalanceSectionElement ?? setInternalElement;

    return (
        <AccountHeaderContext.Provider value={{ balanceSectionElement, setBalanceSectionElement }}>
            {children}
        </AccountHeaderContext.Provider>
    );
};

export const useOptionalAccountHeaderContext = () => useContext(AccountHeaderContext) ?? null;

export const useAccountHeaderContext = () => {
    const ctx = useOptionalAccountHeaderContext();
    if (!ctx) throw new Error('Missing provider');

    return ctx;
};
