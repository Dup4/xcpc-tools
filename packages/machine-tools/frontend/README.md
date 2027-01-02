# Hydro Machine Tools

Neutralino image configuration utility built with React, TypeScript and Mantine. It reads and writes the machine's local seat, heartbeat, video and probe configuration; `--presentation` starts the read-only presentation screen.

The image is expected to preinstall the Python probe, `hydro-machine-tools.service`, Python 3.8+ and the distro `python3-websockets` package. Camera scanning opens the system default browser and requires `xdg-open` and a browser with camera access on Linux. The UI never installs runtime components. The seat is stored in `/var/lib/icpc/config.json`; v2 probe settings use `/etc/default/hydro-machine-tools`, while old images continue to use `/etc/default/icpc-heartbeat`.

## Quick configuration QR

The quick configuration dialog accepts `xms1` payloads with pipe-separated fields:

```text
xms1|seat|server|reportToken|ip/prefix|gateway|dns|nic
```

- `seat`, `server`, `reportToken`, `ip/prefix`, `gateway`, and `dns` configure the corresponding machine settings.
- `nic` selects a network interface by exact name or prefix, for example `enp3s0`, `enp`, or `wlp`. Leave it empty to choose the interface manually after scanning. If a prefix matches more than one interface, the dialog requires a choice.
- `ip/prefix` and `gateway` must be supplied together or left empty.
- Empty fields keep their separators. The 7-field form `xms1|seat|server|reportToken|ip/prefix|gateway|dns` and the legacy 6-field form `xms1|seat|server|ip/prefix|gateway|dns` are still accepted.
