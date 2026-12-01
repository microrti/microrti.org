---
title: "Configure the RTI"
weight: 10
description: "Every setting of the MicroRTI HLA 4 RTI: the TOML RID file, command line options, listeners, Federate Protocol timeouts, logs, and check-config."
---

# Configure the RTI

`microrti`, the server of the MicroRTI HLA 4 RTI, reads its settings from a TOML file and from its
command line. This page lists every setting and shows how to check a file before you start the RTI with
it. It ends with three setups you can copy: a development machine, a shared lab server and a WebSocket
listener behind a reverse proxy.

## Where the settings come from

The standard calls the settings of an RTI its RID, the RTI initialization data. In MicroRTI the RID is a
TOML file that you pass with `--config` (or with the environment variable `MICRORTI_CONFIG`). Without a
file, `microrti` uses its defaults, which come down to one TCP listener on `0.0.0.0:15164` and no
authorisation.

Four rules cover the rest:

* Every key is optional. A key you leave out takes its default.
* A command line option overrides the same setting of the file. `--listen` replaces all the listeners of
  the file instead of adding one.
* A relative path in the file is relative to the directory of the file, not to the directory you start
  `microrti` from.
* A key the RTI does not know is an error: a misspelt key keeps the RTI from starting, where it could
  otherwise go unnoticed.

The file `microrti.example.toml` lists every key with its default, commented out. It is in the release
archives next to the binaries, and in the repository at
[`crates/microrti/microrti.example.toml`](https://github.com/microrti/microrti/blob/main/crates/microrti/microrti.example.toml).

## Check a file before you use it

Here is a small RID:

```toml
# microrti.toml: a small RID to start from
log_level = "info"

# Federate Protocol timeouts, in seconds
rti_timeout_heart = 90
rti_timeout_purge = 300

[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[[listener]]
transport = "ws"
address = "0.0.0.0:8080"
```

`microrti check-config` reads it, fills in the defaults and prints the settings the RTI would run with,
in the same TOML syntax. It starts nothing and opens no port:

```sh
microrti check-config microrti.toml
```

```text
# microrti.toml: the settings are valid. Effective settings:
log_level = "info"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
max_message_size = 67108864
rti_timeout_heart = 90
rti_timeout_purge = 300
# no TLS certificate

[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[[listener]]
transport = "ws"
address = "0.0.0.0:8080"

[authorization]
enabled = false
authorizer = "HLAauthorizer"
# no password
```

`check-config` accepts the same options as the server, so you can see what an override does before you
use it. Here `--listen` replaces both listeners of the file:

```sh
microrti check-config microrti.toml --log-level debug --listen tcp://127.0.0.1:15164 --rti-timeout-heart 120
```

```text
# microrti.toml: the settings are valid. Effective settings:
log_level = "debug"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
max_message_size = 67108864
rti_timeout_heart = 120
rti_timeout_purge = 300
# no TLS certificate

[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"

[authorization]
enabled = false
authorizer = "HLAauthorizer"
# no password
```

When the settings include a password, `check-config` says `# password: set (not shown)` and never
prints it.

## When a file is wrong

A RID the RTI cannot use gives one line on the standard error, naming the key, and the exit status 2.
`microrti check-config` and `microrti --config` behave the same way, so a service manager sees the
failure at start. Some real examples:

```text
microrti: invalid setting `rti_timeout_hart`: unknown setting (known: authorization, listener, log_level, max_message_size, rti_timeout_heart, rti_timeout_purge, service_report_directory, tick_period_ms, tls_certificate_chain, tls_private_key, tls_self_signed)
microrti: invalid setting `tick_period_ms`: 0 ms is out of range: 1 to 60000
microrti: invalid setting `listener`: the tls listener on 0.0.0.0:15165 needs a certificate: set tls_certificate_chain and tls_private_key, or tls_self_signed = true
microrti: invalid setting `listener.address`: `rti.example.org:15164` is not a bind address; write an IP address with an optional port, for example 0.0.0.0:15164, [::]:15164 or 127.0.0.1
microrti: invalid setting `authorization.password_env`: the environment variable MICRORTI_PASSWORD is not set
microrti: cannot read nothere.toml: No such file or directory (os error 2)
```

A TOML syntax error shows the line and column:

```text
microrti: syntax.toml: TOML parse error at line 1, column 13
  |
1 | log_level = info
  |             ^^^^
invalid float, expected `inf`
```

(The value must be quoted: `log_level = "info"`.)

A valid file can still fail at start when a port is taken. That is exit status 1:

```text
microrti: cannot open the listeners: transport error: cannot listen on 127.0.0.1:15164: Address already in use (os error 48)
```

## Every setting

The RID has nine plain keys, any number of `[[listener]]` tables and one `[authorization]` table. This
section groups them by purpose and gives their defaults.

### Listeners

Each `[[listener]]` table opens one listening socket. `transport` is one of four values, and `address`
is an IP address to bind with an optional port.

| `transport` | What federates use | Port when you give none |
| --- | --- | --- |
| `tcp` | `tcp://host:port` | 15164 |
| `tls` | `tls://host:port`, TLS 1.3 | 15165 |
| `ws` | `ws://host:port`, WebSocket | 80 |
| `wss` | `wss://host:port`, secure WebSocket | 443 |

The address accepts `0.0.0.0:15164` (every IPv4 interface), `[::]:15164` (IPv6, brackets when a port
follows), `127.0.0.1` and `localhost:15164`, which is read as `127.0.0.1:15164`. A host name such as
`rti.example.org` is refused, because the RTI binds addresses and does not resolve names. Port 0 lets
the system choose a free port; the RTI prints the port it got (see [the `listening on` lines](#logging)).

With no `[[listener]]` at all, the RTI listens for TCP on `0.0.0.0:15164`, and also for TLS on
`0.0.0.0:15165` when a certificate is configured.

On the command line, `--listen` (or `-l`) takes `[TRANSPORT://]IP[:PORT]` and may be repeated. Without a
transport it means TCP:

```sh
microrti -l tcp://0.0.0.0:15164 -l ws://0.0.0.0:8080
```

### Federate Protocol timeouts

The Federate Protocol (IEEE 1516.1, 12.13) keeps a session alive across broken connections. Two timeouts
on the RTI side decide when the RTI gives up on a quiet federate (Table 31 of the standard):

| Key | Default | Meaning |
| --- | --- | --- |
| `rti_timeout_heart` | 180 | seconds without any message from a federate before its session becomes inactive. The connection is closed; the federate may reconnect and resume the session. |
| `rti_timeout_purge` | 600 | seconds a session may stay inactive. After that it is purged and its federate is lost for the federation execution (4.1.6). |

A dropped connection also makes the session inactive at once, so `rti_timeout_purge` is how long a
federate has to come back after a network failure. Fractions of a second are accepted, and the
upper-case names of the standard (`RTI_TIMEOUT_HEART`, `RTI_TIMEOUT_PURGE`) work as keys too.

Keep `rti_timeout_heart` above the heartbeat interval of your federates. The MicroRTI clients send a
heartbeat after 60 seconds without traffic (`FED_INT_HEART`). An RTI with a shorter heart timeout drops
the connection of every idle federate, which then reconnects and resumes: nothing is lost, but the log
fills with `session resumed` lines. With `--rti-timeout-heart 2` and a chat federate idle for a few
seconds, the log shows this (each log line starts with a UTC timestamp, left out in the excerpts on
this page):

```text
INFO microrti::service: federate joined session=0bc3eacce5454a00 federation=Chat federate=alice
INFO microrti_fedpro::server: session resumed session=0bc3eacce5454a00 resent=0
INFO microrti_fedpro::server: session resumed session=0bc3eacce5454a00 resent=0
INFO microrti_fedpro::server: session resumed session=0bc3eacce5454a00 resent=0
```

### Message size

`max_message_size` is the largest Federate Protocol message the RTI accepts from a federate, in bytes,
header included. The default is 67108864 (64 MiB); the accepted range is 1024 to 4294967295, the most the
4-byte size field of the protocol header can hold.

A message over the limit ends the session of the federate that sent it, and the federate loses its
connection. FOM modules sent with Create or Join Federation Execution count as messages: with
`--max-message-size 2048`, the `chat` example cannot create its room, and the log says why:

```text
WARN microrti::service: session lost session=19fe082df3d6bdef cause=bad message: packet size 2267 exceeds the maximum message size 2048
```

Leave the default unless you have a reason to bound what one federate can send.

### Tick period

`tick_period_ms` (default 100, range 1 to 60000) is how often the RTI does the work that depends on the
wall clock: the periodic reports of the Management Object Model and update rate reduction (6.1.13).
Logical time does not depend on it. You rarely need to change it.

### MOM service report logs

A federate can ask, through the Management Object Model, that its service reports go to a file instead
of to the subscribers of `HLAreportServiceInvocation` (11.5.2). `service_report_directory` is where those
files go, one per federate; the MOM attribute `HLAreportServiceFile` of the federate gives the path. The
default is `microrti-service-reports` in the directory the RTI was started from. The directory is created
when the first log is opened, not before. This setting has no command line option.

### Logging

The log goes to the standard error. `log_level` is `error`, `warn`, `info` (the default), `debug` or
`trace`. At `info` you see listeners, sessions opened, closed and lost, federation executions created
and destroyed, federates joined and resigned. `debug` adds every service call that raised an exception,
which helps while you write a federate:

```text
DEBUG microrti::service: service raised an exception session=2662c5d20be1fe92 service="Destroy Federation Execution" exception=FederatesCurrentlyJoined details=federation execution 'Chat' has joined federates: alice
```

The environment variable `RUST_LOG`, when set, takes over and selects a level per module. This command
keeps the RTI's own lines at `info` and shows only warnings and errors from the Federate Protocol layer:

```sh
RUST_LOG=microrti=info,microrti_fedpro=warn microrti
```

Apart from the log, the RTI writes one `listening on <address>` line per listener on the standard
output once it accepts connections. Scripts read the port from there when they start the RTI on port 0:

```text
listening on tcp://0.0.0.0:15164
listening on ws://0.0.0.0:8080
```

[Watch and operate a federation](/docs/guides/operate/#the-servers-log) explains the log lines one by
one.

### TLS

Three keys give the `tls` and `wss` listeners their certificate:

| Key | Meaning |
| --- | --- |
| `tls_certificate_chain` | PEM file with the certificate chain, leaf certificate first |
| `tls_private_key` | PEM file with its private key (PKCS#8, PKCS#1 or SEC1) |
| `tls_self_signed` | `true` to generate a certificate at every start: encryption without authentication of the RTI |

Give either the first two or the third. [TLS and authorisation](/docs/guides/security/) shows how to make
a certificate and what the federates need.

### Authorisation: the keys handed to the engine

The `[authorization]` table goes to the RTI engine itself (4.1.7, 12.5). Three of its keys are the
engine's settings, and two more tell the server where to read the password from:

| Key | Default | Meaning |
| --- | --- | --- |
| `enabled` | `false` | require authorisation at Connect, Create, Destroy and Join |
| `authorizer` | `"HLAauthorizer"` | the authorisation service; the predefined `HLAauthorizer` of 12.6 is the only one |
| `password` | none | the global password, written in the file |
| `password_env` | none | the name of an environment variable of the RTI process that holds the password |
| `password_file` | none | a file that holds the password; a line end at its end is not part of it |

Give the password in exactly one of the three ways; two at once is an error. With `enabled = true` and no
password the RTI refuses to start, because the `HLAauthorizer` with an empty password would let nobody
in. The details, and what a refused federate sees, are on [TLS and authorisation](/docs/guides/security/).

## Command line options

Each option overrides one setting of the file. There is no option for `service_report_directory`, and
none for the password itself: on the command line you only say where to read it, which keeps it out of
the process list. This is the full help of `microrti` 0.2.2:

```sh
microrti --help
```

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

Ctrl-C or `SIGTERM` stops the RTI. Federates still joined at that moment are lost for their federation
execution, and federation executions are not kept from one run to the next.

## Common setups

Each file below was checked with `microrti check-config` and started.

### Local development

Here the federates and the RTI run on one machine, nothing is reachable from the network, and the
`debug` log shows every exception your federate causes:

```toml
# dev.toml: an RTI for the federates of this machine only
log_level = "debug"

[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"
```

```sh
microrti --config dev.toml
```

Federates connect with the default address, `tcp://localhost:15164`. For a quick session you do not
need a file at all: `microrti --listen tcp://127.0.0.1:15164 --log-level debug` is the same.

### A shared lab server

This is one RTI for the machines of a lab network, on every interface, with TCP for native federates
and WebSocket for those that need it. Quiet federates are dropped sooner than with the defaults, and
service report logs go to a fixed directory:

```toml
# lab.toml: one RTI for the machines of a lab network
log_level = "info"

# A federate that sends nothing for 90 s becomes inactive; 300 s later it is lost.
rti_timeout_heart = 90
rti_timeout_purge = 300

# MOM service report logs (11.5.2), one file per federate that asks for them.
service_report_directory = "/var/lib/microrti/service-reports"

[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[[listener]]
transport = "ws"
address = "0.0.0.0:8080"
```

Federates on other machines use the RTI address `tcp://rti.example.org:15164` or
`ws://rti.example.org:8080`, with the name or address of the server. Anything on the network can connect
to this RTI and read what goes through it. If that is not acceptable, add TLS and a password as shown in
[TLS and authorisation](/docs/guides/security/).

### WebSocket behind a reverse proxy

When federates must come in through HTTPS on port 443, put a reverse proxy in front of a `ws` listener
that only the proxy can reach:

```toml
# proxy.toml: WebSocket only, behind a reverse proxy on the same machine
[[listener]]
transport = "ws"
address = "127.0.0.1:8080"
```

The proxy terminates TLS and forwards the WebSocket upgrade to `127.0.0.1:8080`. The RTI accepts the
WebSocket handshake on any request path, so the proxy can pass a path such as `/hla` through unchanged,
and federates use an address like `wss://rti.example.org/hla`. The MicroRTI clients and `microrti-cli`
accept a path in `ws://` and `wss://` addresses; this ping goes straight to the listener with a path:

```sh
microrti-cli --rti ws://127.0.0.1:8080/hla ping
```

```text
ws://127.0.0.1:8080/hla: connected in 14.515 ms, service round trip 0.426 ms, 15.888 ms in all
```

The proxy configuration itself depends on the proxy you use. It must forward WebSocket upgrade requests,
and its idle timeout should be longer than the heartbeat interval of the federates (60 seconds by
default). A proxy that closes quiet connections sooner makes federates reconnect and resume their
sessions over and over. The RTI sees every federate as coming from the proxy, so the MOM attribute
`HLAfederateHost` holds the proxy's address.

## Next steps

* [TLS and authorisation](/docs/guides/security/): certificates and passwords.
* [Watch and operate a federation](/docs/guides/operate/): `microrti-cli` and the server's log.
* [Install and run the RTI](/docs/start/install/), if you have not started it yet.
