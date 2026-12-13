import { type ReactNode, createContext } from 'react';

export type RetryableLazyContextValue = {
    onLoadFailure: () => void;
    errorFallback: ReactNode;
};

export const RetryableLazyContext = createContext<RetryableLazyContextValue | null>(null);
