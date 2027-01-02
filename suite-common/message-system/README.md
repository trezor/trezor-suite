### Message System

`@suite-common/message-system` connects [`@suite-common/message-system-core`](../message-system-core/README.md)
to Redux and React. Redux thunks schedule config checks and dispatch updates to the store.
Middleware evaluates rules on relevant Redux actions and stores matching IDs in Redux.
Selectors filter out dismissed messages, rank matches by priority and resolve feature restrictions.
React hooks and components use the results to show messages and select experiment variants.

See the [config](config/config.v1.json), its [JSON schema](schema/config.schema.v1.json) and the
[Message System guide](../../docs/features/message-system.md).
