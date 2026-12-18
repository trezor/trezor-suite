import { useState } from 'react';

import { String, type TypeError, createType, err, minLength, object, ok } from '@evolu/common';
import { useForm, useStore } from '@tanstack/react-form';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import {
    clearFieldError,
    evoluFormOptions,
    renderFieldTypeError,
    submitMeta,
} from './evoluValidation';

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

const nameErrorRenderers = {
    MinLength1: () => 'name required',
};

const codeErrorRenderers = {
    MinLength1: () => 'code required',
    Code: (error: CodeError) => `code invalid: ${error.reason}`,
};

type TestHarnessProps = {
    mode?: 'blur' | 'submit';
    onSubmit: (
        value: TestOutput,
        setSignature: (signature: string) => void,
    ) => Promise<'ok' | 'failed'> | 'ok' | 'failed';
};

const TestHarness = ({ mode = 'blur', onSubmit }: TestHarnessProps) => {
    const [outcome, setOutcome] = useState<'idle' | 'completed' | 'failed'>('idle');

    const form = useForm({
        defaultValues: { name: '', code: '', signature: '' },
        ...evoluFormOptions(testSchema, { mode }),
        listeners: {
            onChange: () => {
                if (outcome === 'failed') {
                    setOutcome('idle');
                }
            },
        },
        onSubmit: async ({ value, formApi }) => {
            const parsed = testSchema.fromUnknown(value, { errors: 'all' });

            if (!parsed.ok) return;

            const result = await onSubmit(parsed.value, signature =>
                formApi.setFieldValue('signature', signature),
            );

            setOutcome(result === 'ok' ? 'completed' : 'failed');
        },
    });

    const isSubmitted = useStore(form.store, state => state.submissionAttempts > 0);

    return (
        <form
            onSubmit={event => {
                event.preventDefault();
                void form.handleSubmit();
            }}
        >
            <div data-testid="outcome">{outcome}</div>
            <form.Field name="name">
                {field => (
                    <div>
                        <input
                            aria-label="name"
                            value={field.state.value}
                            onChange={event => field.handleChange(event.target.value)}
                            onBlur={field.handleBlur}
                        />
                        <span data-testid="name-error">
                            {renderFieldTypeError(field.state.meta.errors[0], nameErrorRenderers)}
                        </span>
                    </div>
                )}
            </form.Field>
            <form.Field name="code">
                {field => (
                    <div>
                        <input
                            aria-label="code"
                            value={field.state.value}
                            onChange={event => {
                                const next = event.target.value;
                                field.handleChange(next);
                                if (next !== '') {
                                    void field.validate('submit');
                                } else if (!isSubmitted) {
                                    clearFieldError(field);
                                }
                            }}
                            onBlur={field.handleBlur}
                        />
                        <span data-testid="code-error">
                            {renderFieldTypeError(field.state.meta.errors[0], codeErrorRenderers)}
                        </span>
                        <span data-testid="code-error-type">
                            {field.state.meta.errors[0]?.type ?? ''}
                        </span>
                    </div>
                )}
            </form.Field>
            <form.Field name="signature">
                {field => <div data-testid="signature">{field.state.value}</div>}
            </form.Field>
            <button type="submit">Submit</button>
            <button
                type="button"
                onClick={() => {
                    form.reset();
                    setOutcome('idle');
                }}
            >
                Clear
            </button>
        </form>
    );
};

describe('evoluValidation with native TanStack Form', () => {
    it('reports only the blurred field before submit, then every invalid field on submit', async () => {
        const submitted: TestOutput[] = [];
        render(
            <TestHarness
                mode="blur"
                onSubmit={value => {
                    submitted.push(value);

                    return 'ok';
                }}
            />,
        );

        fireEvent.blur(screen.getByLabelText('name'));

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

    it('supports live validation while typing and clearing when emptied before submit', async () => {
        render(<TestHarness mode="blur" onSubmit={() => 'ok'} />);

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

        // Blurring another field does not re-report code after it was emptied back to default.
        fireEvent.blur(screen.getByLabelText('name'));

        await waitFor(() => {
            expect(screen.getByTestId('name-error').textContent).toBe('name required');
        });
        expect(screen.getByTestId('code-error').textContent).toBe('');
    });

    it('passes branded output to onSubmit, completes, and resets cleanly', async () => {
        const submitted: TestOutput[] = [];
        render(
            <TestHarness
                mode="submit"
                onSubmit={(value, setSignature) => {
                    submitted.push(value);
                    setSignature('sig-123');

                    return 'ok';
                }}
            />,
        );

        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ada' } });
        fireEvent.change(screen.getByLabelText('code'), { target: { value: '42' } });
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('outcome').textContent).toBe('completed');
        });
        expect(submitted).toEqual([{ name: 'Ada', code: '42', signature: '' }]);
        expect(screen.getByTestId('signature').textContent).toBe('sig-123');

        fireEvent.click(screen.getByText('Clear'));

        await waitFor(() => {
            expect(screen.getByTestId('outcome').textContent).toBe('idle');
            expect(screen.getByTestId('signature').textContent).toBe('');
        });
    });

    it('clears a failed submit outcome when any field is edited', async () => {
        render(<TestHarness mode="submit" onSubmit={() => 'failed'} />);

        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Ada' } });
        fireEvent.change(screen.getByLabelText('code'), { target: { value: '42' } });
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(screen.getByTestId('outcome').textContent).toBe('failed');
        });

        fireEvent.change(screen.getByLabelText('name'), { target: { value: 'Grace' } });

        await waitFor(() => {
            expect(screen.getByTestId('outcome').textContent).toBe('idle');
        });
    });

    it('forwards dynamic submitMeta to handleSubmit', async () => {
        const receivedMeta: string[] = [];

        const MetaHarness = () => {
            const form = useForm({
                defaultValues: { name: 'Ada' },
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
        const submitted: (typeof refinedSchema.Output)[] = [];

        const RefinedHarness = () => {
            const form = useForm({
                defaultValues: { name: 'same', code: 'same' },
                ...evoluFormOptions(refinedSchema, { mode: 'submit' }),
                onSubmit: ({ value }) => {
                    const parsed = refinedSchema.fromUnknown(value, { errors: 'all' });
                    if (parsed.ok) {
                        submitted.push(parsed.value);
                    }
                },
            });

            return (
                <form
                    onSubmit={event => {
                        event.preventDefault();
                        void form.handleSubmit();
                    }}
                >
                    <button type="submit">Submit</button>
                </form>
            );
        };

        render(<RefinedHarness />);
        fireEvent.click(screen.getByText('Submit'));

        await waitFor(() => {
            expect(submitted).toHaveLength(0);
        });
    });
});
