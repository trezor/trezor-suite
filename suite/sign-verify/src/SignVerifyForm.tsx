import { type FormEventHandler, type MouseEvent, type ReactNode } from 'react';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { toReadyDevice } from '@suite-common/sign-verify';
import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { type TrezorDeviceWithState } from '@suite-common/suite-types';
import { Button, Card, Column } from '@trezor/components';

import { SignVerifyTabs } from './SignVerifyTabs';

type OutcomeParams = {
    isSignPage: boolean;
    isCompleted: boolean;
    hasFailedVerification: boolean;
};

const getOutcome = ({
    isSignPage,
    isCompleted,
    hasFailedVerification,
}: OutcomeParams): SignVerifyOutcome => {
    if (isCompleted) {
        return isSignPage ? 'signed' : 'verified';
    }

    return hasFailedVerification ? 'failed' : 'idle';
};

type SignVerifyFormProps = {
    page: SignVerifyPage;
    // Without it the open page is the only one, as when the network cannot verify.
    onPageChange?: (page: SignVerifyPage) => void;
    // Signed or verified: the fields turn read-only and offer copying.
    isCompleted: boolean;
    hasFailedVerification?: boolean;
    isSubmitting: boolean;
    // Gets the device only when it can sign or verify now.
    getSubmitHandler: (
        device: TrezorDeviceWithState | undefined,
    ) => FormEventHandler<HTMLFormElement>;
    onClear: () => void;
    children: ReactNode;
};

export const SignVerifyForm = ({
    page,
    onPageChange,
    isCompleted,
    hasFailedVerification = false,
    isSubmitting,
    getSubmitHandler,
    onClear,
    children,
}: SignVerifyFormProps) => {
    const { device, isLocked } = useDevice();

    // The same <button> becomes the submit button during the Clear click, so the click has to be
    // cancelled, otherwise the browser submits the cleared form.
    const clear = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        onClear();
    };

    return (
        <Card>
            <SignVerifyTabs
                page={page}
                outcome={getOutcome({
                    isSignPage: page === 'sign',
                    isCompleted,
                    hasFailedVerification,
                })}
                onPageChange={onPageChange}
            />
            <form onSubmit={getSubmitHandler(toReadyDevice(device))}>
                <Column gap={16} margin={{ bottom: 32 }}>
                    {children}
                </Column>
                {isCompleted ? (
                    <Button
                        type="button"
                        intent="neutral"
                        priority="secondary"
                        onClick={clear}
                        data-testid="@sign-verify/clear"
                        minWidth={200}
                    >
                        <Translation id="TR_CLEAR" />
                    </Button>
                ) : (
                    <Button
                        type="submit"
                        intent="brand"
                        isDisabled={isLocked()}
                        isLoading={isSubmitting}
                        data-testid="@sign-verify/submit"
                        minWidth={200}
                    >
                        <Translation id={page === 'sign' ? 'TR_SIGN' : 'TR_VERIFY'} />
                    </Button>
                )}
            </form>
        </Card>
    );
};
