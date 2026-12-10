# WARD relay

Connect (in a native app), HWI, BHWI and async-hwi can use one local WARD service. The wallet
integration relays each conversation on the same unlocked device session. WARD's messages are
experimental: the device needs experimental features enabled.

## Connection and authority

The service listens on a unix domain socket, by default `~/.trezor-ward/wardd.sock` in a
directory only the user can enter (on Windows the named pipe `\\.\pipe\trezor-wardd-<user>`).
No web page can reach it, and other users cannot connect. Frames are JSON objects, one per line.

The service also requires an installation pairing token and a compatible major relay version
(4.x). The token never crosses the socket: `hello` exchanges two 32-byte nonces and the service
answers with `HMAC-SHA256(token, "WARD RELAY v3 wardd" ‖ client nonce ‖ service nonce)`. The client
checks it before sending anything else, then proves the token in `auth` with the tag
`"WARD RELAY v3 client"`. A process holding the socket path while the service is down learns
neither the token nor the store credential. A separate WARD credential derived from the wallet's Evolu
credential opens the local Evolu store. Authenticated clients can reuse a store already open in
the daemon.

Connect lets the caller select the endpoint that receives the store credential, so it trusts that
endpoint with store access. It does not trust it with the device: during each call the device
session puts on the device only the messages that call's conversation sends
(`RELAY_DEVICE_CALLS` in `packages/connect-core/src/device/DeviceCurrentSession.ts`), and a
rejoin, a `WardVerifyChain` with `fork_counter`, only during a sync the caller asked to rejoin.
Any other request is answered with a `Failure` that never reaches the device.

## Operations

| Operation                       | Result                                                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open                            | The service opens the wallet's store: the one the client names, or the device's own, which it asks the device for (`WardSync`).                                             |
| Read                            | The device checks the supplied entry or proof of absence against its selected root.                                                                                         |
| Publish or flush                | The service coordinates publication of an authorized write or queued changes. A flush syncs the device after publication.                                                   |
| Sync                            | With a manager, one request carries the live attestation, and the device walks the history back to its head. In the MVP it verifies and persists a chain from its own head. |
| Catch up without a live manager | A manager-backed device requires cached manager evidence for the proposed head.                                                                                             |
| Revert                          | The user approves a saved head on the device. The service publishes it at the next counter and rebuilds from the target records.                                            |
| Status                          | The service reports its locally buildable head and, when available, the manager's position.                                                                                 |

A reply timeout can occur after a write lands. A successful sync establishes the accepted head.
See [the local service](../wardd/README.md#publication) for publication and receipt handling.
