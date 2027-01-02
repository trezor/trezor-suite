### Message System Core

`@suite-common/message-system-core` runs without Redux, React or a browser window.
It provides helpers to fetch and verify signed configs, compare sequence numbers and decide
when a remote refresh is due.

The core evaluates rules against the current time, platform and app context. It returns matching
messages (including feature restrictions) and experiment IDs.
[`@suite-common/message-system`](../message-system/README.md) depends on this package and makes
the final selection for the UI.

See the [Message System guide](../../docs/features/message-system.md) for polling and configuration.
