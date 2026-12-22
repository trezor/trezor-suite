import { createContext, useContext } from 'react';

import { type SideBarLayout } from '../../utils/sideBarLayout';

export type SideBarEdge = 'left' | 'right';

export const SideBarEdgeContext = createContext<SideBarEdge | undefined>(undefined);
export const SideBarLayoutContext = createContext<SideBarLayout | undefined>(undefined);
export const IsSideTabBarVisibleContext = createContext(false);
export const SideActionHostNameContext = createContext<string | undefined>(undefined);
export const IsInSideActionGroupContext = createContext(false);

export const useSideBarEdge = () => useContext(SideBarEdgeContext);

// Keep screen structure stable on Duo while a banner temporarily moves actions inline.
export const useHasSideBarLayout = () => !!useContext(SideBarLayoutContext);
