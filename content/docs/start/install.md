---
title: "Install and run the RTI"
seoTitle: "Install an HLA 4 RTI on Linux, macOS or Windows | MicroRTI"
weight: 10
description: "Install the MicroRTI server and microrti-cli on macOS, Windows or Linux, then start the HLA 4 RTI and check it with its administration API."
---

# Install and run the RTI

This page installs MicroRTI, an open-source HLA 4 RTI (IEEE 1516-2025), on macOS, Windows or Linux.
It has two programs: `microrti` runs the RTI server, and `microrti-cli` reads its administration API to
check that it answers, list federation executions and [watch their traffic](/docs/server/operate/). You
can install either one on its own.

## Run the installers

The installers choose the archive for your system and put the executable in the `bin` directory under
`CARGO_HOME`, or under `$HOME/.cargo` by default. Rust is only needed if you build from source.
To choose an archive yourself, see [Download the archives](#download-the-archives).

### macOS and Linux

```sh
curl --proto '=https' --tlsv1.2 -fsSL https://github.com/microrti/microrti/releases/latest/download/microrti-installer.sh | sh
curl --proto '=https' --tlsv1.2 -fsSL https://github.com/microrti/microrti/releases/latest/download/microrti-cli-installer.sh | sh
```

### Windows

Run both installers in PowerShell.

```powershell
powershell -ExecutionPolicy Bypass -Command "irm https://github.com/microrti/microrti/releases/latest/download/microrti-installer.ps1 | iex"
powershell -ExecutionPolicy Bypass -Command "irm https://github.com/microrti/microrti/releases/latest/download/microrti-cli-installer.ps1 | iex"
```

Open a new terminal if you just added the install directory to your `PATH`. Then check the installed versions.

```sh
microrti --version
microrti-cli --version
```

## Download the archives

On the [latest release page](https://github.com/microrti/microrti/releases/latest), choose an archive
named `microrti-<target>.tar.gz` for the server or `microrti-cli-<target>.tar.gz` for the operator tool.
Windows archives end in `.zip`.

| System | x86-64 / Intel | ARM64 | Format |
| --- | --- | --- | --- |
| macOS | `x86_64-apple-darwin` | `aarch64-apple-darwin` (Apple Silicon) | `.tar.gz` |
| Windows | `x86_64-pc-windows-msvc` | `aarch64-pc-windows-msvc` | `.zip` |
| Linux with glibc | `x86_64-unknown-linux-gnu` | `aarch64-unknown-linux-gnu` | `.tar.gz` |
| Linux, statically linked with musl | `x86_64-unknown-linux-musl` | `aarch64-unknown-linux-musl` | `.tar.gz` |

Use the musl archive on Alpine Linux, when you need a Linux binary that does not depend on the system's
shared libraries, or when `ldd --version` shows a glibc older than 2.35 on x86-64 or 2.39 on ARM64. The
installers make the same choice.

Download the archive and the file with the same name ending in `.sha256`. On Apple Silicon, verify and
extract the server archive, then go into the directory it creates:

```sh
shasum -a 256 -c microrti-aarch64-apple-darwin.tar.gz.sha256
tar -xzf microrti-aarch64-apple-darwin.tar.gz
cd microrti-aarch64-apple-darwin
```

```text
microrti-aarch64-apple-darwin.tar.gz: OK
shasum: WARNING: 1 line is improperly formatted
```

The warning comes from the empty last line of the `.sha256` file and is harmless: what counts is `OK`.
On Linux, use `sha256sum -c` with the checksum file.

On Windows, run `Get-FileHash -Algorithm SHA256` with the ZIP file, compare the hash with the one in its
`.sha256` file, then extract the ZIP. The ZIP has no directory of its own: its files land where you
extract it.

From the extracted directory, start the server with `./microrti` on macOS and Linux or `.\microrti.exe`
in PowerShell. You can also copy the executable to a directory on your `PATH`. The server archive
includes `microrti.example.toml` with the settings and their defaults.

> [!WARNING]
> On macOS, an archive downloaded with a web browser is marked as coming from the internet, and so is
> everything extracted from it. The binaries are not notarised by Apple, so macOS refuses to run them.
> Remove the mark from each executable before the first run:
>
> ```sh
> xattr -d com.apple.quarantine microrti
> xattr -d com.apple.quarantine microrti-cli    # in the directory of the microrti-cli archive
> ```
>
> The installers above and an archive downloaded with `curl` do not get the mark, so they need no such
> step.

> [!WARNING]
> The Windows binaries are not signed. On a Windows 11 PC where Smart App Control is on, Windows may refuse to
> run them, above all just after a release: this happened to `microrti.exe` 0.7.3 on the day it came out,
> with the message that an application control policy blocked the file. Smart App Control has no list of
> exceptions, and it can block the programs that Cargo compiles too. On such a PC, the Linux binaries run in WSL.

## Install with Cargo

Cargo builds both programs from crates.io with Rust 1.88 or later.

```sh
cargo install --locked microrti microrti-cli
```

For the example federates `chat` and `restaurant`, which [the five-minute tour](/docs/start/tour/) uses,
run `cargo install --locked microrti-examples`.

## Build from a clone

A clone gives you every program of the repository: the server, `microrti-cli`, and the example
federates `chat` and `restaurant`.

```sh
git clone https://github.com/microrti/microrti
cd microrti
git checkout v0.8.1
cargo build --locked --release -p microrti -p microrti-cli -p microrti-examples --bins
```

Look in `target/release` for `microrti`, `microrti-cli`, `chat` and `restaurant`. On Windows, the
executables end in `.exe`. A debug build, without `--release`, compiles faster and runs slower.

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

`--admin-listen` adds the HTTP administration API, which `microrti-cli` reads. It is off unless you give
it, and its standard port is 15170. On a loopback address, such as `127.0.0.1`, there is nothing else to
set up. Before you open it to other machines, see
[protect the administration API](/docs/server/security/#protect-the-administration-api).

For each listener, the RTI prints one `listening on` line on the standard output, with the port it
really got. Here is one RTI on all four transports and with its administration API, on the loopback
interface, with ports chosen by the system:

```sh
microrti -l tcp://127.0.0.1:0 -l tls://127.0.0.1:0 -l ws://127.0.0.1:0 -l wss://127.0.0.1:0 --tls-self-signed --admin-listen 127.0.0.1:0
```

```text
listening on tcp://127.0.0.1:52844
listening on tls://127.0.0.1:52845
listening on ws://127.0.0.1:52846
listening on wss://127.0.0.1:52847
listening on http://127.0.0.1:52843
```

A federate can use any of the first four addresses as its RTI address; the last one is for
`microrti-cli`. The log goes to the standard error stream; at start-up it looks like this:

```text
2026-12-22T01:03:08.612041Z  INFO microrti: microrti starting version="0.7.2"
2026-12-22T01:03:08.613084Z  INFO microrti::admin: no token is configured for the administration API: one was generated, in a file that only this user can read file=~/.microrti/tokens/admin-127.0.0.1-52843.token
2026-12-22T01:03:08.613462Z  INFO microrti::server: FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: set fom_urls = "none" or fom_url_directory to restrict this when federates outside a trusted network can reach the RTI timeout=30s
2026-12-22T01:03:08.613495Z  INFO microrti::server: federation saves are kept in memory and lost when the RTI stops: set save_directory to keep them in files
2026-12-22T01:03:08.615409Z  INFO microrti::admin: administration API listening endpoint=http://127.0.0.1:52843
2026-12-22T01:03:08.615438Z  INFO microrti::server: RTI listening endpoint=tcp://127.0.0.1:52844
2026-12-22T01:03:08.615441Z  INFO microrti::server: RTI listening endpoint=tls://127.0.0.1:52845
2026-12-22T01:03:08.615442Z  INFO microrti::server: RTI listening endpoint=ws://127.0.0.1:52846
2026-12-22T01:03:08.615444Z  INFO microrti::server: RTI listening endpoint=wss://127.0.0.1:52847
2026-12-22T01:03:08.615744Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:52844 transport=tcp
2026-12-22T01:03:08.615762Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:52847 transport=wss
2026-12-22T01:03:08.615765Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:52845 transport=tls
2026-12-22T01:03:08.615762Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:52846 transport=ws
```

At the default level, `info`, the log records listeners, sessions opened and closed, federation
executions created and destroyed, and federates joining and resigning. It also records failed TLS
handshakes, the same failure from the same address once a minute. A service refused for lack of the right
password is a warning. `--log-level debug` adds every service call that raises an exception. The file named on the second
line holds the token of the administration API, and `microrti-cli` finds it by itself. The log gives its
full path, such as `/Users/you/.microrti/tokens/...`; this page writes `~` for the home directory. The
next two lines describe defaults you may want to change.

The first is about FOM modules. The MicroRTI clients send the content of a module. A federate may
instead name it by a `file:`, `http:` or `https:` URL, and by default the RTI then reads it: any file its
process may read, any address its host can reach. That suits a machine of your own. When federates you
do not trust can reach the RTI, restrict it with `fom_urls = "none"` or `fom_url_directory`
([FOM modules named by URL](/docs/server/fom-urls/)). On a listener that other
hosts can reach, such as `0.0.0.0`, this line is a warning, worded for that case:

```text
2026-12-02T20:45:24.078724Z  WARN microrti::server: FOM modules and MIMs named by file:, http: or https: URL are read wherever they are, for federates of other hosts too: set fom_urls = "none" or fom_url_directory unless every host that reaches the RTI is trusted timeout=30s
```

The second line says that federation saves are kept in memory unless you give the RTI a directory for
them ([Federation saves](/docs/server/federation-saves/)).

> [!NOTE]
> Coming from 0.4? Version 0.5.0 changes three things for an operator. The server now reads the FOM
> modules that federates name by URL, where 0.4 refused them unless `fom_url_directory` was set:
> `fom_urls = "none"` gives back the default of 0.4. A designator without a scheme, such as `Chat.xml`,
> is no longer read, not even under `fom_url_directory`, where you now write `file:Chat.xml`. And a save
> that a 0.4 server wrote in its `save_directory` cannot be restored by 0.5, which writes a new save
> format; see [federation saves](/docs/server/federation-saves/).

If a port is taken, `microrti` stops at once with `cannot open the listeners: ... Address already in
use` and exit status 1. On macOS it also refuses a port that another program already serves on an
overlapping address, such as `0.0.0.0:15164` when `127.0.0.1:15164` is taken.

## Check that it is up

`microrti-cli` talks to the administration API, at the URL given with `--rti`; without it, it tries
`http://127.0.0.1:15170`. With the RTI started above, `health` asks whether the API answers:

```sh
microrti-cli --rti http://127.0.0.1:52843 health
```

```text
ok
```

The exit status is 0 when the API answers and 5 when it does not, with the reason on the standard error,
so it fits in scripts:

```sh
microrti-cli --rti http://127.0.0.1:52843 health && echo the RTI is up
```

```text
ok
the RTI is up
```

`microrti-cli --rti http://127.0.0.1:52843 federations list` goes one step further and lists the
federation executions. On a fresh RTI it prints `no federation executions` on the standard error, so a
script that reads the standard output gets nothing, and the exit status is 0. `server info` shows the
version, the listeners and the counts of sessions and federates. `page` opens the
[administration page](/docs/server/admin-page/) of the RTI in your browser.
[Watch and operate a federation](/docs/server/operate/) covers the other commands.

To check a Federate Protocol listener itself, whether or not the API is on, `ping --fedpro` opens a
session, connects, disconnects, and tells you how long it took:

```sh
microrti-cli ping --fedpro tcp://127.0.0.1:52844
```

```text
tcp://127.0.0.1:52844: connected in 1.769 ms, disconnected in 0.472 ms, 2.241 ms in all
```

The same works on the other transports, `wss://127.0.0.1:52847` for example. Without `microrti-cli`,
the `listening on` lines tell you that the listeners are open.

> [!NOTE]
> Coming from 0.5? `microrti-cli` 0.6 is a client of the administration API and never joins a
> federation execution. `--rti` is now the URL of that API, so start the server with `--admin-listen`.
> `ping` without `--fedpro` asks the API. The old commands have new names: `list` is `federations list`,
> `members` is `federates list` and `monitor` is `federation watch`. `send` is gone. See
> [Watch and operate a federation](/docs/server/operate/).

> [!NOTE]
> Coming from 0.6? Every request to the administration API now needs a token, on a loopback address too.
> Update `microrti-cli` along with the server and your commands stay the same. A script that calls the API
> by other means must send the token: see
> [coming from 0.6](/docs/server/security/#coming-from-06).

## Check a configuration file

The settings of the RTI (its RTI initialization data, or RID) can come from a TOML file given with
`--config FILE` or the environment variable `MICRORTI_CONFIG`. Command line options take precedence over
the file. `microrti check-config` validates the settings and prints the effective ones without starting
anything; with no file, it shows the defaults. Here a `microrti.toml` keeps the RTI on the loopback
interface and shortens one timeout:

```toml
log_level = "info"
rti_timeout_purge = 120
[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"
```

```sh
microrti check-config microrti.toml
```

The output starts like this, and goes on with every other setting and its value:

```text
# microrti.toml: the settings are valid. Effective settings:
name = "microrti"
log_level = "info"
...
rti_timeout_purge = 120
...
[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"
```

A key the RTI does not know is an error, so a misspelt setting does not go unnoticed. The same message
stops `microrti --config` before it opens any port, with exit status 2:

```text
microrti: invalid setting `log_levle`: unknown setting (known: admin, authorization, federate_host_names, fom_url_directory, fom_url_root_certificates, fom_url_timeout, fom_urls, listener, log_level, max_message_size, name, rti_timeout_heart, rti_timeout_purge, save_directory, service_report_directory, tick_period_ms, tls_certificate_chain, tls_handshakes_per_address, tls_private_key, tls_self_signed, websocket_allowed_origins)
```

[Configure the RTI](/docs/server/configure/) describes every setting, and
[its list of command line options](/docs/server/configure/#command-line-options) gives each option of
`microrti`. `microrti --help` prints them too.

## Stop the RTI

Press Ctrl-C in its terminal. On macOS and Linux, you can also send SIGTERM with `kill PID`. The RTI
closes its listeners and logs a summary before it exits with status 0.

```text
2026-12-02T20:45:15.851966Z  INFO microrti: shutdown requested signal="SIGTERM"
2026-12-02T20:45:15.852220Z  INFO microrti::server: RTI stopped
2026-12-02T20:45:15.852235Z  INFO microrti: microrti stopped sessions=3 calls=9 callbacks=3
```

Federation executions live in the memory of the RTI process, so they end with it; federation saves too,
unless the RTI has a `save_directory`. Stop the federates first: a federate built on the Rust client
whose RTI disappears tries to resume its session for up to 600 seconds (the client setting
`FED_TIMEOUT_RECONNECT`) before it reports the connection lost.

## Ports and firewalls

The standard Federate Protocol ports are 15164 for TCP and 15165 for TLS. When the RTI has a certificate
and no listener is configured, it listens on both. The administration API, when you turn it on, uses
15170. In your firewall, open the ports of the listeners you configure and nothing else; keep the API on
the loopback interface unless you give it HTTPS and tokens
([protect the administration API](/docs/server/security/#protect-the-administration-api)).

To write the settings down in a file, see [Configure the RTI](/docs/server/configure/); for certificates,
encrypted transports and passwords, see [TLS and authorisation](/docs/server/security/).

## Next steps

* [A five-minute tour](/docs/start/tour/): two federates on the RTI you just installed.
* [Your first federate in Rust](/docs/start/first-federate-rust/) or
  [in Python](/docs/start/first-federate-python/).
* [Configure the RTI](/docs/server/configure/) with a RID file.
* [Watch and operate a federation](/docs/server/operate/) with `microrti-cli`.
