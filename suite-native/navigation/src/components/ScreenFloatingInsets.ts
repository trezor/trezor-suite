import { createContext, useContext } from 'react';

type ScreenFloatingInsets = {
    top: number;
    bottom: number;
};

export const ScreenFloatingInsetsContext = createContext<ScreenFloatingInsets>({
    top: 0,
    bottom: 0,
});

/**
 * Space covered by the floating header and footer of a `Screen` that is not scrollable.
 * Such a screen has to keep it free inside its own list.
 */
export const useScreenFloatingInsets = () => useContext(ScreenFloatingInsetsContext);
