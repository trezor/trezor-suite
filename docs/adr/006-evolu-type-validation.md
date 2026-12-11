# Validate domain and runtime data with Evolu Type instead of Yup and Zod

## Context

Trezor Suite currently uses two validation libraries in application and shared code while also
shipping a third:

- **Yup** (`yup` 1.7.1): ~278 files across 8 packages, primarily mobile forms (`@suite-native/forms`,
  `module-trading`, `module-send`, `module-earn`) and legacy desktop form extensions (`@suite/forms`).
- **Zod** (`zod` via `@trezor/zod`): ~73 files across 29 packages, primarily `@suite-common/*`
  schemas, HTTP/API decoders (`@suite-common/http-client`), network modules, and developer/MCP
  tooling (`@suite/automation-tools`, `@trezor/e2e-utils`).
- **Evolu `Type`** (`@evolu/common` 8.30.0): already a production dependency shipped for Suite Sync
  and demonstrated on Sign & Verify validation in
  [#35948](https://github.com/trezor/trezor-suite/pull/35948).

Form state management (such as React Hook Form versus alternatives) is intentionally out of scope for
this ADR and will be addressed separately. This record evaluates only the validation library.

### Problems with the current Yup and Zod setup, and why wrappers cannot fix them

#### Yup

1. **Global mutable configuration prevents cross-platform sharing.** Both
   [suite/forms/src/yup.ts](../../suite/forms/src/yup.ts) and
   [suite-native/forms/src/yup.ts](../../suite-native/forms/src/yup.ts) mutate Yup's process-wide
   locale with incompatible platform translation keys (`TR_REQUIRED_FIELD` vs.
   `forms.errors.mixed.required`), and desktop registers global prototype methods via
   `yup.addMethod` (requiring `sideEffects`). Schemas cannot be shared cleanly in `@suite-common/*`
   because error messages and custom validators depend on global platform initialization.
2. **Validation is coupled to string messages.** Yup errors carry text or translation keys baked
   into schemas rather than typed error objects, so missing or renamed translation keys are not
   caught by the compiler.
3. **Weak input/output narrowing in TypeScript.** Yup's `ObjectSchema` does not distinguish raw
   untrusted input from narrowed or branded domain output cleanly, which forces unsafe casts at
   integration boundaries (for example `yupResolver(validation) as unknown as Resolver<...>` in
   [suite-native/forms/src/hooks/useForm.ts](../../suite-native/forms/src/hooks/useForm.ts)).
4. **No branded domain types or typed `Result` errors.** Validating a string still produces a plain
   `string`, and parsing throws exceptions.

#### Zod

Zod fixes Yup's global mutation problem and improves structural TypeScript inference, but several
limitations stem from its core type design and cannot be fixed with thin wrappers:

1. **Error types are not part of a schema's TypeScript type.** `ZodType<Output, Input>` has no
   error type parameter. Every failed check produces a `ZodIssue` with `message: string`, and all
   custom checks collapse to `code: 'custom'`. Even when schemas put string codes into `message`,
   the UI must cast `error.message as SomeErrorCode` and TypeScript cannot verify that every check
   is handled, that no stale handler remains after a check is removed, or that structured payloads
   are rendered with the right UI component. Fixing this in a wrapper would require replacing Zod's
   schema combinators so they track error unions in the type system.
2. **Refinements do not automatically narrow or brand outputs.** `z.string().min(1).max(255)` still
   infers `string`; `.brand()` (added in v3.18.0) is opt-in and does not compose per-constraint
   brands automatically. Narrowing a string with a type guard without aborting sibling checks cannot
   be expressed directly with `.refine()` (keeps `string`) or `z.custom()` (aborts the parse),
   which required a dedicated `.transform` + `addIssue({ continue: true })` + `z.NEVER` workaround
   in [packages/zod/src/narrowString.ts](../../packages/zod/src/narrowString.ts).
3. **CSP `unsafe-eval` probe on schema construction.** Zod probes `new Function` to decide whether
   to JIT-compile object parsers. Under a Content Security Policy without `'unsafe-eval'`, browsers
   report a CSP violation even though Zod catches the failure. Suite maintains the wrapper package
   [@trezor/zod](../../packages/zod/src/index.ts) (`config({ jitless: true })`) and an ESLint
   restricted-imports rule solely to prevent direct `zod` imports from triggering these reports.
4. **Exception-first decoding.** `.parse()` throws untyped `ZodError` exceptions; `.safeParse()`
   avoids throwing but still returns an untyped `ZodIssue[]` array rather than a typed
   `Result<Output, Error>` discriminated union.

## Feature mapping: Zod to Evolu Type

The table below maps the Zod features currently used in `trezor-suite` onto `@evolu/common` 8.30.0
`Type`, noting semantic differences and gaps where Evolu `Type` has no direct equivalent.

| Zod feature (and repo usage)                                                                                                 | Evolu `Type` (8.30.0) equivalent                                                                                                                                                                                                                      | Differences and caveats                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primitives (`z.string`, `z.number`, `z.int`, `z.boolean`, `z.null`, `z.unknown`, `z.function`)                               | `String`, `Number`, `FiniteNumber`, `Int`, `Boolean`, `Null`, `Unknown`, `Function`                                                                                                                                                                   | Evolu also provides built-in `FiniteNumber`, `Int32`, `Int64`, `UInt32`, `UInt64`, `BigInt`, `ValidDate`, `Uint8Array`, `JsonValue`.                                                                                                                                                                                                              |
| Literals, enums, template literals (`z.literal`, `z.enum`, `z.templateLiteral`)                                              | `literal`, `union('a', 'b')`, `templateLiteral`, `templateLiteralParser`                                                                                                                                                                              | `union` requires at least two members; single-member or picker-typed option lists use `literal` or a small helper such as `createOneOf`.                                                                                                                                                                                                          |
| Objects (`z.strictObject`, `z.object`, `z.looseObject`, `.extend`, `.partial`, `.omit`, `.readonly`)                         | `object(props)` (strict/closed by default), `object(props, record(String, Unknown))` (open), `object({ ...base.props, extra })`, `partial(props)`, `omit(obj, keys)`, `nullableToOptional(props)`                                                     | **Key difference:** `object()` rejects excess properties by default (like `z.strictObject`) instead of silently stripping them like `z.object()`, and rejects class instances/getters. External APIs that may add unknown fields need a rest `record` or explicit projection. No built-in `.pick()` (use `omit` or spread selected `base.props`). |
| Optionality and defaults (`.optional()`, `.nullable()`, `.nullish()`, `.default()`)                                          | `optional(T)`, `nullOr(T)`, `undefinedOr(T)`, `nullishOr(T)`, `withDefault(T, value)` / `withDefault(optional(T), value)`                                                                                                                             | Direct equivalent.                                                                                                                                                                                                                                                                                                                                |
| Collections (`z.array`, `z.tuple`, `z.record`, `z.partialRecord`)                                                            | `array(T)`, `nonEmptyArray(T)`, `tuple([...])`, `record(K, V)` (plus `map`, `set`)                                                                                                                                                                    | No direct `z.partialRecord` over a finite union of keys; model as `partial(...)` over object properties instead.                                                                                                                                                                                                                                  |
| Unions and recursion (`z.union`, `z.discriminatedUnion`, `z.lazy`)                                                           | `union(...)`, `discriminatedUnion(key, ...members)`, `typed(tag, props)`, `lazy(() => ...)`                                                                                                                                                           | Evolu's `union` checks at compile time that member `Output` types are disjoint and dispatchable, which prevents ambiguous unions but can reject overlapping member types that Zod accepts by order.                                                                                                                                               |
| Refinements, narrowing, branding (`.min`, `.max`, `.regex`, `.refine`, `.brand`, `z.custom`, `narrowString`, `z.instanceof`) | `minLength`, `maxLength`, `between`, `regex`, `Email`, `HttpUrl`, `Url`, `Uuid`, `Hex`, `DateIso`, `brand(...)`, `createType(...)`, `createTypeWithError(...)`, `instanceOf(...)`                                                                     | Refinements automatically compose `Brand`s on `Output` and accumulate typed errors in `InferErrors<T>`. `options.path` attaches errors to nested paths. `redacted(T)` masks sensitive string values in errors at compile time.                                                                                                                    |
| Transforms and coercion (`.transform`, `.pipe`, `z.coerce.*`)                                                                | `transform(name, Parent, Output, { fromParent, toParent })`, built-in codecs (`IntFromString`, `FiniteNumberFromString`, `BooleanFromString`, `DateIsoFromDate`, `HttpUrlFromString`, `Uint8ArrayFromHex`, `JsonValueFromJson`, `json`, `trim`, etc.) | **Key difference:** Evolu `transform` is bidirectional and requires a total reverse encoder (`toParent`). One-way lossy transforms and loose coercion (`z.coerce.number()`) are intentionally excluded and must be written as explicit functions returning `Result`.                                                                              |
| Parsing and type inference (`.safeParse`, `.parse`, `z.prettifyError`, `z.infer`, `z.input`, `z.output`)                     | `.fromUnknown(v, { errors: 'all' \| 'first' })`, `.from(input)`, `.orThrow(...)`, `.is(v)`, `.formatError(err)`, `localizeTypes`, `typeof T.Output`, `typeof T.Input`, `InferType<typeof T>`, `InferErrors<typeof T>`                                 | `.fromUnknown` defaults to `{ errors: 'first' }`; pass `{ errors: 'all' }` when all field errors are needed (for example in forms).                                                                                                                                                                                                               |
| Standard Schema V1                                                                                                           | Built-in `~standard` (`StandardSchemaV1.Props<Input, Output>`)                                                                                                                                                                                        | Works with `up-fetch` ([httpClient.ts](../../suite-common/http-client/src/httpClient.ts)) and other Standard Schema consumers; going through Standard Schema flattens errors to string issues, losing compile-time error unions.                                                                                                                  |
| JSON Schema export and metadata (`z.toJSONSchema`, `.describe`, `.meta`)                                                     | **None**                                                                                                                                                                                                                                              | Actively used in [toDiscoveredTool.ts](../../suite/automation-tools/src/toDiscoveredTool.ts) (Draft-07 JSON Schema for MCP) and `packages/e2e-utils` LLM schemas.                                                                                                                                                                                 |
| Fallback on invalid input (`.catch(fallback)`)                                                                               | **None**                                                                                                                                                                                                                                              | Evolu has `withDefault` for missing/`undefined` values, not `.catch` for malformed values; recovery from malformed data is handled explicitly on `Result`.                                                                                                                                                                                        |
| Async validation (`.safeParseAsync`, async `.refine`)                                                                        | **None**                                                                                                                                                                                                                                              | Evolu `Type` is synchronous by design; async checks (such as remote lookups) live outside the schema as async functions returning `Result`.                                                                                                                                                                                                       |

## Honest comparison

| Capability                                      | Yup (1.7)                                  | Zod (4.x via `@trezor/zod`)                                                | Evolu `Type` (8.30)                                                                         |
| ----------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Compile-time typed error unions (`InferErrors`) | No (`ValidationError`, string messages)    | No (`ZodIssue`, `message: string`)                                         | Yes — every check's error `type` and payload are in the TS type                             |
| Decoupled UI / component error rendering        | No — messages/keys coupled via `setLocale` | Manual string-code conventions + casts                                     | Yes — exhaustive per-error renderers checked by compiler (plus `localizeTypes` for strings) |
| Automatic compositional branded outputs         | No                                         | Opt-in (`.brand()`, manual per schema)                                     | Yes — every refinement automatically brands `Output`                                        |
| Type-guard narrowing with sibling errors        | No                                         | Requires custom `.transform` + `z.NEVER` (`narrowString`)                  | Built in (`createType` + `{ errors: 'all' }`)                                               |
| Error-as-value (`Result`) without throwing      | No (throws)                                | `safeParse` returns `{ success, data \| error }` with untyped `ZodIssue[]` | Yes — `Result<Output, TypedError>` by default (`orThrow` opt-in)                            |
| Bidirectional codecs (`decode` + `encode`)      | No                                         | `z.codec` (v4) plus one-way `.transform`                                   | Yes — `transform` enforces total encoding; no one-way lossy transforms                      |
| Object unknown-key behavior                     | Strips or preserves depending on options   | Strips by default (`z.object`); `z.strictObject` / `z.looseObject` opt-in  | Strict/closed by default; open via explicit rest `record`                                   |
| CSP safety (no `eval` / `new Function`)         | Yes                                        | Requires `config({ jitless: true })` wrapper + ESLint ban                  | Yes — never uses `eval` or `new Function`                                                   |
| Sensitive value redaction in errors             | No                                         | No                                                                         | Built in (`redacted(T)` with compile-time check)                                            |
| Standard Schema V1                              | No                                         | Yes                                                                        | Yes (`~standard`)                                                                           |
| JSON Schema generation & `.describe()` metadata | No                                         | Yes (`z.toJSONSchema`, `.describe`, `.meta`)                               | No                                                                                          |
| Async schema refinements                        | Yes                                        | Yes (`safeParseAsync`)                                                     | No (sync only; async checks stay explicit functions)                                        |
| Silent fallback on malformed input (`.catch`)   | No                                         | Yes                                                                        | No (explicit `Result` handling)                                                             |
| Already a Suite production dependency           | Yes (8 packages)                           | Yes (29 packages)                                                          | Yes (`@evolu/common` via Suite Sync)                                                        |
| Standalone package & ecosystem familiarity      | Standalone, widely known                   | Standalone, industry default, large docs/ecosystem                         | Bundled in `@evolu/common`, smaller community, newer API                                    |

## Decision

Adopt **Evolu `Type` (`@evolu/common`)** as the default validation library for new and refactored
domain types, form validation schemas, and runtime data decoders across Suite (`@suite-common/*`,
`@trezor/network-*`, `@suite/*`, `@suite-native/*`).

- **Keep `@trezor/zod` only where JSON Schema export or schema metadata is required**, such as MCP
  tool definitions in `@suite/automation-tools` and LLM structured-output schemas in
  `@trezor/e2e-utils`.
- **Coexist and migrate opportunistically.** Existing Yup and Zod schemas remain in place and
  migrate feature by feature when touched (as demonstrated for Sign & Verify in
  [#35948](https://github.com/trezor/trezor-suite/pull/35948)). Do not add new Yup schemas, and do
  not add new Zod schemas outside the JSON Schema / metadata exception.
- **External API responses:** when decoding third-party REST payloads that may add unknown fields
  over time, use explicit rest records (`object(props, record(String, Unknown))`) or project only
  the needed fields rather than assuming strict closed objects will remain compatible.
- **Form state management is out of scope** for this ADR and remains unchanged until decided
  separately.

## Rejected alternatives

- **Keep the status quo (Yup + Zod + Evolu `Type`):** leaves Suite maintaining three validation
  libraries, two incompatible platform Yup locales, and the `@trezor/zod` CSP and `narrowString`
  workarounds indefinitely.
- **Standardize on Zod everywhere:** eliminates Yup, but leaves Zod's structural limitations in
  place — untyped `ZodIssue` errors (no compile-time guarantee between schemas and UI error
  rendering), opt-in branding, `narrowString` workarounds, and the `jitless` CSP wrapper.
- **Standardize on Yup everywhere:** weakest TypeScript inference of the three, global mutable
  locales/methods incompatible with `@suite-common/*`, and string-coupled errors.
- **Adopt another standalone schema library (Valibot, ArkType, Effect Schema):** adds another
  dependency while `@evolu/common` is already in Suite. Valibot and ArkType still do not expose
  per-check error unions in TypeScript's type system; Effect Schema requires adopting the Effect
  runtime/ecosystem.

## Consequences

### Easier

- Domain types, runtime checks, and branded types are defined once in `@suite-common/*` or
  `@trezor/network-*-types` and shared across desktop and mobile without platform locale coupling.
- UI layers can exhaustively map every possible validation error to translated strings or rich
  components at compile time.
- No `new Function` CSP workarounds or `narrowString` hacks are needed for new schemas.
- Sensitive fields can use `redacted(T)` to avoid echoing user input in error objects.

### Harder and trade-offs

- **Learning curve and smaller ecosystem:** contributors are generally more familiar with Zod than
  Evolu `Type`; TypeScript errors from Evolu's compile-time checks (disjoint unions, strict parent
  types, bidirectional `transform`) are stricter and initially less intuitive.
- **Third-party API strictness:** Evolu `object()` rejects unknown properties by default, so API
  decoders must explicitly opt into open objects or field projection where upstream schemas evolve.
- **No one-way transforms, `.catch`, or async refinements inside schemas:** lossy conversions,
  malformed-value fallbacks, and async checks must be written as explicit functions rather than
  chained onto a schema.
- **Coupling to `@evolu/common`:** validation shares its dependency and upgrade cadence with Evolu
  (for example the 8.30 upgrade in [#35950](https://github.com/trezor/trezor-suite/pull/35950)).
- **Temporary coexistence:** Yup, `@trezor/zod`, and Evolu `Type` will coexist until legacy areas
  are refactored, and `@trezor/zod` remains needed for JSON Schema tooling.

### When to revisit

- If `@evolu/common` introduces breaking `Type` changes whose maintenance cost outweighs the
  compile-time error and branding benefits, or if Evolu splits `Type` into a standalone package we
  should switch imports to.
- If Suite's need for JSON Schema generation expands into core application schemas rather than
  staying confined to automation and E2E tooling.
- If TypeScript compilation time degrades measurably as complex Evolu `Type` schemas grow across
  the monorepo.
