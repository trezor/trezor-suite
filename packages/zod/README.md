# @trezor/zod

[zod](https://zod.dev) with its JIT turned off.

Zod probes `new Function` to decide whether to JIT-compile object parsers. Under a Content Security Policy without `'unsafe-eval'`, the browser reports that probe as a violation even though zod catches it. Importing zod through this package sets `config({ jitless: true })` before any schema is constructed.

It re-exports everything from `zod`.

```ts
import { z } from '@trezor/zod';
```

## Typed error codes

Zod types a failed check only as a `message: string`, so the type of a schema does not say which errors it can report. `withChecks` adds one check per error code and keeps the codes in the schema's type:

```ts
import { type InferErrors, withChecks, z } from '@trezor/zod';

const relayUrlSchema = withChecks(z.string(), {
    required: value => value !== '',
    invalidUrl: value => URL.canParse(value),
});

type RelayUrlError = InferErrors<typeof relayUrlSchema>; // 'required' | 'invalidUrl'
```

A failing check reports its code as the issue message, so a form shows the error with an exhaustive `switch` over `InferErrors` instead of a hand-kept list of codes. A check written as a type guard also narrows the output to its type. `InferShapeErrors` gives the codes of all fields of an object shape.

Add every check through `withChecks`: a check added directly, such as `.min()` or `.refine()`, does not appear in `InferErrors`.
