import { useEffect, useState } from 'react';

import { Translation } from '@suite/intl';
import { Button, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { isMacOs, isWeb } from '@trezor/env-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { LockScreen } from '#src/components/suite/LockScreen/LockScreen';
import { useBioAuthDesktopApi } from '#src/hooks/suite/useBioAuthDesktopApi';

export const getLockedTextId = () => {
    if (isWeb()) return 'TR_BIO_AUTH_LOCKED_TEXT_WEB';

    return isMacOs() ? 'TR_BIO_AUTH_LOCKED_TEXT_MAC' : 'TR_BIO_AUTH_LOCKED_TEXT_WIN';
};

type BioAuthOverlayProps = {
    isBioAuthAvailable: boolean;
    onPrimaryButtonClick: () => void;
};

const BioAuthOverlay = ({ isBioAuthAvailable, onPrimaryButtonClick }: BioAuthOverlayProps) => (
    <LockScreen
        heading={<Translation id="TR_BIO_AUTH_LOCKED_HEADING" />}
        description={<Translation id={getLockedTextId()} />}
    >
        <Tooltip
            width="100%"
            isActive={!isBioAuthAvailable}
            content={<Translation id="TR_BIO_AUTH_NOT_AVAILABLE_TOOLTIP_CONTENT" />}
        >
            <Button
                isDisabled={!isBioAuthAvailable}
                width="100%"
                intent="brand"
                onClick={() => onPrimaryButtonClick()}
            >
                <Translation id="TR_BIO_AUTH_UNLOCK" />
            </Button>
        </Tooltip>
    </LockScreen>
);

type BioAuthGuardProps = { children: React.ReactNode };

export const BioAuthGuard = ({ children }: BioAuthGuardProps) => {
    const [isWindowFocused, setIsWindowFocused] = useState(true);

    const {
        isBioAuthAvailable,
        isBioAuthEnabled,
        isBioAuthValidationRequired,
        requestBioAuthValidation,
        isCallInProgress,
        cancelled,
    } = useBioAuthDesktopApi();

    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (!isBioAuthEnabled) return;

        const handleBlur = () => {
            setIsWindowFocused(false);
        };

        const handleFocus = () => {
            setIsWindowFocused(true);
        };

        window.addEventListener('blur', handleBlur);
        window.addEventListener('focus', handleFocus);

        return () => {
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('focus', handleFocus);
        };
    }, [dispatch, isBioAuthEnabled]);

    useEffect(() => {
        if (!isBioAuthEnabled) return;
        if (!isBioAuthAvailable) return;
        if (!isBioAuthValidationRequired) return;
        if (!isWindowFocused) return;
        if (isCallInProgress) return;
        if (cancelled) return;

        requestBioAuthValidation();
    }, [
        isBioAuthAvailable,
        isBioAuthEnabled,
        isBioAuthValidationRequired,
        isWindowFocused,
        isCallInProgress,
        cancelled,
        requestBioAuthValidation,
    ]);

    return isBioAuthEnabled && isBioAuthValidationRequired ? (
        <BioAuthOverlay
            isBioAuthAvailable={isBioAuthAvailable}
            onPrimaryButtonClick={requestBioAuthValidation}
        />
    ) : (
        children
    );
};
