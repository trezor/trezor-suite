### Message System

`@suite-common/message-system` connects [`@suite-common/message-system-core`](../message-system-core/README.md)
to Redux and React. Middleware forwards context changes and user actions to the service.
Redux stores its snapshots. Selectors filter out dismissed messages, rank matches by priority and
resolve feature restrictions. React hooks and components use the results to show messages and
select experiment variants.

- Web and mobile run the core service through the [local adapter](src/createLocalMessageSystemService.ts).
- On desktop, [Electron main](../../suite-app/desktop-app-main/src/modules/message-system.ts) runs the
  service even without an open window. The [renderer adapter](src/createRendererMessageSystemService.ts)
  sends context and actions over IPC and receives snapshots.

See the [config](config/config.v1.json), its [JSON schema](schema/config.schema.v1.json) and the
[Message System guide](../../docs/features/message-system.md).
