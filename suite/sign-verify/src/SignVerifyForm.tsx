import { type MouseEvent, type ReactNode } from 'react';
import { FormProvider, type UseFormReturn } from 'react-hook-form';

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Button, Card, Column } from '@trezor/components';

import { SignVerifyTabs } from './SignVerifyTabs';
import { type SignVerifyValues, VERIFICATION_FAILED } from './SignVerifyValues';
import { type SignVerifyOutcome, type SignVerifyPage } from './types';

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
    onPageChange?: (page: SignVerifyPage) => void;
    form: UseFormReturn<SignVerifyValues>;
    submit: (values: SignVerifyValues, device: TrezorDevice | undefined) => Promise<void>;
    children: ReactNode;
};

export const SignVerifyForm = ({
    page,
    onPageChange,
    form,
    submit,
    children,
}: SignVerifyFormProps) => {
    const { device, isLocked } = useDevice();

    const { isSubmitSuccessful, isSubmitting, errors } = form.formState;

    // The same <button> becomes the submit button during the Clear click, so the click has to be
    // cancelled, otherwise the browser submits the cleared form.
    const clear = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        form.reset();
    };

    // A failed verification comes with no Clear button, editing the values is the way out. The
    // form's change event covers the text fields; the Hex switch in SignVerifyMessage clears it
    // itself.
    const leaveFailedVerification = () => form.clearErrors('root');

    return (
        <FormProvider {...form}>
            <Card>
                <SignVerifyTabs
                    page={page}
                    outcome={getOutcome({
                        isSignPage: page === 'sign',
                        isCompleted: isSubmitSuccessful,
                        hasFailedVerification: errors.root?.type === VERIFICATION_FAILED,
                    })}
                    onPageChange={onPageChange}
                />
                <form
                    onSubmit={form.handleSubmit(values => submit(values, device))}
                    onChange={leaveFailedVerification}
                >
                    <Column gap={16} margin={{ bottom: 32 }}>
                        {children}
                    </Column>
                    {isSubmitSuccessful ? (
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
        </FormProvider>
    );
};
