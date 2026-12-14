import { type ReactNode, createContext, useCallback, useContext, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { useBottomSheetModal as useBottomSheetModalContext } from '@gorhom/bottom-sheet';

import { type DeviceRootState, selectIsPortfolioTrackerDevice } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useBottomSheetModal } from '@suite-native/atoms';
import { throwError } from '@trezor/utils';

import { PortfolioTrackerEarnBottomSheet } from './PortfolioTrackerEarnBottomSheet';

type EarnPortfolioTrackerGuardContextValue = {
    isPortfolioTrackerDevice: boolean;
    openPortfolioTrackerSheet: () => void;
    closePortfolioTrackerSheet: () => void;
};

const EarnPortfolioTrackerGuardContext =
    createContext<EarnPortfolioTrackerGuardContextValue | null>(null);

type EarnPortfolioTrackerGuardProps = {
    deviceKey: DeviceKey | undefined;
    children: ReactNode;
};

export const EarnPortfolioTrackerGuard = ({
    deviceKey,
    children,
}: EarnPortfolioTrackerGuardProps) => {
    const isPortfolioTrackerDevice = useSelector((state: DeviceRootState) =>
        selectIsPortfolioTrackerDevice(state, deviceKey),
    );
    const {
        bottomSheetRef: portfolioTrackerSheetRef,
        openModal,
        closeModal: closePortfolioTrackerSheet,
    } = useBottomSheetModal();
    const { dismissAll } = useBottomSheetModalContext();

    const openPortfolioTrackerSheet = useCallback(() => {
        dismissAll();
        openModal();
    }, [dismissAll, openModal]);

    const value = useMemo(
        (): EarnPortfolioTrackerGuardContextValue => ({
            isPortfolioTrackerDevice,
            openPortfolioTrackerSheet,
            closePortfolioTrackerSheet,
        }),
        [closePortfolioTrackerSheet, isPortfolioTrackerDevice, openPortfolioTrackerSheet],
    );

    return (
        <EarnPortfolioTrackerGuardContext.Provider value={value}>
            {children}
            <PortfolioTrackerEarnBottomSheet
                bottomSheetRef={portfolioTrackerSheetRef}
                onClose={closePortfolioTrackerSheet}
            />
        </EarnPortfolioTrackerGuardContext.Provider>
    );
};

export const useEarnPortfolioTrackerGuard = (): EarnPortfolioTrackerGuardContextValue =>
    useContext(EarnPortfolioTrackerGuardContext) ??
    throwError('useEarnPortfolioTrackerGuard must be used within EarnPortfolioTrackerGuard');
