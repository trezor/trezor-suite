# Pay to contact: manual test with the emulator

This is how to run the pay-to-contact proof of concept end to end on a Trezor Safe 5 emulator: two wallets add each other as contacts, one asks the other for an address over nostr relays, pays it, and the Trezor shows the contact's name instead of a bare address.

You need this Suite stack, the firmware of [trezor/trezor-firmware#8401](https://github.com/trezor/trezor-firmware/pull/8401), Docker for a regtest chain, and Node and Yarn as the [README](../../README.md) sets them up. The runs behind the stack used macOS.

What runs where:

| Part                           | Command                                  | Port                         |
| ------------------------------ | ---------------------------------------- | ---------------------------- |
| Emulator (T3T1, WARD build)    | `core/emu.py` in the firmware checkout   | UDP 21324, debuglink 21325   |
| Regtest bitcoind and Blockbook | `ghcr.io/trezor/trezor-user-env-regtest` | 19121 Blockbook, 18021 RPC   |
| WARD Manager (WM)              | `packages/wardd/src/wmCli.ts`            | 21330                        |
| Evolu relay for Suite Sync     | `packages/wardd/src/relayCli.ts`         | 4000                         |
| Suite desktop renderer         | `@suite-app/desktop-app-renderer` dev    | 8000                         |
| Suite desktop and its wardd    | `@suite-app/desktop-app` `dev:run`       | wardd on a unix socket       |
| Nostr relays                   | public, or your own                      | `wss://`, or `ws://` locally |

The WM and the relay listen on 127.0.0.1 only. Quit any other Trezor Suite before you start. It holds ports this one needs.

## 1. The emulator

Set up the firmware checkout as its `docs/core/build/index.md` describes (Nix and uv), then build the debug emulator from the PR's branch with WARD compiled in:

```sh
cd trezor-firmware
git fetch origin pull/8401/head
git checkout -B pay-to-contact FETCH_HEAD
git submodule update --init --recursive --force
nix-shell
uv sync
source .venv/bin/activate
xtask build firmware --emulator -m T3T1 -p test-live --ward
```

Update Suite and the firmware together, and start over (section 7) when you do. With a pair that does not match, contacts stay queued and a payment shows the bare address, because the two sign WARD data differently.

`--ward` is the option that matters. Without it the firmware has no WARD app, and the Trezor can neither keep contact names nor show them. The `test-live` preset turns on DebugLink and runs the Python sources from `core/src`, so keep the checkout on this branch while the emulator runs.

Start it with a persistent profile. The first start loads the public SLIP-14 test seed (`all all all …`) and turns on experimental features:

```sh
cd core
mkdir -p "$HOME/p2c/emulator"
./emu.py -p "$HOME/p2c/emulator" -s --experimental
```

`-s` wipes the profile and loads the seed again on every start, so drop it from the second start on:

```sh
./emu.py -p "$HOME/p2c/emulator"
```

The test needs passphrase wallets, and `-s` loads the seed with passphrase protection off. Turn it on from a second shell with the same virtualenv while the emulator runs, and confirm it on the emulator:

```sh
trezorctl -p udp:127.0.0.1:21324 set passphrase on
```

On this firmware every WARD message and `DisplayAddress` is experimental, so the Trezor refuses them while experimental features are off. `--experimental` turns them on when the seed is loaded. On a profile without it, use the "Firmware experimental features" switch in Suite's Debug settings (section 4) or `trezorctl set experimental-features on`. Without them the Contacts page says so, you cannot add or show a contact on the Trezor, and a payment to a contact shows the bare address.

## 2. Services

### Regtest

```sh
docker run -d --name p2c-regtest \
    -p 127.0.0.1:19021:19021 -p 127.0.0.1:19121:19121 -p 127.0.0.1:18021:18021 \
    ghcr.io/trezor/trezor-user-env-regtest:latest
curl -s http://127.0.0.1:19121/api   # answers once Blockbook is up
```

Suite's Bitcoin Regtest uses the Blockbook at `http://localhost:19121` by default, so Suite needs no backend setting. To fund an address that Suite shows under Receive, send from the node's wallet and mine a block:

```sh
btc() {
    docker exec p2c-regtest /opt/coins/nodes/bitcoin_regtest/bin/bitcoin-cli \
        -rpcport=18021 -rpcuser=rpc -rpcpassword=rpc "$@"
}
btc -rpcwallet=tenv-wallet sendtoaddress <address> 1
btc generatetoaddress 1 "$(btc -rpcwallet=tenv-wallet getnewaddress)"
```

Mine another block the same way after each payment. A stopped container does not start again, because its entrypoint fails on the wallet it already has. Remove it and run a new one, which is a new chain (see section 7).

### WARD Manager

From the Suite repository:

```sh
cd packages/wardd
node --import tsx src/wmCli.ts --port 21330 --data-dir "$HOME/p2c/wm"
```

It prints `WARD Manager listening on http://127.0.0.1:21330`. It signs with the debug WM key, which only emulators and debug firmware trust, and keeps each wallet's head in `wm.json` in its data directory.

### Evolu relay

```sh
cd packages/wardd
node --import tsx src/relayCli.ts --port 4000 --data-dir "$HOME/p2c/relay"
```

It prints `evolu relay listening on ws://127.0.0.1:4000 (…; admits any owner)`. Leave out `--quota-manager-port`. Contacts are kept in Suite Sync, and Suite Sync's development relay admits only owners with storage from the Quota Manager, which needs a registration that only a genuine device can make. Suite also keeps the WARD stores local, not synced, while it talks to a relay that enforces the Quota Manager.

This relay runs Evolu 8.30 (`@evolu/nodejs` 4.6.1). Start it on a new data directory, not on one an older version wrote.

### Nostr relays

Contacts ask each other for addresses over nostr. By default Suite uses `wss://relay.primal.net`, `wss://offchain.pub` and `wss://relay.snort.social`, and nothing needs to run. "Contacts relays" in Debug settings takes up to three others: `wss://` URLs, or `ws://` on `127.0.0.1` or `localhost`. A relay must accept and keep events of kinds 10777 (a wallet's messaging key) and 7924 (requests and answers).

## 3. Suite desktop

Install as the [README](../../README.md) says (`yarn`, `yarn build:essential`). Then, in one terminal:

```sh
yarn workspace @suite-app/desktop-app-renderer run dev
```

It serves `http://localhost:8000`. Wait for the first compile to finish, because the window loads that URL once. In a second terminal, build the main process (the first time and after every change to it), then start Electron:

```sh
yarn workspace @suite-app/desktop-app dev:prepare
SUITE_DESKTOP_USER_DATA_DIR="$HOME/p2c/suite" \
SUITE_WARDD_WM=http://127.0.0.1:21330 \
SUITE_WARDD_LOG="$HOME/p2c/logs/wardd.log" \
yarn workspace @suite-app/desktop-app dev:run --bridge-test --use-mock-keychain
```

Suite desktop runs wardd itself, in a utility process, in development and other non-codesigned builds. It starts wardd on the first WARD call and stops it when Suite quits, Cmd+Q on macOS. wardd keeps no WARD rows of its own. The renderer stores them and syncs them through the Suite Sync relay. Codesigned builds start no wardd. Only development builds read the three `SUITE_` variables:

- `SUITE_DESKTOP_USER_DATA_DIR`: the Suite profile. Keep the path short. wardd's socket goes to `<profile>/wardd/wardd.sock` when that path has at most 103 bytes, otherwise to a directory under `$TMPDIR` (on Linux `$XDG_RUNTIME_DIR`).
- `SUITE_WARDD_WM`: `dev` (the default), `none`, or `http://127.0.0.1:<port>` or `http://localhost:<port>`. `dev` runs a development WM inside wardd and keeps its state in `<profile>/wardd/dev-wm.json`. `none` is for firmware built with `--ward-without-wm`, which the build above is not. With any other value wardd does not start.
- `SUITE_WARDD_LOG`: an absolute file that wardd appends its log to.
- `WARDD_SOCKET` must not be set. With it, Suite uses an external wardd on that socket instead.
- `--bridge-test` makes Suite's bridge talk UDP to the emulator at `127.0.0.1:21324`. `--use-mock-keychain` keeps the development build out of the macOS keychain, as the test runs did. See [runtime flags](../packages/desktop-app/runtime-flags.md) for the others.

Start Electron the same way every time, with the same profile and the same WM. Without `SUITE_WARDD_WM`, wardd uses its own development WM, which knows none of the heads the external WM holds.

## 4. Suite settings

Once per profile, in this order:

1. On the first start, choose whether to send analytics.
2. Settings: click the page title five times. Debug mode turns on and a Debug tab appears.
3. Debug, section Device: turn off "Check firmware Hash regularly", "Check firmware Revision regularly" and "Perform device meta checks regularly". An emulator build fails them.
4. Debug, section Contacts: turn on "Contacts (pay to contact)". Keep "Contacts relays" at Default unless you run your own.
5. Debug, section Suite Sync, Relay URL: click Local (`http://127.0.0.1:4000/evolu/`). Keep "Enforce Quota Manager for custom relay" off, its default.
6. Application: set Labeling to Suite Sync. Contacts live in Suite Sync, and the Contacts page asks for this until it is on.
7. Application: turn on "Testnet networks". Networks: turn on Bitcoin Regtest and turn the rest off.
8. Open the wallet. The emulator asks to authenticate the device, which passes with debug mode on only, and to allow Suite Sync. Confirm both.
9. If experimental features are off, turn on "Firmware experimental features" in Debug, section Device, and confirm on the emulator. The switch reads the setting from the connected, unlocked Trezor and stays disabled until it can.

## 5. The test

Use the standard wallet as Bob and a passphrase wallet with any passphrase as Alice. Optionally add a second passphrase wallet as Carol for the passphrase-to-passphrase direction. Remember each wallet in the wallet switcher: Suite shares addresses only from a remembered wallet. Fund each wallet's Bitcoin Regtest account (section 2).

1. **Contact ID.** Open Contacts in the sidebar. "Your contact ID" is the wallet's npub. "Show on Trezor" shows the same npub on the emulator.
2. **Messaging key.** "Address requests" connects to the relays ("Connected to 3 of 3 relays"). If it offers "Publish messaging key", click it and confirm the "Event kind: 10777" screen. It then says "Your messaging key is published, so contacts can reach this wallet." Do this in each wallet.
3. **Add a contact.** In Bob, click "Add contact", paste Alice's npub and type the name the Trezor should show (up to 20 characters, plain ASCII). The emulator shows "Queue new entry": the domain, the npub as key, the name as new value and "Not applied yet. Held on this device until you connect." Confirm it. This first WARD call starts wardd, which publishes the change through the WM, and the row says "Saved on your Trezor". Then add Bob in Alice's wallet. Before a passphrase wallet's first contact, the dialog says that the Trezor keeps contacts for up to 8 wallets and that a wallet keeps its place for good.
4. **Show on Trezor.** On a contact row, it makes the emulator show the contact's label from WARD and "Label proven current."
5. **Request an address.** On Alice's row in Bob's wallet, click "Request address". It stays disabled until the relays have said whether Bob's own messaging key is published, that is until "Address requests" says the key is published or offers "Publish messaging key". Suite then says "Request sent. The address shows up here once Alice sends it."
6. **Answer it.** Switch to Alice. "Address requests" lists Bob's request. Click "Send address". The emulator shows the receive address. Confirm it, and the Trezor signs it for the contact without another screen. Suite says "Sent" with the address.
7. Back in Bob's wallet, Alice's row counts an address to pay. A seed used before may count more, because the relays replay older answers.
8. **Pay by name.** In Bob's Bitcoin Regtest account, open Send, choose "Pay a contact" and pick Alice. Suite fills in her address. Enter an amount and click Review. The emulator's first output screen is titled "Address" with "Alice" under it, and the amount screen names her too. Sign and send, then mine a block. Suite does not offer a paid address again.
9. **Other directions.** Repeat 5 to 8 with Alice paying Bob, and with Carol paying Alice.
10. **Cold restart.** Quit Suite, start Electron with the same command, and pay a contact again. The names come back without any new write. wardd rebuilds each wallet's history from the renderer's store, and its log shows `replica: holds N transition(s)` and a root that matches the stored transition. The "Saved on your Trezor" badges last one session and come back with the next write.
11. **Remove a contact.** The emulator asks once ("Delete entry", hold to confirm), or twice when a change for that contact is still queued ("Discard queued change?" first).
12. **Optional: the ninth wallet.** A Trezor keeps contacts for at most 8 wallets. Give contacts to 8 wallets, then add one in a ninth passphrase wallet. The emulator still shows "Queue new entry", the publication fails, and Suite says that the Trezor already keeps contacts for 8 other wallets and that names for this wallet stay queued. The 8 places stay taken for the life of the emulator profile, so do this last.

Turn experimental features off with the Debug switch to see the contrast. The Contacts page explains what stops working, and a payment to a contact shows the bare address.

## 6. Two computers

Each computer runs its own emulator and its own Suite, and Suite runs its own wardd. The two only share the regtest chain and the nostr relays. The WM and the Evolu relay can be shared or kept per computer.

Give each emulator its own seed. Two emulators with one seed hold the same wallets, with the same npubs and WARD ids. Load the SLIP-14 seed on one with `-s`. On the other, use `--mnemonic "<words>"` in place of `-s`, with a different public test mnemonic, such as one from the firmware's `tests/common.py`, or set up a new wallet in Suite's onboarding.

Suite expects these services on its own computer:

- `SUITE_WARDD_WM` takes only a `127.0.0.1` or `localhost` URL.
- Bitcoin Regtest defaults to Blockbook at `localhost:19121`.
- The WM and the relay listen on 127.0.0.1 only.

So run the services on one host and forward them to the other computer with SSH:

```sh
ssh -N -L 19121:127.0.0.1:19121 -L 4000:127.0.0.1:4000 -L 21330:127.0.0.1:21330 user@services-host
```

Fund wallets on the services host with the commands from section 2. Without the `4000` and `21330` forwards, the computer runs its own relay and WM, or sets `SUITE_WARDD_WM=dev`. Each wallet's WARD and Suite Sync rows are its own, so nothing breaks when each computer has its own. A relay or WM you share serves both computers' wallets side by side.

The default nostr relays work from both computers. To use your own nostr relay instead, run it on the services host, forward its port the same way, and enter `ws://127.0.0.1:<port>` in "Contacts relays" on both computers.

Then each person reads their contact ID from their own Suite and sends it to the other, both add each other (step 3), and the request, the answer and the payment run as in steps 5 to 8, each on their own computer.

## 7. Starting over

These hold parts of the same wallets' state:

- the emulator profile, with the seed, the WARD heads and places, and the settings;
- the WM's data directory, or `<profile>/wardd/dev-wm.json` with `SUITE_WARDD_WM=dev`;
- the Evolu relay's data directory;
- the Suite profile, with IndexedDB, the renderer's WARD stores and Suite Sync.

Stop everything and delete them together, never one alone. Then start the emulator with `-s` again, turn passphrase protection on, and redo section 4.

A new regtest container is a new chain. Suite's cached history of the old chain is then wrong, so wipe the Suite profile too, or at least fund the wallets again.

The public nostr relays keep their events, and the inbox reads 14 days back. A seed used before sees its earlier requests and answers again, and its messaging key may already be published.
