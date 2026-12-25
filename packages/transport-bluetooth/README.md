# @trezor/transport-bluetooth

### `BluetoothIpc` and `bluetoothIpc` proxy

`@trezor/suite` renderer context

use `bluetoothIpc` proxy

```typescript
import { bluetoothIpc } from '@trezor/transport-bluetooth';

await bluetoothIpc.init();
```

`@suite-app/desktop-app-main` main context module

implement proxy handler and `BluetoothIpc`

```typescript
import { BluetoothIpc } from '@trezor/transport-bluetooth';

createIpcProxyHandler(ipcMain, 'Bluetooth', {
    onCreateInstance: () => {
        const api = new BluetoothIpc();

        return {
            onRequest: (method, params) => {
                api[method](...params);
            },
            onAddListener: (eventName, listener) => {
                api.on(eventName, listener);
            },
            onRemoveListener: eventName => {
                api.removeAllListeners(eventName);
            },
        };
    },
});
```

### Server build:

`yarn workspace @trezor/transport-bluetooth build:server`

### Server development

Prerequisites: [RUST](https://www.rust-lang.org/tools/install)

### Vscode:

Vscode rust-analyzer extensions:

- install `rust-analyzer` plugin

Vscode `.vscode/settings`:

```json

"rust-analyzer.cargo.sysroot": "discover",
"rust-analyzer.diagnostics.disabled": ["unresolved-proc-macro"],
"rust-analyzer.linkedProjects": ["./packages/transport-bluetooth/Cargo.toml"]

```

### NixOS:

```

USE_RUST=1 nix-shell
# or with flakes:
nix develop .#rust

```

### Run server:

```

yarn workspace @trezor/transport-bluetooth dev:server

```

### Run dev UI:

Simple html page to communicate with the server using `TrezorBluetooth` client.

```

yarn workspace @trezor/transport-bluetooth build:ui

```

and open `./packages/transport-bluetooth/build/index.html` in the browser

### E2E tests (Docker, emulated Bluetooth)

Linux only. The container runs the `trezor-bluetooth` server against an emulated Bluetooth stack: a Bumble
virtual controller is exposed to the kernel through `/dev/vhci`, so BlueZ inside the container sees a real
adapter, and mock Trezor peripherals (`e2e/docker/peripheral.py`) share the same virtual radio link.
To keep this off your own machine, run it in a throwaway Linux VM — `e2e/vm/` has a Lima config (Linux and
macOS) and a KVM/cloud-init recipe; there the virtual controller is `hci0` and your host's Bluetooth is
never touched.

Host requirements:

- Docker with Compose v2, usable without `sudo`.
- The `hci_vhci` kernel module; `sudo modprobe hci_vhci` creates `/dev/vhci` and makes the kernel register the
  virtual controller as an `hciN` adapter. It has to be loaded on the host: a container shares the host kernel and
  cannot load modules into it, which is why the module is a prerequisite and the node is passed in with
  `devices: /dev/vhci`.
- No other Bluetooth adapter. `trezor-bluetooth` takes the first adapter btleplug lists (`adapters().nth(0)`),
  which is `hci0`; a real radio would keep that slot and the virtual controller would come up as `hci1` and be
  ignored. Powering the radio off is not enough — the adapter object still exists — the driver has to be
  unloaded: `sudo modprobe -r btusb` for USB-attached radios (most laptops), `sudo modprobe -r hci_uart` plus the
  protocol module for UART ones. This disconnects your own Bluetooth devices for the duration; on a machine you
  need them on, use a VM. `E2E_ALLOW_FOREIGN_ADAPTERS=1` skips the guard and accepts the flakiness.
- A binary for the container to run. It is not part of the checkout: build it with
  `yarn workspace @trezor/transport-bluetooth build:server`, or point `TREZOR_BLUETOOTH_BIN` at one. The
  suite runs that binary, not the Rust sources; CI builds it from the branch and mounts it instead.

```bash
sudo modprobe hci_vhci
sudo modprobe -r btusb # skip when the host has no Bluetooth radio
yarn workspace @trezor/transport-bluetooth build:server
yarn workspace @trezor/transport-bluetooth test:e2e
```

`test:e2e` builds and starts the container, runs the specs against `ws://127.0.0.1:21327` and tears it down.
To iterate on the specs without rebuilding, keep the container up and run Jest yourself:

```bash
docker compose -f packages/transport-bluetooth/e2e/docker-compose.yml up -d --build --wait
cd packages/transport-bluetooth && yarn g:jest -c jest.config.e2e.cjs
docker compose -f e2e/docker-compose.yml logs -f trezor-bluetooth
```

The container leaves nothing behind — `test:e2e` removes it, and BlueZ keeps its state (bonds, device cache)
inside the container, so the host's pairings are untouched. The kernel changes are reverted by unloading the
modules, which also removes `/dev/vhci` and the `hciN` object:

```bash
sudo modprobe -r hci_vhci
sudo modprobe btusb # bring your own radio back, if you unloaded it
```

Both are gone after a reboot; nothing is written to `/etc/modules-load.d`. If `modprobe -r hci_vhci` reports the
module in use, a Bumble process still holds `/dev/vhci` open — check that the container is down
(`docker compose -f packages/transport-bluetooth/e2e/docker-compose.yml down`).

#### Coverage and limitations

Covered: scan and advertisement changes, `enumerate`/`get_info`, connect and disconnect initiated by either
side, BlueZ adapter power loss and recovery, numeric-comparison pairing and pairing rejection, GATT writes
and notifications including the payload after the BLE hop.

Not covered:

- Anything macOS. The server's CoreBluetooth path never runs here; the air and the link layer are BlueZ's.
- Firmware behavior. The mock emulates the air and the GATT profile, not the device: traffic is echoed, or
  tunneled to a Trezor emulator over UDP (`MOCK_UDP_TARGET`, `127.0.0.1:21399` by default, `127.0.0.1:21324`
  for the firmware emulator). Assertions are about transport behavior.
- Parallelism. One emulator and one server per run (`maxWorkers: 1`) on fixed ports; the pairing-rejection
  spec runs last because the server keeps reporting that device as pairing-error afterwards.
- Fresh BlueZ cache. `forgetDevices` removes the BlueZ device object, but the server caches the device until
  BlueZ discovers the peripheral again, so specs that need a new discovery wait for it (`waitForBluez`).
- Unprivileged environments. `/dev/vhci` must exist on the host before `docker compose up`; the container
  cannot provide it for itself, and a container without access to the module cannot load it.

The emulator is controlled at runtime through a JSON-RPC over HTTP API (`POST http://127.0.0.1:21398/rpc`,
`MOCK_CONTROL_PORT`), see `e2e/docker/ble_emulator.py` and the typed JS client `e2e/ble-emulator.ts`:
add/remove peripherals (`trezor` or serviceless `generic`), start/stop advertising, change advertisement
data, drop connections, power the central adapter on/off, configure pairing (accept/reject/delay), forget
bonds. Env: `TREZOR_BLUETOOTH_BIN` (binary path), `MOCK_PERIPHERAL_NAME`, `MOCK_LOG_LEVEL`.
