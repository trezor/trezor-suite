import { type FormEvent, type MouseEvent, type ReactNode } from 'react';

import { useStore } from '@tanstack/react-form';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Button, Card, Column } from '@trezor/components';

import { SignVerifyTabs } from './SignVerifyTabs';
import { SignVerifySubmitError, VERIFICATION_FAILED } from './signVerifyErrors';
import { useFormContext } from './signVerifyFormContexts';
import { selectHasFailedVerification, selectIsCompleted } from './signVerifyFormState';
import { type SignVerifyOutcome, type SignVerifyPage } from './types';

/** Passed to the network's submit, which talks to the device. */
export type SignVerifySubmitMeta = {
    device: TrezorDevice | undefined;
};

type SignVerifyFormProps = {
    page: SignVerifyPage;
    // Without it the open page is the only one, as when the network cannot verify.
    onPageChange?: (page: SignVerifyPage) => void;
    children: ReactNode;
};

export const SignVerifyForm = ({ page, onPageChange, children }: SignVerifyFormProps) => {
    const form = useFormContext();
    const { device, isLocked } = useDevice();

    const isCompleted = useStore(form.store, selectIsCompleted);
    const hasFailedVerification = useStore(form.store, selectHasFailedVerification);
    const isSubmitting = useStore(form.store, state => state.isSubmitting);

    const getOutcome = (): SignVerifyOutcome => {
        if (isCompleted) {
            return page === 'sign' ? 'signed' : 'verified';
        }

        return hasFailedVerification ? 'failed' : 'idle';
    };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        try {
            await form.handleSubmit({ device } satisfies SignVerifySubmitMeta);
        } catch (error) {
            if (!(error instanceof SignVerifySubmitError)) {
                throw error;
            }
            // Cancelling on the device leaves the form as it was: nothing failed to verify. The
            // server error is dropped by the form on the next edit.
            if (page === 'verify' && error.type !== 'DeviceCancelled') {
                form.setErrorMap({ onServer: VERIFICATION_FAILED });
            }
        }
    };

    // The same <button> becomes the submit button during the Clear click, so the click has to be
    // cancelled, otherwise the browser submits the cleared form.
    const clear = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        form.reset();
    };

    return (
        <Card>
            <SignVerifyTabs page={page} outcome={getOutcome()} onPageChange={onPageChange} />
            <form onSubmit={submit}>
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
