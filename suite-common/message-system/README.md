### Message System

Contains warning messages to be displayed to a user based on app version and environment. More info in [Documentation](../../docs/features/message-system.md).

- `pinned/config.v1.jws`: the production config released by `trezor/trezor-suite-remote-config`, bundled by codesign builds. Update it with `yarn remote-config:update`, never by hand.
- `stub/config.v1.jws`: an empty config with sequence 0 signed by the develop key, bundled by all other builds.
