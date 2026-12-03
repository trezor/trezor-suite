import { type InferErrors, type InferShapeErrors, withChecks, z } from './index';

type Address = string & { readonly brand: 'Address' };

// `never` is assignable to every type, so outputs are compared exactly.
type Equals<TActual, TExpected> =
    (<T>() => T extends TActual ? 1 : 2) extends <T>() => T extends TExpected ? 1 : 2
        ? true
        : false;

declare const isAddress: (value: string) => value is Address;
declare const anyError: Errors;
declare const anyShapeError: ShapeErrors;

const isFilled = (value: string) => value !== '';

const addressSchema = withChecks(z.string(), { required: isFilled, invalidAddress: isAddress });
const textSchema = withChecks(z.string(), { required: isFilled });

type Errors = InferErrors<typeof addressSchema>;
type ShapeErrors = InferShapeErrors<{ address: typeof addressSchema; text: typeof textSchema }>;

const required: Errors = 'required';
const invalidAddress: Errors = 'invalidAddress';
const noWiderThanChecks: 'required' | 'invalidAddress' = anyError;

// @ts-expect-error The errors are only the codes of the checks.
const unknownError: Errors = 'tooLong';

const shapeError: 'required' | 'invalidAddress' = anyShapeError;

// @ts-expect-error The shape's errors are only the codes of its fields' checks.
const unknownShapeError: ShapeErrors = 'tooLong';

const getMessage = (error: Errors): string => {
    switch (error) {
        case 'required':
            return 'Required';
        case 'invalidAddress':
            return 'Invalid address';
    }
};

// @ts-expect-error A switch missing a code is not exhaustive.
const getIncompleteMessage = (error: Errors): string => {
    switch (error) {
        case 'required':
            return 'Required';
    }
};

const narrowed: Address = addressSchema.parse('');
const unnarrowed: string = textSchema.parse('');

// @ts-expect-error A check that is not a type guard keeps the output type.
const notNarrowed: Address = textSchema.parse('');

const nullableSchema = withChecks(z.string().nullable(), {
    required: (value): value is string => value !== null,
    noSpace: value => !value?.includes(' '),
});
const unguardedSchema = withChecks(z.string().nullable(), { noSpace: value => value !== ' ' });

const narrowedExactly: Equals<z.output<typeof addressSchema>, Address> = true;
const unnarrowedExactly: Equals<z.output<typeof textSchema>, string> = true;
const unionNarrowedExactly: Equals<z.output<typeof nullableSchema>, string> = true;
const unionKeptExactly: Equals<z.output<typeof unguardedSchema>, string | null> = true;

const plainSchemaErrors: never = {} as InferErrors<ReturnType<typeof z.string>>;

// @ts-expect-error The checks take the schema's output.
withChecks(z.string(), { invalid: (value: number) => value > 0 });

void required;
void invalidAddress;
void noWiderThanChecks;
void unknownError;
void shapeError;
void unknownShapeError;
void getMessage;
void getIncompleteMessage;
void narrowed;
void unnarrowed;
void notNarrowed;
void nullableSchema;
void unguardedSchema;
void narrowedExactly;
void unnarrowedExactly;
void unionNarrowedExactly;
void unionKeptExactly;
void plainSchemaErrors;
