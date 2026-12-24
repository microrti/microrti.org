---
aliases: ["/docs/guides/configure/"]
title: "Configure the RTI"
keywords: "configuration, RID, TOML, settings"
seoTitle: "HLA RTI configuration: RID file and options | MicroRTI"
weight: 10
description: "Every setting of the MicroRTI HLA 4 RTI: the TOML RID file, command line options, listeners, timeouts, saves, logs, the administration API and check-config."
---

# Configure the RTI

`microrti`, the server of the MicroRTI HLA 4 RTI, reads its settings from a TOML file and from its
command line. This page lists every setting and shows how to check a file before you start the RTI with
it. It ends with three setups you can copy: a development machine, a shared lab server and a WebSocket
listener behind a reverse proxy.

## Where the settings come from

The standard calls the settings of an RTI its RID, the RTI initialization data. In MicroRTI the RID is a
TOML file that you pass with `--config` (or with the environment variable `MICRORTI_CONFIG`). Without a
file, `microrti` uses its defaults, which come down to one TCP listener on `0.0.0.0:15164`, no
authorisation and no administration API.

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
name = "microrti"
log_level = "info"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
# no save_directory: federation saves are kept in memory, lost when the RTI stops
fom_urls = "all"
# FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: restrict with fom_urls = "none" or fom_url_directory
fom_url_timeout = 30
# no fom_url_root_certificates: https servers are verified against the trust store of the system
federate_host_names = "addresses"
websocket_allowed_origins = []
max_message_size = 67108864
rti_timeout_heart = 90
rti_timeout_purge = 300
# no TLS certificate
tls_handshakes_per_address = 512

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

[admin]
# no listen: the administration API is off
# no reader token
# no admin token
allowed_origins = []
last_values = 100000
event_log_capacity = 10000
# no event_log_directory: the events are kept in memory only
event_log_files_to_keep = 10
event_log_max_file_size_mb = 100
trace_directory = "traces"
page = true
```

`check-config` accepts the same options as the server, so you can see what an override does before you
use it. Here `--listen` replaces both listeners of the file:

```sh
microrti check-config microrti.toml --log-level debug --listen tcp://127.0.0.1:15164 --rti-timeout-heart 120
```

```text
# microrti.toml: the settings are valid. Effective settings:
name = "microrti"
log_level = "debug"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
# no save_directory: federation saves are kept in memory, lost when the RTI stops
fom_urls = "all"
# FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: restrict with fom_urls = "none" or fom_url_directory
fom_url_timeout = 30
# no fom_url_root_certificates: https servers are verified against the trust store of the system
federate_host_names = "addresses"
websocket_allowed_origins = []
max_message_size = 67108864
rti_timeout_heart = 120
rti_timeout_purge = 300
# no TLS certificate
tls_handshakes_per_address = 512

[[listener]]
transport = "tcp"
address = "127.0.0.1:15164"

[authorization]
enabled = false
authorizer = "HLAauthorizer"
# no password

[admin]
# no listen: the administration API is off
# no reader token
# no admin token
allowed_origins = []
last_values = 100000
event_log_capacity = 10000
# no event_log_directory: the events are kept in memory only
event_log_files_to_keep = 10
event_log_max_file_size_mb = 100
trace_directory = "traces"
page = true
```

When the settings include a password, `check-config` says `# password: set (not shown)` and never
prints it.

## When a file is wrong

A RID the RTI cannot use gives one line on the standard error, naming the key, and the exit status 2.
`microrti check-config` and `microrti --config` behave the same way, so a service manager sees the
failure at start. Some real examples:

```text
microrti: invalid setting `rti_timeout_hart`: unknown setting (known: admin, authorization, federate_host_names, fom_url_directory, fom_url_root_certificates, fom_url_timeout, fom_urls, listener, log_level, max_message_size, name, rti_timeout_heart, rti_timeout_purge, save_directory, service_report_directory, tick_period_ms, tls_certificate_chain, tls_handshakes_per_address, tls_private_key, tls_self_signed, websocket_allowed_origins)
microrti: invalid setting `tick_period_ms`: 0 ms is out of range: 1 to 60000
microrti: invalid setting `listener`: the tls listener on 0.0.0.0:15165 needs a certificate: set tls_certificate_chain and tls_private_key, or tls_self_signed = true
microrti: invalid setting `listener.address`: `rti.example.org:15164` is not a bind address; write an IP address with an optional port, for example 0.0.0.0:15164, [::]:15164 or 127.0.0.1
microrti: invalid setting `authorization.password_env`: the environment variable MICRORTI_PASSWORD is not set
microrti: invalid setting `save_directory`: cannot write in the directory ro: Permission denied (os error 13)
microrti: invalid setting `fom_url_directory`: nothere is not a directory the RTI can use: No such file or directory (os error 2)
microrti: invalid setting `fom_urls`: `some` is not accepted: all (every file, http and https URL) or none; to read the files of one directory, set fom_url_directory instead
microrti: cannot read nothere.toml: No such file or directory (os error 2)
```

A TOML syntax error shows the line and column. A string written without quotes is the most common one,
and the RTI adds a hint, since TOML's own message does not help much:

```text
microrti: syntax.toml: TOML parse error at line 1, column 13
  |
1 | log_level = info
  |             ^^^^
invalid float, expected `inf`
hint: `log_level` takes a string, written in quotes: log_level = "info"
```

When the line holds a password (here `password = secret word` in the `[authorization]` table), the
error leaves the line out and the hint does not repeat the value:

```text
microrti: auth.toml: TOML parse error at line 3, column 12: string values must be quoted, expected literal string (the line is not shown, since it holds a secret)
hint: `password` takes a string, written in quotes: password = "..."
```

A valid file can still fail at start when a port is taken. That is exit status 1:

```text
microrti: cannot open the listeners: transport error: cannot listen on 127.0.0.1:55651: Address already in use (os error 48)
```

On macOS the system lets a second program listen on `127.0.0.1:15164` while another listens on
`0.0.0.0:15164`, and each then gets part of the connections. `microrti` checks for that before it
listens and refuses, here started on `0.0.0.0` while another RTI held the same port on `127.0.0.1`:

```text
microrti: cannot open the listeners: transport error: cannot listen on 0.0.0.0:55651: another socket listens on 127.0.0.1:55651, which shares the port with it (Address already in use (os error 48))
```

It checks the loopback and wildcard addresses of IPv4 and IPv6, not every address of the machine, and
only on macOS: Linux refuses such a listener by itself. Restarting the RTI on its port while connections
of the previous run are still closing works as before.

Windows also lets two programs share a port in this way, unless one of them asks for the exclusive use of
it. The listeners of `microrti` ask for it, those for federates since 0.7.3 and that of the administration
API since 0.8.0 (on macOS too), and the second RTI is refused, on every
address of the machine. Here it is started on `127.0.0.1` while another RTI holds the port on `0.0.0.0`:

```text
microrti: cannot open the listeners: transport error: cannot listen on 127.0.0.1:15999: An attempt was made to access a socket in a way forbidden by its access permissions. (os error 10013)
```

## Every setting

The RID has eighteen plain keys, any number of `[[listener]]` tables, an `[authorization]` table and an
`[admin]` table. This section groups them by purpose and gives their defaults.

### Listeners

Each `[[listener]]` table opens one listening socket. `transport` is `tcp`, `tls`, `ws` or `wss`, and
`address` is an IP address to bind with an optional port. The address federates use and the port of
each transport when you give none are in [transports and ports](/docs/server/#transports-and-ports).

The address accepts `0.0.0.0:15164` (every IPv4 interface), `[::]:15164` (IPv6, brackets when a port
follows), `127.0.0.1` and `localhost:15164`, which is read as `127.0.0.1:15164`. A host name such as
`rti.example.org` is refused, because the RTI binds addresses and does not resolve names. Port 0 lets
the system choose a free port; the RTI prints the port it got (see [the `listening on` lines](/docs/server/logs-and-troubleshooting/#where-the-log-goes)).

With no `[[listener]]` at all, the RTI listens for TCP on `0.0.0.0:15164`, and also for TLS on
`0.0.0.0:15165` when a certificate is configured.

On the command line, `--listen` (or `-l`) takes `[TRANSPORT://]IP[:PORT]` and may be repeated. Without a
transport it means TCP:

```sh
microrti -l tcp://0.0.0.0:15164 -l ws://0.0.0.0:8080
```

`websocket_allowed_origins` (`--websocket-allowed-origin`, repeatable) lists the web pages allowed to
reach the `ws` and `wss` listeners; it is empty by default. Its format and its checks are in
[browser pages and WebSocket listeners](/docs/server/security/#browser-pages-and-websocket-listeners).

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

Keep `rti_timeout_heart` well above the heartbeat interval of every federate. A federate sends a
heartbeat after `FED_INT_HEART` seconds without traffic; the default in Table 32 is 60 seconds, and the
MicroRTI clients use it. An RTI whose heart timeout is not clearly longer drops the connection of idle
federates, which then reconnect and resume: nothing is lost, but the log fills with `session resumed`
lines. The default, 180 seconds, leaves room for three heartbeats. With `--rti-timeout-heart 2` and a
chat federate idle for eight seconds, the log shows this (each log line starts with a UTC timestamp,
left out in the excerpts on this page):

```text
INFO microrti::service: federate joined session=950a936a135b6f1e federation=Chat federate=alice federate_type=chat
INFO microrti_fedpro::server: session resumed session=950a936a135b6f1e resent=0
INFO microrti_fedpro::server: session resumed session=950a936a135b6f1e resent=0
INFO microrti_fedpro::server: session resumed session=950a936a135b6f1e resent=0
INFO microrti_fedpro::server: session resumed session=950a936a135b6f1e resent=0
```

### Message size

`max_message_size` is the largest Federate Protocol message the RTI accepts from a federate, in bytes,
header included. The default is 67108864 (64 MiB); the accepted range is 1024 to 4294967295, the most the
4-byte size field of the protocol header can hold.

A service call over the limit is not executed. The RTI reads the message to its end without keeping
it and answers with the exception `RTIinternalError`, which names the size, the limit and the setting;
the session goes on, so the federate can still make smaller calls. FOM modules sent with Create or Join
Federation Execution count: with `--max-message-size 2048`, the `chat` example cannot create its room.
It prints

```text
chat: cannot create federation execution Chat: RTIinternalError: the HLA_CALL_REQUEST of 2267 bytes exceeds the maximum message size of the RTI (2048 bytes, RID setting max_message_size); the call was not executed
```

and the RTI logs

```text
WARN microrti_fedpro::server: HLA_CALL_REQUEST larger than max_message_size dropped; the call is refused session=e54e89a1851b14e8 size=2267 max=2048
```

The standard sets no size limit (12.13.4.5); the limit and this answer are MicroRTI's. WebSocket is the
exception: over `ws` and `wss`, a message more than 1 MiB above the limit cannot be skipped, because the
WebSocket layer holds a whole message in memory. The RTI then ends the session as for a bad message. The
federate cannot resume it, gets Connection Lost and, if it was joined, is lost to its federation
execution.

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

### Federation saves

Where the RTI keeps its part of a federation save (`save_directory`, `--save-directory`) has a page of its
own: [Federation saves](/docs/server/federation-saves/).

### Names of the federates' computers

`federate_host_names` (`--federate-host-names`) chooses what the MOM attribute `HLAfederateHost` says of each
federate. Every federate may read it.

| Value | `HLAfederateHost` holds |
| --- | --- |
| `"addresses"` (default) | the IP address the federate connects from |
| `"local"` | the name of the RTI's computer for the federates on it, the address for the others; no network request |
| `"dns"` | the same, and for the other computers the name the DNS gives their address, kept only when the name leads back to it |

With `"dns"`, the first session from a new address waits one second at most for the answer, then shows the
address. Behind an address translation or a proxy, several computers have the same name.

### FOM modules named by URL

Which FOM modules and MIMs named by URL the RTI reads (`fom_urls`, `fom_url_directory`, `fom_url_timeout`,
`fom_url_root_certificates`) has a page of its own: [FOM modules named by URL](/docs/server/fom-urls/).

### Logging

The log goes to the standard error. Two settings choose what it holds:

| Setting | Default | Meaning |
| --- | --- | --- |
| `log_level`, `--log-level` | `info` | `error`, `warn`, `info`, `debug` or `trace` |
| the environment variable `RUST_LOG` | not set | a filter that selects a level per module, for example `microrti=info,microrti_fedpro=warn`; when it is valid, it takes over from `log_level` |

A `RUST_LOG` value that is not a filter is ignored, and `log_level` applies. This command keeps the RTI's
own lines at `info` and shows only warnings and errors from the Federate Protocol layer:

```sh
RUST_LOG=microrti=info,microrti_fedpro=warn microrti
```

A running server takes a new filter, in the same syntax, from `microrti-cli server log FILTER`. It holds
until the RTI stops.

The log has no setting for its format or its destination: redirect the standard error to keep it in a
file. [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/) explains what each level shows,
the lines from start to stop, and what happens when nobody reads the log.

### TLS

Three keys give the `tls` and `wss` listeners their certificate:

| Key | Meaning |
| --- | --- |
| `tls_certificate_chain` | PEM file with the certificate chain, leaf certificate first |
| `tls_private_key` | PEM file with its private key, not encrypted (PKCS#8, PKCS#1 or SEC1; RSA, ECDSA on P-256 or P-384, or Ed25519) |
| `tls_self_signed` | `true` to generate a certificate at every start: encryption without authentication of the RTI |

Give either the first two or the third. The leaf certificate must be X.509 version 3, and an elliptic
curve key must name its curve. `check-config` and the start of the RTI check that TLS can use both files
and say what to change when it cannot. [TLS and authorisation](/docs/server/security/) shows how to make
a certificate, the errors you may meet, and what the federates need.

`tls_handshakes_per_address` (`--tls-handshakes-per-address`, default 512) is how many connections one address
may have on the `tls` and `wss` listeners together before the first message of their federate. One more is
served at once, and the oldest of that address is dropped, so that a peer that opens connections and stalls
makes no federate wait. An IPv6 network of 64 bits counts as one address. Federates behind one address
translation or proxy share the number: raise it if more of them may connect at the same moment.

### Authorisation: the keys handed to the engine

The `[authorization]` table goes to the RTI engine itself (4.1.7, 12.5):

| Key | Default | Meaning |
| --- | --- | --- |
| `enabled` | `false` | require authorisation at Connect, Create, Destroy and Join |
| `authorizer` | `"HLAauthorizer"` | the authorisation service; the predefined `HLAauthorizer` of 12.6 is the only one |
| `password`, `password_env`, `password_file` | none | the global password, from one of three sources |

The table `[authorization.federation_passwords]` gives a federation execution a password of its own.
[TLS and authorisation](/docs/server/security/#start-the-rti-with-tls-and-a-password) explains the
password sources and their errors, and
[a password per federation execution](/docs/server/security/#a-password-per-federation-execution) the
second table.

### Administration API

The `[admin]` table configures the HTTP administration API that `microrti-cli` reads
([watch and operate a federation](/docs/server/operate/); every operation is in the
[reference of the API](/docs/reference/admin-api/)). It is off until `listen` is set: no port is opened
and nothing is recorded. The plain key `name`, `"microrti"` by default, is the name the API shows
for this RTI, to tell several apart.

| Key | Default | Meaning |
| --- | --- | --- |
| `listen` | off | `"IP:PORT"` or `"http://IP:PORT"`, or `"https://IP:PORT"` with the certificate of the `tls` and `wss` listeners; the default port is 15170 |
| `reader_token_file`, `reader_token_env` | none | the token of the role reader, which reads everything, from a file or an environment variable |
| `admin_token_file`, `admin_token_env` | none | the token of the role admin, which also acts; when neither token is set, the RTI generates this one |
| `allowed_origins` | `[]` | browser origins allowed to call the API; a request with another `Origin` header is refused. Put the public origin of a reverse proxy here too |
| `last_values` | `100000` | attribute values the last-value cache keeps; 0 turns it off |
| `event_log_capacity` | `10000` | events kept in memory |
| `event_log_directory` | none | a directory where every event is also written as one JSON line, in `events-<start time>-<n>.jsonl` files |
| `event_log_files_to_keep` | `10` | event files kept |
| `event_log_max_file_size_mb` | `100` | the size at which an event file is closed and the next one started |
| `page` | `true` | whether the server has the [administration page](/docs/server/admin-page/) for browsers |
| `trace_directory` | `"traces"` | where the traces of federates written to file go; a client of the API may choose a directory inside it, no other |

Every request to the API needs a token. With neither token in the settings, `listen` must be a loopback
address, and the RTI generates an admin token at each start
([the token the RTI generates](/docs/server/security/#the-token-the-rti-generates)).
[Protect the administration API](/docs/server/security/#protect-the-administration-api) shows the
tokens and HTTPS at work. On the command line, `--admin-listen`, `--admin-token-file` and
`--admin-reader-token-file` replace the keys of the file. For example:

```toml
# admin.toml: the administration API on this machine, events kept in files
name = "lab-rti"

[admin]
listen = "127.0.0.1:15170"
event_log_directory = "events"
```

`microrti check-config admin.toml` prints `name = "lab-rti"` among the plain keys, and ends with the table
and its defaults:

```text
[admin]
listen = "http://127.0.0.1:15170"
# no reader token
# no admin token
# no token is configured: the RTI generates an admin token at each start, in a file that only its user can read
allowed_origins = []
last_values = 100000
event_log_capacity = 10000
event_log_directory = "events"
event_log_files_to_keep = 10
event_log_max_file_size_mb = 100
trace_directory = "traces"
page = true
```

A key the table does not know is an error, like everywhere in the RID:

```text
microrti: invalid setting `admin.reader_token`: unknown setting (known: listen, reader_token_file, reader_token_env, admin_token_file, admin_token_env, allowed_origins, last_values, event_log_capacity, event_log_directory, event_log_files_to_keep, event_log_max_file_size_mb, trace_directory, page)
```

## Command line options

Each option overrides one setting of the file. There is no option for `service_report_directory`,
`name`, `authorizer`, the table `[authorization.federation_passwords]` or the keys of `[admin]` other than
`listen` and the token files. There is none for the password itself either: on the command line you only
say where to read it, which keeps it out of the process list. This is the full help of `microrti` 0.8.1:

```sh
microrti --help
```

```text
microrti: an HLA 4 Run-Time Infrastructure (IEEE Std 1516.1-2025).

Hosts one RTI and serves federates over the standard HLA Federate Protocol: plain TCP, TLS 1.3,
WebSocket and secure WebSocket. Without any option it listens for TCP on 0.0.0.0:15164.

The settings come from a RID file in TOML (see microrti.example.toml for every key) and from the
options below, which take precedence over the file. The log goes to the standard error stream; when
nobody reads that stream, log lines are dropped rather than the federates kept waiting, and their number
is logged at shutdown (unless the stream is still blocked then: the RTI does not wait for it). The
addresses the RTI listens on are also printed to the standard output, one `listening on <address>` line
per listener. Ctrl-C or SIGTERM stops the RTI in an orderly way.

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

      --websocket-allowed-origin <ORIGIN>
          Allow web pages of this origin (scheme://host[:port], as a browser sends it in Origin) to connect to the ws and wss listeners; may be given several times. A WebSocket handshake from another origin is refused; one without Origin (not a browser) is accepted [default: none]

      --tls-cert <FILE>
          PEM file with the certificate chain of the tls and wss listeners (leaf certificate first)

      --tls-key <FILE>
          PEM file with the private key of the certificate

      --tls-self-signed
          Generate a self-signed certificate at start: encryption without authentication of the RTI

      --tls-handshakes-per-address <COUNT>
          Connections in their TLS handshakes that one address may have on the tls and wss listeners; one more is served at once and the oldest of that address is dropped [default: 512]

      --rti-timeout-heart <SECONDS>
          RTI_TIMEOUT_HEART: a session whose federate was silent for this long becomes inactive and may be resumed [default: 180]

      --rti-timeout-purge <SECONDS>
          RTI_TIMEOUT_PURGE: a session inactive for this long is purged and its federate lost [default: 600]

      --max-message-size <BYTES>
          Largest message accepted from a federate [default: 67108864]

      --tick-period-ms <MILLISECONDS>
          Period of the RTI's wall-clock driven work [default: 100]

      --save-directory <DIRECTORY>
          Write federation saves to files in this directory, created if missing, and restore them from there, also after a restart of the RTI; without it they are kept in memory and lost when the RTI stops

      --fom-urls <all|none>
          Which FOM modules and MIMs that federates name by URL the RTI reads: all (every file:, http: and https: URL, wherever it leads; the proxy settings of the environment are not followed) or none (federates send their content). Restrict it when federates outside a trusted network can reach the RTI [default: all]

      --fom-url-directory <DIRECTORY>
          Read the FOM modules and MIMs that federates name by file: URL from this directory only (a relative URL is relative to it; nothing outside it is read, also through .. or a symbolic link); http: and https: URLs are then refused

      --fom-url-timeout <SECONDS>
          Longest time the FOM modules one call names by URL may take, all of them together: the wait for a reader, the files, the connections and the downloads; at most 3600 [default: 30]

      --fom-url-root-certificates <FILE>
          PEM file of the certificates that https: servers of FOM modules are verified against, instead of the trust store of the system

      --federate-host-names <addresses|local|dns>
          What the MOM attribute HLAfederateHost, which every federate may read, says of the federates: addresses (the address of every federate), local (the name of this computer for the federates on it) or dns (also the names that the DNS gives the other computers) [default: addresses]

      --authorization <true|false>
          Require authorization (the HLAauthorizer with a global password) or switch it off
          
          [possible values: true, false]

      --password-env <VARIABLE>
          Take the password from this environment variable

      --password-file <FILE>
          Take the password from this file (the line end at its end is not part of the password)

      --log-level <LEVEL>
          error, warn, info, debug or trace [default: info]; RUST_LOG, when set, selects per module

      --admin-listen <[http|https://]IP[:PORT]>
          Serve the HTTP administration API on this address: http://IP[:PORT], https://IP[:PORT] (with the certificate of the tls and wss listeners) or a bare IP[:PORT]; the default port is 15170. Without a token option it must be a loopback address: the RTI then generates an admin token at each start, in a file that only its user can read and whose path is in the log (microrti-cli finds it by itself). The file is in .microrti/tokens in the home directory (microrti\tokens in the local application data on Windows), or in the directory that the environment variable MICRORTI_TOKEN_DIRECTORY names [default: off]

      --admin-token-file <FILE>
          Take the token of the role admin of the administration API from this file

      --admin-reader-token-file <FILE>
          Take the token of the role reader (read-only) of the administration API from this file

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
  microrti --save-directory saves            federation saves kept in files, across restarts
  microrti --fom-urls none                   no FOM module named by URL is read: federates send the content
  microrti --fom-url-directory /srv/foms     FOM modules named by file: URL read from this directory only
  microrti --admin-listen 127.0.0.1:15170    the HTTP administration API on the loopback interface
  microrti --admin-listen https://0.0.0.0:15170 --tls-self-signed --admin-token-file admin.token
  microrti check-config microrti.toml        validate a RID and print the effective settings

Environment:
  MICRORTI_CONFIG             the RID file, when --config gives none
  MICRORTI_TOKEN_DIRECTORY    the directory of the admin token that the RTI generates (see --admin-listen),
                              where microrti-cli looks for it too, instead of .microrti/tokens in the home
                              directory (microrti\tokens in the local application data on Windows)
  RUST_LOG                    a log filter per module, in place of --log-level

A federate reaches the RTI with the RTI address tcp://HOST:15164 (or tls://, ws://, wss://).
```

## Environment variables

The server reads three environment variables of its own:

| Variable | Meaning |
| --- | --- |
| `MICRORTI_CONFIG` | the RID file, when `--config` is not given |
| `MICRORTI_TOKEN_DIRECTORY` | the directory where the RTI leaves the admin token it generates, in place of `.microrti/tokens` in the home directory (`microrti\tokens` in the local application data on Windows); set it for `microrti-cli` too |
| `RUST_LOG` | a log filter per module, which takes over from `log_level` ([logging](#logging)) |

The variables that `password_env`, `reader_token_env`, `admin_token_env` and the `_env` keys of
`[authorization.federation_passwords]` name are read as well, under the names you choose.

## Stopping the RTI

Ctrl-C, `SIGTERM` or `microrti-cli server shutdown --yes` stop the RTI;
[start and stop](/docs/server/logs-and-troubleshooting/#start-and-stop) says what happens to the federates
and what the log shows.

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

# Federates send their FOM modules: the RTI reads no file and no address for them.
fom_urls = "none"

[[listener]]
transport = "tcp"
address = "0.0.0.0:15164"

[[listener]]
transport = "ws"
address = "0.0.0.0:8080"
```

Federates on other machines use the RTI address `tcp://rti.example.org:15164` or
`ws://rti.example.org:8080`, with the name or address of the server. With `fom_urls = "none"`, no
federate can have the RTI read a file of the server or fetch an address of the lab network, and the RTI
starts without the warning about URLs. Anything on the network can still connect to this RTI and read
what goes through it. If that is not acceptable, add TLS and a password as shown in
[TLS and authorisation](/docs/server/security/).

### WebSocket behind a reverse proxy

When federates must come in through HTTPS on port 443, put a reverse proxy in front of a `ws` listener
that only the proxy can reach:

```toml
# proxy.toml: WebSocket only, behind a reverse proxy on the same machine
fom_urls = "none"

[[listener]]
transport = "ws"
address = "127.0.0.1:8080"
```

The proxy terminates TLS and forwards the WebSocket upgrade to `127.0.0.1:8080`. The listener is on the
loopback interface, so the RTI gives no warning about FOM modules named by URL at start, yet the
federates come from the network through the proxy: hence `fom_urls = "none"`. The RTI accepts the
WebSocket handshake on any request path, so the proxy can pass a path such as `/hla` through unchanged,
and federates use an address like `wss://rti.example.org/hla`. The MicroRTI clients and
`microrti-cli ping --fedpro` accept a path in `ws://` and `wss://` addresses; this ping, against the file
above with port 0 instead of 8080, goes straight to the listener with a path:

```sh
microrti-cli ping --fedpro ws://127.0.0.1:63477/hla
```

```text
ws://127.0.0.1:63477/hla: connected in 2.872 ms, disconnected in 0.823 ms, 3.696 ms in all
```

A federate that runs in a web page reaches the RTI through the proxy with the `Origin` of its page. If
the proxy passes that header on, list the page's origin in `websocket_allowed_origins`, or the RTI refuses
the handshake (see [listeners](#listeners)).

The proxy configuration itself depends on the proxy you use. It must forward WebSocket upgrade requests,
and its idle timeout should be longer than the heartbeat interval of the federates (60 seconds by
default). A proxy that closes quiet connections sooner makes federates reconnect and resume their
sessions over and over. The RTI sees every federate as coming from the proxy, so the MOM attribute
`HLAfederateHost` holds the proxy's address.

## Next steps

* [TLS and authorisation](/docs/server/security/): certificates and passwords.
* [Watch and operate a federation](/docs/server/operate/): the administration API and `microrti-cli`.
* [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/): the server's log, line by line.
* [Install and run the RTI](/docs/start/install/), if you have not started it yet.
