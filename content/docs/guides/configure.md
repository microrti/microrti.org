---
title: "Configure the RTI"
weight: 10
description: "Every setting of the MicroRTI HLA 4 RTI: the TOML RID file, command line options, listeners, timeouts, federation saves, logs and check-config."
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
# no save_directory: federation saves are kept in memory, lost when the RTI stops
# no fom_url_directory: FOM modules and MIMs named by URL are refused, federates send their content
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
# no save_directory: federation saves are kept in memory, lost when the RTI stops
# no fom_url_directory: FOM modules and MIMs named by URL are refused, federates send their content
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
microrti: invalid setting `rti_timeout_hart`: unknown setting (known: authorization, fom_url_directory, listener, log_level, max_message_size, rti_timeout_heart, rti_timeout_purge, save_directory, service_report_directory, tick_period_ms, tls_certificate_chain, tls_private_key, tls_self_signed)
microrti: invalid setting `tick_period_ms`: 0 ms is out of range: 1 to 60000
microrti: invalid setting `listener`: the tls listener on 0.0.0.0:15165 needs a certificate: set tls_certificate_chain and tls_private_key, or tls_self_signed = true
microrti: invalid setting `listener.address`: `rti.example.org:15164` is not a bind address; write an IP address with an optional port, for example 0.0.0.0:15164, [::]:15164 or 127.0.0.1
microrti: invalid setting `authorization.password_env`: the environment variable MICRORTI_PASSWORD is not set
microrti: invalid setting `save_directory`: cannot write in the directory ro: Permission denied (os error 13)
microrti: invalid setting `fom_url_directory`: nothere is not a directory the RTI can use: No such file or directory (os error 2)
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

## Every setting

The RID has eleven plain keys, any number of `[[listener]]` tables and one `[authorization]` table. This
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

A federate can ask the RTI to save the whole federation execution under a label, and later to restore it
(4.19 to 4.35, see [save and restore](/docs/learn/concepts/#save-and-restore)). Where the RTI keeps its
part of the save depends on `save_directory`.

Without it, the saves stay in the memory of the RTI process and are lost when it stops. The RTI says so
in its log at start, and `check-config` with a comment:

```text
INFO microrti::server: federation saves are kept in memory and lost when the RTI stops: set save_directory to keep them in files
```

```text
# no save_directory: federation saves are kept in memory, lost when the RTI stops
```

With `save_directory` in the RID, or `--save-directory DIRECTORY` on the command line, every save is a
file in that directory, and Request Federation Restore reads it from there, also after the RTI was
stopped and started again. Clause 4.1.2 asks for saves that outlive the federation execution; this is
how the server gives you that.

```toml
save_directory = "/var/lib/microrti/saves"
```

The RTI creates the directory at start, and does not start (exit status 2) when it cannot write in it.
`check-config` refuses the same directories with the same messages and exit status 2, without creating
anything: it writes a hidden test file in the directory, or in the nearest parent that exists, and
removes it. Run it as the user the RTI will run as, since the answer holds for the user who runs the
check. Here `ro` is a directory nobody can write in, and `afile` a file:

```text
microrti: invalid setting `save_directory`: cannot write in the directory ro: Permission denied (os error 13)
microrti: invalid setting `save_directory`: cannot create the directory ro/saves: cannot write in ro: Permission denied (os error 13)
microrti: invalid setting `save_directory`: afile is not a directory
```

The file name is made of the federation execution name and the label (their letters, digits, `-` and
`_` only, cut to 40 characters), followed by a SHA-256 of both, so a name chosen by a federate never
becomes a path. The RTI writes a temporary file and renames it once complete. A new save with the same
name and label replaces the file; the RTI never deletes a save.

Here a small test federate saved the federation execution `Lunch` under the label `before-lunch`, on an
RTI started with `--save-directory saves`:

```text
INFO microrti::server: federation saves are written to files directory=saves
INFO microrti::save_store: federation save written federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

The RTI was then stopped and started again with the same option. The federate created `Lunch` again with
the same FOM module, joined it under the same federate type and asked for a restore of `before-lunch`:

```text
INFO microrti::save_store: federation save read federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

and it received Confirm Federation Restoration Request (success), Federation Restore Begun, Initiate
Federate Restore and Federation Restored. A restore needs the same situation as at the save: the
federation execution created with the same FOM modules, and as many federates of each federate type
joined. The same restore on an RTI started without `save_directory` is refused through Confirm
Federation Restoration Request, and so is a file that cannot be read or decoded (cut short, or written
by a version of MicroRTI with another save format). That callback carries no reason, so the RTI logs one
in a warning, with the federate that asked and the label. The first line below is the restore of a
label that was never saved, the second the restore of `before-lunch` after its file was cut to 1 000
bytes:

```text
WARN microrti::service: federation restore failed session=36b630bb0d9bcbe0 federation=Lunch federate=HLAfederate-1 label=after-lunch reason=federation execution 'Lunch' has no save labelled 'after-lunch'
WARN microrti::service: federation restore failed session=21411052941e38e2 federation=Lunch federate=HLAfederate-1 label=before-lunch reason=not a readable snapshot: decoding failed: Hit the end of buffer, expected more data
```

A save that cannot be written ends with Federation Not Saved, reason `RTI_UNABLE_TO_SAVE`, and a warning
in the log:

```text
WARN microrti::save_store: cannot write the federation save federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot error=Permission denied (os error 13)
```

The files hold the RTI's side only. Each federate saves and restores its own state when the RTI tells it
to.

### FOM modules named by URL

Create Federation Execution and Join Federation Execution take FOM modules, and Create also takes a MIM.
Over the Federate Protocol a federate gives each module in one of three ways (12.13.3.3): its content, a
Zip archive of it, or a URL. The MicroRTI clients send the content: `FomModule::file` in Rust and a path
in Python read the file on the federate's machine. A URL, which is a `file:` URL or a plain path for
MicroRTI, would be read by the RTI on its own machine.

By default the server reads no module named by URL. It answers `CouldNotOpenFOM` (`CouldNotOpenMIM` for
the MIM), so that a federate cannot have the RTI read the files of the machine it runs on. A Rust
federate that created its federation execution with `FomModule::url("Chat.xml")` got:

```text
CouldNotOpenFOM: could not open FOM module 'Chat.xml': the RTI reads a module named by URL only from the files its operator makes available, and this URL names none of them; send the content of the module instead
```

The log says which policy applies at start, and `check-config` in a comment:

```text
INFO microrti::server: FOM modules and MIMs named by URL are refused, federates send their content: set fom_url_directory to offer the files of a directory
```

```text
# no fom_url_directory: FOM modules and MIMs named by URL are refused, federates send their content
```

To let federates name modules that live next to the RTI, put the files in one directory and give it to
the RTI:

```toml
fom_url_directory = "foms"
```

or `--fom-url-directory foms` on the command line. The directory must exist, and an empty value is an
error:

```text
microrti: invalid setting `fom_url_directory`: the value is empty: name a directory, or leave the key out so that modules named by URL are refused
microrti: invalid setting `fom_url_directory`: nothere is not a directory the RTI can use: No such file or directory (os error 2)
```

The RTI then reads the regular files in that directory and its subdirectories, and nothing else. A
relative designator is relative to the directory, not to the directory the RTI was started from. An
absolute one must begin with the directory, written as in the settings or with every symbolic link
resolved. With the RTI started with `--fom-url-directory foms`, and `Chat.xml` in `foms`, the same
federate got:

| Designator | Result |
| --- | --- |
| `Chat.xml`, `file:Chat.xml` | read from `foms/Chat.xml` |
| the absolute path of `foms/Chat.xml`, or a `file://` URL of it | read |
| `../urls.toml`, `/etc/hosts`, `Missing.xml` | `CouldNotOpenFOM` with the message above |
| `https://rti.example.org/Chat.xml` | `CouldNotOpenFOM`: `the URL scheme 'https' is not supported: the RTI opens file URLs and paths on its own host only` |

A path with `..`, a symbolic link that leads out of the directory (here `foms/hosts.xml` pointing to
`/etc/hosts`), the name of the directory itself or of a subdirectory, and a file the RTI cannot read get
the same answer as a file that does not exist: the message does not tell a federate whether a file is
there or where the directory is. Only a scheme other than `file:` gets a message of its own, since the
RTI fetches nothing over the network, whatever the setting. A hard link in the directory is read like
any of its files, so keep the directory for FOM modules, with `save_directory` and
`service_report_directory` outside it.

With the directory set, `check-config` prints the key and ends with a comment that names the directory
with every symbolic link resolved, and the start of the log says
`FOM modules and MIMs named by URL are read from this directory only`, with that path in its
`directory` field. Modules sent by content or as a Zip archive are read as before, whatever this
setting says. An RTI inside a process (`EmbeddedRti`, see
[An RTI inside your process](/docs/guides/embedded/)) still reads every path its federates name, since
they could read those files themselves.

### Logging

The log goes to the standard error. `log_level` is `error`, `warn`, `info` (the default), `debug` or
`trace`. At `info` you see listeners, sessions opened, closed and lost, federation executions created
and destroyed, federates joined, resigned and lost (by federate name and federate type), federation saves
written and read, and failed TLS handshakes with the address of the peer. The same handshake failure from
the same address is logged at `info` once a minute; its repetitions within the minute are `debug` lines
with `repeated=true`. Services refused by the authorisation service and federation restores that failed
are warnings, with the address of the peer or the reason, so `warn` keeps them.
[Watch and operate a federation](/docs/guides/operate/#the-servers-log) has examples of each.

`debug` adds the repeated TLS handshake failures, the messages of the TLS library (target `rustls`; its
own detailed messages are at `trace`), and every service call that raised an exception, which helps while
you write a federate:

```text
DEBUG microrti::service: service raised an exception session=8853f96d9aee8026 service="Destroy Federation Execution" exception=FederatesCurrentlyJoined details=federation execution 'Chat' has joined federates: alice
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

A thread of its own writes the log, so the RTI never waits for it. If nobody reads the standard error
(a pipe whose reader is stuck, for example), up to 4096 lines wait; beyond that, lines are dropped and the
federates are served as usual. At shutdown the RTI logs how many were lost, if the stream can be written
again by then. With the log going to a pipe that was not read during 1 000 runs of `microrti-cli ping`,
the end of the log was:

```text
2026-12-01T20:23:20.133678Z  INFO microrti: shutdown requested signal="SIGTERM"
2026-12-01T20:23:20.133952Z  INFO microrti::server: RTI stopped
2026-12-01T20:23:20.133970Z  INFO microrti: microrti stopped sessions=1001 calls=3003 callbacks=1001
2026-12-01T20:23:20.133999Z  WARN microrti: log lines were dropped: the standard error stream was not read fast enough lost=1842
```

[Watch and operate a federation](/docs/guides/operate/#the-servers-log) explains the log lines one by
one.

### TLS

Three keys give the `tls` and `wss` listeners their certificate:

| Key | Meaning |
| --- | --- |
| `tls_certificate_chain` | PEM file with the certificate chain, leaf certificate first |
| `tls_private_key` | PEM file with its private key, not encrypted (PKCS#8, PKCS#1 or SEC1; RSA, ECDSA on P-256 or P-384, or Ed25519) |
| `tls_self_signed` | `true` to generate a certificate at every start: encryption without authentication of the RTI |

Give either the first two or the third. The leaf certificate must be X.509 version 3, and an elliptic
curve key must name its curve. `check-config` and the start of the RTI check that TLS can use both files
and say what to change when it cannot. [TLS and authorisation](/docs/guides/security/) shows how to make
a certificate, the errors you may meet, and what the federates need.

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
the process list. This is the full help of `microrti` 0.4.0:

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

      --save-directory <DIRECTORY>
          Write federation saves to files in this directory, created if missing, and restore them from there, also after a restart of the RTI; without it they are kept in memory and lost when the RTI stops

      --fom-url-directory <DIRECTORY>
          Read the FOM modules and MIMs that federates name by URL or path from this directory only (a relative one is relative to it; nothing outside it is read, also through .. or a symbolic link); without it they are all refused, and federates send their modules by content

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
  microrti --save-directory saves            federation saves kept in files, across restarts
  microrti --fom-url-directory /srv/foms     FOM modules named by URL read from this directory only
  microrti check-config microrti.toml        validate a RID and print the effective settings

A federate reaches the RTI with the RTI address tcp://HOST:15164 (or tls://, ws://, wss://).
```

Ctrl-C or `SIGTERM` stops the RTI. Federates still joined at that moment are lost for their federation
execution, and federation executions are not kept from one run to the next. Federation saves are, when
`save_directory` is set.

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
