# Operating the development WARD service

## Wallet channel

Start the local service from the Suite workspace.

```sh
yarn workspace @trezor/wardd start
```

WARD's messages are experimental: the Trezor refuses them unless experimental features are enabled on it, with `trezorctl set experimental-features on` (an emulator: `core/emu.py -s --experimental`). wardd never changes a device's settings; until they are enabled, every WARD request fails on the device.

wardd listens on a unix domain socket, by default ~/.trezor-ward/wardd.sock (on Windows the named pipe `\\.\pipe\trezor-wardd-<user>`). The socket's directory must be closed to other users; wardd refuses to start otherwise, and refuses to take over the socket of a wardd that is still running. Web pages cannot reach it. The default data directory is ~/.trezor-ward. It holds the SQLite replica, the local development manager's saved state, the socket and a user-readable pairing token.

| Option               | Effect                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------- |
| --socket, --data-dir | Select the socket path or local data directory.                                          |
| --token-file         | Supply the pairing token file.                                                           |
| --wm                 | Use a separate manager at the specified URL.                                             |
| --without-wm         | Use the manager-free MVP with matching firmware. This mode excludes an external manager. |
| --memory             | Use an in-memory replica and, when selected, an in-memory development manager.           |
| --relay              | Replicate the persistent store through the specified Evolu relay.                        |
| --quota-manager      | With --relay, ask this Quota Manager whether the WARD owner has storage on the relay.    |
| --suite-sync         | Use Suite Sync's relay and Quota Manager: local, dev or prod. Excludes --relay.          |

For a supervised installation, track the daemon process itself. Stopping a workspace launcher alone can leave its child running.

## Suite Sync storage

The status reply carries `replication`: whether the records reach other hosts, the reason when they do not, the number of local records waiting, and `needBytes`, the storage to allocate now. The holder of the device's delegated Suite Sync key allocates it. connect-cli does so with `--suite-sync` or `--quota-manager` on `ward_sync`, `ward_flush` and `ward_status` through wardd.

For a local stack that behaves like Suite Sync, start the development relay with a Quota Manager stand-in on the next port:

```sh
yarn workspace @trezor/wardd tsx src/relayCli.ts --port 4000 --data-dir /tmp/relay --quota-manager-port 4001
yarn workspace @trezor/wardd start --suite-sync local
```

The relay then admits the WARD owner only once it is funded and refuses writes beyond its storage. The stand-in gives each device 1 MiB of quota in place of a registration, which needs a genuine device. `packages/connect-cli/e2e/ward-suite-sync.sh` runs the whole flow against an emulator.
