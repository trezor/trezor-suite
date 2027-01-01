# Running the Bluetooth e2e suite in a throwaway VM

The suite needs `hci_vhci`, a kernel module that can only be loaded on the host, and it wants the first
adapter BlueZ reports — on a machine with a working radio that means unloading your own Bluetooth driver
for the duration (see the "Host requirements" in the package README). A VM avoids both: it brings its own
kernel, so the virtual controller is `hci0` there, and nothing about the host's Bluetooth, Docker images
or working tree is touched.

Two options below: Lima, which also runs on macOS, and KVM/libvirt for Linux hosts.

## Lima (Linux and macOS)

```bash
brew install lima                 # macOS; on Linux use the release tarball from github.com/lima-vm/lima
limactl start --name=bt-e2e packages/transport-bluetooth/e2e/vm/lima.yaml
limactl shell bt-e2e
```

`lima.yaml` provisions Docker, `linux-modules-extra` (where `hci_vhci` lives), Node 24, Yarn 4 through
corepack and Rust 1.88.0, loads `hci_vhci` at boot inside the VM, and mounts nothing from the host, so the
VM clones its own copy of the repo. First start takes a few minutes.

Inside the VM:

```bash
git clone --depth 1 -b test/bt-emulator https://github.com/trezor/trezor-suite.git
cd trezor-suite
yarn install --immutable                      # ~5-10 min, the slow step

cd packages/transport-bluetooth
mkdir -p build && touch build/index.html      # include_str! of build/index.html
export PATH="$HOME/.cargo/bin:$PATH"
cargo build --release --locked                # the binary the container mounts
cd ../..

export TREZOR_BLUETOOTH_BIN="$PWD/packages/transport-bluetooth/target/release/trezor-bluetooth"
yarn workspace @trezor/transport-bluetooth test:e2e
```

Provisioning puts the VM user into the `docker` group; open a new `limactl shell bt-e2e` session (or run
`newgrp docker`) if `docker` answers permission denied. `hci_vhci` is loaded on every VM boot through
`/etc/modules-load.d` **inside the VM**, and the module is gone with the VM.

Tear down, including everything the run produced:

```bash
limactl stop bt-e2e && limactl delete bt-e2e
```

## KVM / libvirt (Linux hosts)

Same idea with cloud-init instead of Lima:

```bash
sudo apt install -y virtinst qemu-kvm libvirt-daemon-system
sudo curl -L -o /var/lib/libvirt/images/bt-e2e.img \
  https://cloud-images.ubuntu.com/releases/24.04/release/ubuntu-24.04-server-cloudimg-amd64.img

sudo virt-install --name bt-e2e --memory 8192 --vcpus 4 --os-variant ubuntu24.04 \
  --disk /var/lib/libvirt/images/bt-e2e.img --import \
  --network user --graphics none --console pty,target_type=serial \
  --cloud-init user-data=packages/transport-bluetooth/e2e/vm/kvm-cloud-init.yaml
```

`user` networking keeps the VM off your LAN. Once cloud-init finished (`virsh console bt-e2e`, log in as
`ubuntu`), run the same in-VM commands as above. Remove it with
`sudo virsh undefine bt-e2e --remove-all-storage`.

## On macOS

- Lima is the shortest path; add `--vm-type=vz` on macOS 13+ to run on Apple's Virtualization.framework
  instead of QEMU, which is considerably faster. The config shares no host directories (`mounts: []`),
  which keeps both backends simple and the run isolated.
- Apple silicon gets an arm64 guest. Everything used here has arm64 builds — `ubuntu:24.04`, the Bumble
  wheels, BlueZ — and the server is compiled inside the VM, so do **not** point `TREZOR_BLUETOOTH_BIN` at
  the committed `suite/app-assets/files/bin/bluetooth/linux-x64` binary; it is the wrong architecture.
- Docker Desktop is not enough on its own: its Linux VM belongs to Docker and you cannot load a module into
  it, so there is no `/dev/vhci` to hand to the container. Multipass (Ubuntu VM) and UTM work the same way
  as Lima — any Linux VM with Docker inside does.
- Nothing about macOS's own Bluetooth stack is involved: the guest has its own controller, and no host
  adapter is unloaded or disabled.
