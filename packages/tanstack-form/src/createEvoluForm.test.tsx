import { String, type TypeError, createType, err, minLength, object, ok } from '@evolu/common';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { EvoluField } from './EvoluField';
import { type EvoluFormMode, createEvoluForm, submitMeta } from './createEvoluForm';

type CodeError = TypeError<'Code'> & {
    readonly reason: 'NotDigits';
};

const Code = createType(
    'Code',
    minLength(1)(String),
    value =>
        /^\d+$/.test(value) ? ok(value) : err<CodeError>({ type: 'Code', reason: 'NotDigits' }),
    () => 'The code must contain only digits.',
);

const testSchema = object({
    name: minLength(1)(String),
    code: Code,
    signature: String,
});

type TestOutput = typeof testSchema.Output;

const testForm = createEvoluForm(testSchema, {
    name: { MinLength1: () => 'name required' },
    code: {
        MinLength1: () => 'code required',
        Code: error => `code invalid: ${error.reason}`,
    },
    signature: {},
});

type SubmitError = { readonly type: 'DeviceCancelled' | 'VerifyFailed' };

type TestHarnessProps = {
    mode?: EvoluFormMode;
    onSubmit: (
        value: TestOutput,
        setFieldValue: (name: 'signature', value: string) => void,
    ) => Promise<SubmitError | void> | SubmitError | void;
};

const TestHarness = ({ mode = 'blur', onSubmit }: TestHarnessProps) => {
    const form = testForm.useForm({
        defaultValues: { name: '', code: '', signature: '' },
        mode,
        onSubmit: ({ value, setFieldValue }) => onSubmit(value, setFieldValue),
    });

    return (
        <form onSubmit={form.handleFormSubmit}>
            <div data-testid="completed">{form.isSubmitSuccessful ? 'true' : 'false'}</div>
            <div data-testid="submit-error">{form.submitError?.type ?? ''}</div>
            <EvoluField form={form} name="name">
                {field => (
                    <div>
                        <input
                            aria-label="name"
                            value={field.value}
                            onChange={event => field.onChange(event.target.value)}
                            onBlur={field.onBlur}
                        />
                        <span data-testid="name-error">{field.renderError()}</span>
                    </div>
                )}
            </EvoluField>
            <EvoluField form={form} name="code">
                {field => (
                    <div>
                        <input
                            aria-label="code"
                            value={field.value}
                            onChange={event => {
                                const next = event.target.value;
                                field.onChange(next);
                                if (next !== '') {
                                    field.validate();
                                } else if (!form.isSubmitted) {
                                    field.clearError();
                                }
                            }}
                            onBlur={field.onBlur}
                        />
                        <span data-testid="code-error">{field.renderError()}</span>
                        <span data-testid="code-error-type">{field.error?.type ?? ''}</span>
                    </div>
                )}
            </EvoluField>
            <EvoluField form={form} name="signature">
                {field => <div data-testid="signature">{field.value}</div>}
            </EvoluField>
            <button type="submit">Submit</button>
            <button type="button" onClick={form.reset}>
                Clear
            </button>
        </form>
    );
};

describe(createEvoluForm.name, () => {
    it('reports every invalid field on submit even after one field already failed on blur', async () => {
        const submitted: TestOutput[] = [];
        render(
            <TestHarness
                mode="blur"
                onSubmit={value => {
                    submitted.push(value);
                }}
            />,
        );

        const nameInput = screen.getByLabelText('name');
        fireEvent.blur(nameInput);

        await waitFor(() => {
            expect(screen.getByTestId('name-error').textContent).toBe('name required');
        });
        expect(screen.getByTestId('code-error').textContent).toBe('');

        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('code-error').textContent).toBe('code required');
        });
        expect(submitted).toHaveLength(0);
    });

    it('supports immediate validation while typing and clearing when emptied before submit', async () => {
        render(<TestHarness mode="blur" onSubmit={() => undefined} />);

        const codeInput = screen.getByLabelText('code');
        fireEvent.change(codeInput, { target: { value: 'abc' } });

        await waitFor(() => {
            expect(screen.getByTestId('code-error').textContent).toBe('code invalid: NotDigits');
            expect(screen.getByTestId('code-error-type').textContent).toBe('Code');
        });

        fireEvent.change(codeInput, { target: { value: '' } });

        await waitFor(() => {
            expect(screen.getByTestId('code-error').textContent).toBe('');
        });
    });

    it('passes validated output to onSubmit, marks completed, and resets cleanly', async () => {
        const submitted: TestOutput[] = [];
        render(
            <TestHarness
                mode="submit"
                onSubmit={(value, setFieldValue) => {
                    submitted.push(value);
                    setFieldValue('signature', 'sig-123');
                }}
            />,
        );

        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ada' } });
        fireEvent.change(screen.getByLabelText('code'), { target: { value: '42' } });
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('completed').textContent).toBe('true');
        });
        expect(submitted).toEqual([{ name: 'Ada', code: '42', signature: '' }]);
        expect(screen.getByTestId('signature').textContent).toBe('sig-123');

        fireEvent.click(screen.getByText('Clear'));

        await waitFor(() => {
            expect(screen.getByTestId('completed').textContent).toBe('false');
            expect(screen.getByTestId('signature').textContent).toBe('');
        });
    });

    it('records a typed submit error without marking completed and clears it when editing', async () => {
        render(<TestHarness mode="submit" onSubmit={() => ({ type: 'VerifyFailed' })} />);

        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ada' } });
        fireEvent.change(screen.getByLabelText('code'), { target: { value: '42' } });
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('submit-error').textContent).toBe('VerifyFailed');
        });
        expect(screen.getByTestId('completed').textContent).toBe('false');

        // Editing any field clears the submit error and keeps completed false.
        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Grace' } });

        await waitFor(() => {
            expect(screen.getByTestId('submit-error').textContent).toBe('');
        });
        expect(screen.getByTestId('completed').textContent).toBe('false');
    });

    it('forwards dynamic submit meta to handleSubmit', async () => {
        const receivedMeta: string[] = [];

        const MetaHarness = () => {
            const form = testForm.useForm({
                defaultValues: { name: 'Ada', code: '42', signature: '' },
                onSubmitMeta: submitMeta<string>(),
                onSubmit: ({ meta }) => {
                    if (meta !== undefined) {
                        receivedMeta.push(meta);
                    }
                },
            });

            return (
                <button type="button" onClick={() => void form.handleSubmit('device-token')}>
                    Trigger
                </button>
            );
        };

        render(<MetaHarness />);
        fireEvent.click(screen.getByText('Trigger'));

        await waitFor(() => {
            expect(receivedMeta).toEqual(['device-token']);
        });
    });

    it('blocks submit when a whole-object refinement fails even if all fields are valid', async () => {
        const refinedSchema = createType(
            'SameNameAndCode',
            object({ name: minLength(1)(String), code: minLength(1)(String) }),
            value =>
                value.name !== value.code
                    ? ok(value)
                    : err({ type: 'SameNameAndCode' as const, value }),
            () => 'Name and code must differ.',
        );
        const refinedForm = createEvoluForm(refinedSchema, {
            name: { MinLength1: () => 'name required' },
            code: { MinLength1: () => 'code required' },
        });
        const submitted: (typeof refinedSchema.Output)[] = [];

        const RefinedHarness = () => {
            const form = refinedForm.useForm({
                defaultValues: { name: 'same', code: 'same' },
                onSubmit: ({ value }) => {
                    submitted.push(value);
                },
            });

            return (
                <form onSubmit={form.handleFormSubmit}>
                    <div data-testid="completed">{form.isSubmitSuccessful ? 'true' : 'false'}</div>
                    <EvoluField form={form} name="name">
                        {field => (
                            <input
                                aria-label="name"
                                value={field.value}
                                onChange={e => field.onChange(e.target.value)}
                            />
                        )}
                    </EvoluField>
                    <EvoluField form={form} name="code">
                        {field => (
                            <input
                                aria-label="code"
                                value={field.value}
                                onChange={e => field.onChange(e.target.value)}
                            />
                        )}
                    </EvoluField>
                    <button type="submit">Submit</button>
                </form>
            );
        };

        render(<RefinedHarness />);
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('completed').textContent).toBe('false');
        });
        expect(submitted).toHaveLength(0);
    });
});
