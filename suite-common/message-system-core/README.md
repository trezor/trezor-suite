### Message System Core

`@suite-common/message-system-core` runs without Redux, React or a browser window.
[`createMessageSystemService`](src/createMessageSystemService.ts) owns message state, schedules
config checks and rejects older remote configs. The host supplies the clock, platform, scheduler,
fetch function, bundled config and JWS verifier.

The service evaluates rules against the current time, platform and app context. It publishes
snapshots with matching message IDs by category (including feature restrictions) and experiment IDs.
[`@suite-common/message-system`](../message-system/README.md) depends on this package and makes
the final selection for the UI.

See the [Message System guide](../../docs/features/message-system.md) for polling and configuration.
