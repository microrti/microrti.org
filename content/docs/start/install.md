---
title: "Install and run the RTI"
weight: 20
description: "Get the MicroRTI server from a static Linux binary, cargo install or a clone, then start, check and stop the HLA 4 RTI and find its default ports."
---

# Install and run the RTI

`microrti` is the RTI server of MicroRTI, an HLA 4 Run-Time Infrastructure (IEEE Std 1516.1-2025).
Federates, the programs that make up a simulation, reach it over the standard Federate Protocol. This
page shows the three ways to install it, then how to start it, check that it answers, validate a
configuration file and stop it.

## Choose a way to install

| Way | What you need | What you get |
| --- | --- | --- |
| [Release archive](#download-a-release-binary-linux) | Linux on x86-64 or ARM64 | `microrti` and `microrti-cli`, statically linked |
| [`cargo install microrti`](#install-with-cargo) | Rust 1.88 or later | `microrti` only |
| [Build from a clone](#build-from-a-clone) | git, Rust 1.88 or later | `microrti`, `microrti-cli` and the examples `chat` and `restaurant` |

`microrti-cli`, the operator tool, is part of the `microrti-examples` crate, which is not published on
crates.io: take it from a release archive or build it from a clone.

## Download a release binary (Linux)

The [v0.2.2 release](https://github.com/microrti/microrti/releases/tag/v0.2.2) on GitHub has two
archives, one per architecture, each with a `.sha256` file:

| Machine | Archive |
| --- | --- |
| x86-64 | `microrti-0.2.2-x86_64-unknown-linux-musl.tar.gz` |
| ARM64 (aarch64) | `microrti-0.2.2-aarch64-unknown-linux-musl.tar.gz` |

Download the archive and its checksum, check it, and extract it:

```sh
VERSION=0.2.2
TARGET=x86_64-unknown-linux-musl     # aarch64-unknown-linux-musl on ARM64
curl -fLO https://github.com/microrti/microrti/releases/download/v$VERSION/microrti-$VERSION-$TARGET.tar.gz
curl -fLO https://github.com/microrti/microrti/releases/download/v$VERSION/microrti-$VERSION-$TARGET.tar.gz.sha256
sha256sum -c microrti-$VERSION-$TARGET.tar.gz.sha256
tar xzf microrti-$VERSION-$TARGET.tar.gz
```

`sha256sum -c` must print:

```text
microrti-0.2.2-x86_64-unknown-linux-musl.tar.gz: OK
```

The archive holds one directory:

```text
microrti-0.2.2-x86_64-unknown-linux-musl/
microrti-0.2.2-x86_64-unknown-linux-musl/CHANGELOG.md
microrti-0.2.2-x86_64-unknown-linux-musl/LICENSE
microrti-0.2.2-x86_64-unknown-linux-musl/microrti.example.toml
microrti-0.2.2-x86_64-unknown-linux-musl/microrti-cli
microrti-0.2.2-x86_64-unknown-linux-musl/README.md
microrti-0.2.2-x86_64-unknown-linux-musl/NOTICE
microrti-0.2.2-x86_64-unknown-linux-musl/microrti
```

`microrti` is the server and `microrti-cli` the operator tool. Both are linked statically against musl,
so they need no shared library from the system. `microrti.example.toml` is a configuration file that
lists every setting with its default.

Run them from the directory, or copy them to a directory on your `PATH`:

```sh
cd microrti-$VERSION-$TARGET
sudo install -m 755 microrti microrti-cli /usr/local/bin/
```

## Install with Cargo

On macOS, or on Linux if you would rather build it yourself, Cargo builds the server from the crate
published on crates.io. It needs Rust 1.88 or later (`rustc --version` tells you which one you have).

```sh
cargo install microrti
```

Cargo compiles about 160 crates in release mode; on an eight-core laptop that took 1 minute 20 seconds.
It ends with:

```text
   Installed package `microrti v0.2.2` (executable `microrti`)
```

The binary goes to the `bin` directory of Cargo's install root, `~/.cargo/bin` unless you changed it.
Check it:

```sh
microrti --version
```

```text
microrti 0.2.2
```

This installs the server only. For `microrti-cli`, use a release archive or a clone.

## Build from a clone

A clone gives you every program of the repository: the server, `microrti-cli`, and the example
federates `chat` and `restaurant`.

```sh
git clone https://github.com/microrti/microrti
cd microrti
git checkout v0.2.2          # the release; leave this out to build the development branch
cargo build --release -p microrti -p microrti-examples --bins
```

The binaries are in `target/release`: `microrti`, `microrti-cli`, `chat` and `restaurant`. For a quick
try, a debug build (`cargo build` without `--release`) is faster to compile; the
[five-minute tour](/docs/start/#see-it-work-in-five-minutes) uses one.

## Start the RTI

With no option and no configuration file, `microrti` listens for plain TCP on port 15164 of every
network interface (`0.0.0.0:15164`), with authorisation switched off:

```sh
microrti
```

`--listen` (short form `-l`) replaces the default listener. Its value is `[TRANSPORT://]IP[:PORT]`, and
you can give it several times:

| Transport | Scheme | Standard port |
| --- | --- | --- |
| TCP | `tcp` (the default) | 15164 |
| TLS 1.3 | `tls` | 15165 |
| WebSocket | `ws` | 80 |
| Secure WebSocket | `wss` | 443 |

A missing port is the standard port of the transport. Port 0 lets the system choose a free one, which is
handy in scripts and tests. `tls` and `wss` need a certificate: `--tls-cert` and `--tls-key` with your
own PEM files, or `--tls-self-signed` for encryption without authentication of the RTI. Without one,
`microrti` refuses to start (exit status 2) and names the settings to add.

For each listener, the RTI prints one `listening on` line on the standard output, with the port it
really got. Here is one RTI on all four transports, on the loopback interface, with ports chosen by the
system:

```sh
microrti -l tcp://127.0.0.1:0 -l tls://127.0.0.1:0 -l ws://127.0.0.1:0 -l wss://127.0.0.1:0 --tls-self-signed
```

```text
listening on tcp://127.0.0.1:65128
listening on tls://127.0.0.1:65129
listening on ws://127.0.0.1:65130
listening on wss://127.0.0.1:65131
```

A federate can use any of these addresses as its RTI address. The log goes to the standard error
stream; at start-up it looks like this:

```text
2026-12-01T17:51:53.701821Z  INFO microrti: microrti starting version="0.2.2"
2026-12-01T17:51:53.702566Z  INFO microrti::server: RTI listening endpoint=tcp://127.0.0.1:65128
2026-12-01T17:51:53.702592Z  INFO microrti::server: RTI listening endpoint=tls://127.0.0.1:65129
2026-12-01T17:51:53.702602Z  INFO microrti::server: RTI listening endpoint=ws://127.0.0.1:65130
2026-12-01T17:51:53.702611Z  INFO microrti::server: RTI listening endpoint=wss://127.0.0.1:65131
2026-12-01T17:51:53.702650Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:65131 transport=wss
2026-12-01T17:51:53.702654Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:65129 transport=tls
2026-12-01T17:51:53.702681Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:65128 transport=tcp
2026-12-01T17:51:53.702684Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:65130 transport=ws
```

At the default level, `info`, the log records listeners, sessions opened and closed, federation
executions created and destroyed, and federates joining and resigning. `--log-level debug` adds every
service call that raises an exception.

If a port is taken, `microrti` stops at once with `cannot open the listeners: ... Address already in
use` and exit status 1.

## Check that it is up

`microrti-cli ping` connects to the RTI, makes one service call, disconnects, and tells you how long it
took. With the RTI started above:

```sh
microrti-cli --rti tcp://127.0.0.1:62882 ping
```

```text
tcp://127.0.0.1:62882: connected in 2.456 ms, service round trip 0.39 ms, 3.514 ms in all
```

The same works on the other transports, `--rti wss://127.0.0.1:62885` for example. Without `--rti`,
`microrti-cli` tries `tcp://localhost:15164`. The exit status is 0 when the RTI answers and 1 when it
does not, with the reason on the standard error, so it fits in scripts:

```sh
microrti-cli ping && echo the RTI is up
```

`microrti-cli list` goes one step further and lists the federation executions; on a fresh RTI it says
that there are none. [Watch and operate a federation](/docs/guides/operate/) covers the other commands.
If you installed only the server with Cargo, you have no `microrti-cli`: the `listening on` lines tell
you that the listeners are open.

## Check a configuration file

The settings of the RTI (its RTI initialization data, or RID) can come from a TOML file given with
`--config FILE` or the environment variable `MICRORTI_CONFIG`. Command line options take precedence over
the file. `microrti check-config` validates the settings and prints the effective ones without starting
anything. With no file, it shows the defaults:

```sh
microrti check-config
```

```text
# defaults and options: the settings are valid. Effective settings:
log_level = "info"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
max_message_size = 67108864
rti_timeout_heart = 180
rti_timeout_purge = 600
# no TLS certificate

[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[authorization]
enabled = false
authorizer = "HLAauthorizer"
# no password
```

Give it a file to check, here a `microrti.toml` that keeps the RTI on the loopback interface and
shortens one timeout:

```toml
log_level = "info"
rti_timeout_heart = 60
[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"
```

```sh
microrti check-config microrti.toml
```

```text
# microrti.toml: the settings are valid. Effective settings:
log_level = "info"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
max_message_size = 67108864
rti_timeout_heart = 60
rti_timeout_purge = 600
# no TLS certificate

[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"

[authorization]
enabled = false
authorizer = "HLAauthorizer"
# no password
```

A key the RTI does not know is an error, so a misspelt setting does not go unnoticed. The same message
stops `microrti --config` before it opens any port, with exit status 2:

```text
microrti: invalid setting `log_levle`: unknown setting (known: authorization, listener, log_level, max_message_size, rti_timeout_heart, rti_timeout_purge, service_report_directory, tick_period_ms, tls_certificate_chain, tls_private_key, tls_self_signed)
```

## All the options

This is `microrti --help` of version 0.2.2:

```text
microrti: an HLA 4 Run-Time Infrastructure (IEEE Std 1516.1-2025).

Hosts one RTI and serves federates over the standard HLA Federate Protocol: plain TCP, TLS 1.3,
WebSocket and secure WebSocket. Without any option it listens for TCP on 0.0.0.0:15164.

The settings come from a RID file in TOML (see microrti.example.toml for every key) and from the
options below, which take precedence over the file. The log goes to the standard error stream; the
addresses the RTI listens on are also printed to the standard output, one `listening on <address>`
line per listener. Ctrl-C or SIGTERM stops the RTI in an orderly way.

Usage: microrti [OPTIONS] [COMMAND]

Commands:
  run           Start the RTI (the default when no command is given)
  check-config  Validate a RID and print the effective settings, without starting anything
  help          Print this message or the help of the given subcommand(s)

Options:
  -c, --config <FILE>
          RID file (TOML); without it the defaults apply
          
          [env: MICRORTI_CONFIG=]

  -l, --listen <[TRANSPORT://]IP[:PORT]>
          Listen on this address instead of the listeners of the RID; may be given several times. TRANSPORT is tcp (default), tls, ws or wss; a missing port is the standard port of the transport (15164, 15165, 80, 443); port 0 lets the system choose

      --tls-cert <FILE>
          PEM file with the certificate chain of the tls and wss listeners (leaf certificate first)

      --tls-key <FILE>
          PEM file with the private key of the certificate

      --tls-self-signed
          Generate a self-signed certificate at start: encryption without authentication of the RTI

      --rti-timeout-heart <SECONDS>
          RTI_TIMEOUT_HEART: a session whose federate was silent for this long becomes inactive and may be resumed [default: 180]

      --rti-timeout-purge <SECONDS>
          RTI_TIMEOUT_PURGE: a session inactive for this long is purged and its federate lost [default: 600]

      --max-message-size <BYTES>
          Largest message accepted from a federate [default: 67108864]

      --tick-period-ms <MILLISECONDS>
          Period of the RTI's wall-clock driven work [default: 100]

      --authorization <true|false>
          Require authorization (the HLAauthorizer with a global password) or switch it off
          
          [possible values: true, false]

      --password-env <VARIABLE>
          Take the password from this environment variable

      --password-file <FILE>
          Take the password from this file (the line end at its end is not part of the password)

      --log-level <LEVEL>
          error, warn, info, debug or trace [default: info]; RUST_LOG, when set, selects per module

  -h, --help
          Print help (see a summary with '-h')

  -V, --version
          Print version

Examples:
  microrti                                   TCP on 0.0.0.0:15164, no authorization
  microrti --config /etc/microrti.toml       settings from a RID file
  microrti -l tcp://127.0.0.1:0              loopback only, port chosen by the system
  microrti -l tcp://0.0.0.0:15164 -l tls://0.0.0.0:15165 --tls-cert chain.pem --tls-key key.pem
  microrti -l wss://[::]:8443 --tls-self-signed
  microrti --authorization true --password-env RTI_PASSWORD
  microrti check-config microrti.toml        validate a RID and print the effective settings

A federate reaches the RTI with the RTI address tcp://HOST:15164 (or tls://, ws://, wss://).
```

## Stop the RTI

Press Ctrl-C in its terminal, or send it SIGTERM (`kill PID`). The RTI closes its listeners and logs a
summary before it exits with status 0:

```text
2026-12-01T17:14:25.359273Z  INFO microrti: shutdown requested signal="SIGTERM"
2026-12-01T17:14:25.359516Z  INFO microrti::server: RTI stopped
2026-12-01T17:14:25.359538Z  INFO microrti: microrti stopped sessions=5 calls=15 callbacks=5
```

Federation executions live in the memory of the RTI process, so they end with it. Stop the federates
first: a federate built on the Rust client whose RTI disappears tries to resume its session for up to
600 seconds (the client setting `FED_TIMEOUT_RECONNECT`) before it reports the connection lost.

## Ports and firewalls

The standard Federate Protocol ports are 15164 for TCP and 15165 for TLS. When the RTI has a certificate
and no listener is configured, it listens on both. In your firewall, open the ports of the listeners
you configure and nothing else.

To write the settings down in a file, see [Configure the RTI](/docs/guides/configure/); for certificates,
encrypted transports and passwords, see [TLS and authorisation](/docs/guides/security/).

## Next steps

* [Your first federate in Rust](/docs/start/first-federate-rust/) or
  [in Python](/docs/start/first-federate-python/).
* [Configure the RTI](/docs/guides/configure/) with a RID file.
* [Watch and operate a federation](/docs/guides/operate/) with `microrti-cli`.
