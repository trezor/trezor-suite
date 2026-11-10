import { type ReactNode } from 'react';

import { atom } from 'jotai';

import { type ButtonColorProps, type PictogramVariant } from '@suite-native/atoms';
import { type IconName } from '@suite-native/icons';
import { type NativeSpacing } from '@trezor/theme';

export type AlertType =
    | 'autoEject'
    | 'bluetoothAdapter'
    | 'bluetoothPairing'
    | 'connectDevice'
    | 'deviceError'
    | 'earnTransactionNotConfirmed';

export type Alert = {
    title?: ReactNode;
    type?: AlertType;
    textAlign?: 'left' | 'center';
    description?: ReactNode;
    icon?: IconName;
    customIcon?: ReactNode;
    pictogramVariant?: PictogramVariant;
    primaryButtonTitle: ReactNode;
    primaryButtonIconLeft?: IconName;
    primaryButtonIconRight?: IconName;
    primaryButtonColorProps?: ButtonColorProps;
    onPressPrimaryButton?: () => void;
    secondaryButtonTitle?: ReactNode;
    secondaryButtonColorProps?: ButtonColorProps;
    onPressSecondaryButton?: () => void;
    appendix?: ReactNode;
    testID?: string;
    titleSpacing?: NativeSpacing;
    isClosableByOutsidePress?: boolean;
};

export const alertAtom = atom<Alert | null>(null);

export const showAlertAtom = atom(
    null,
    (get, set, alert: Alert, options?: { onlyIfIdle: boolean }) => {
        if (options?.onlyIfIdle && get(alertAtom)) return;

        set(alertAtom, alert);
    },
);
export const hideAlertAtom = atom(null, (get, set, target?: AlertType | Alert) => {
    const current = get(alertAtom);

    if (!current) return;

    const shouldHide =
        !target || (typeof target === 'string' ? current.type === target : current === target);

    if (shouldHide) {
        set(alertAtom, null);
    }
});
