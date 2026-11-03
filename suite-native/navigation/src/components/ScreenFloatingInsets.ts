import { createContext, useContext } from 'react';

type ScreenFloatingInsets = {
    top: number;
};

export const ScreenFloatingInsetsContext = createContext<ScreenFloatingInsets>({
    top: 0,
});

/**
 * Space covered by the floating header of a `Screen` that is not scrollable.
 * Such a screen has to keep it free inside its own list.
 */
export const useScreenFloatingInsets = () => useContext(ScreenFloatingInsetsContext);
