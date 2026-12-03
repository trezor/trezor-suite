import { type FormEventHandler, type MouseEvent, type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsDeviceOrUiLocked } from '@suite/locks';
import { type SignVerifyOutcome, type SignVerifyPage } from '@suite-common/sign-verify';
import { Button, Column, Row } from '@trezor/components';

import { OutcomeBadge } from './OutcomeBadge';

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
    // Signed or verified: the fields turn read-only and offer copying.
    isCompleted: boolean;
    hasFailedVerification?: boolean;
    isSubmitting: boolean;
    isDeviceReady: boolean;
    onSubmit: FormEventHandler<HTMLFormElement>;
    onClear: () => void;
    children: ReactNode;
};

export const SignVerifyForm = ({
    page,
    isCompleted,
    hasFailedVerification = false,
    isSubmitting,
    isDeviceReady,
    onSubmit,
    onClear,
    children,
}: SignVerifyFormProps) => {
    const isLocked = useSelector(selectIsDeviceOrUiLocked);
    const outcome = getOutcome({ isSignPage: page === 'sign', isCompleted, hasFailedVerification });

    // The same <button> becomes the submit button during the Clear click, so the click has to be
    // cancelled, otherwise the browser submits the cleared form.
    const clear = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        onClear();
    };

    return (
        <>
            {outcome !== 'idle' && (
                <Row justifyContent="flex-end" margin={{ bottom: 16 }}>
                    <OutcomeBadge outcome={outcome} />
                </Row>
            )}
            <form onSubmit={onSubmit}>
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
                        isDisabled={isLocked || !isDeviceReady}
                        isLoading={isSubmitting}
                        data-testid="@sign-verify/submit"
                        minWidth={200}
                    >
                        <Translation id={page === 'sign' ? 'TR_SIGN' : 'TR_VERIFY'} />
                    </Button>
                )}
            </form>
        </>
    );
};
