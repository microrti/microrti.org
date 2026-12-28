---
title: "Logs and troubleshooting"
keywords: "server log, log, errors, troubleshooting"
seoTitle: "HLA RTI logs and troubleshooting | MicroRTI"
weight: 40
description: "What the MicroRTI HLA 4 server writes in its log, line by line, how to choose the level, and what to check when a federate cannot connect or a FOM is refused."
---

# Logs and troubleshooting

This page is for reading what the `microrti` server says about itself, and for finding out why a federate
or a tool fails. It explains where the log goes, the lines it holds from start to stop, how to choose
the level, and the usual causes of a federate that cannot connect or a FOM module that is refused.

## Where the log goes

`microrti` writes its log to the standard error. Each line holds a UTC timestamp, the level, the part of
the server that wrote it and a message with its fields.

Apart from the log, the RTI writes one `listening on <address>` line per listener on the standard output,
once it accepts connections. The administration API gets one too, when it is on. Scripts read the port
from there when they start the RTI on port 0:

```text
listening on tcp://127.0.0.1:15164
listening on http://127.0.0.1:15170
```

A thread of its own writes the log, so the RTI never waits for it. If nobody reads the standard error (a
pipe whose reader is stuck, for example), up to 4096 lines wait. Beyond that, lines are dropped and the
federates are served as usual. At shutdown the RTI logs how many were lost, if the stream can be written
again by then. With the log going to a pipe that was not read during 1 000 Federate Protocol sessions
(`microrti-cli ping --fedpro` with `--count 1000`), the end of the log was:

```text
2026-12-09T23:45:00.207653Z  INFO microrti: shutdown requested signal="SIGTERM"
2026-12-09T23:45:00.208170Z  INFO microrti::server: RTI stopped
2026-12-09T23:45:00.208215Z  INFO microrti: microrti stopped sessions=1000 calls=2000 callbacks=0
2026-12-09T23:45:00.208345Z  WARN microrti: log lines were dropped: the standard error stream was not read fast enough lost=1337
```

## Choose the level

`log_level` in the RID, or `--log-level` on the command line, is `error`, `warn`, `info` (the default),
`debug` or `trace` ([configure the RTI](/docs/server/configure/#logging)).

At `info` you see the start and the stop, the listeners, sessions opened, closed and lost, federation
executions created and destroyed, and federates joined, resigned and lost (by federate name and federate
type). You also see federation saves written and read, the URLs of the FOM modules a call reads, and
failed TLS handshakes with the address of the peer. Services refused by the authorisation service,
WebSocket handshakes refused for their origin and federation saves and restores that failed are warnings,
so `warn` keeps them.

`debug` adds, among other things, the repeated TLS handshake failures and WebSocket origin refusals, the
messages of the TLS library (target `rustls`; its own detailed messages are at `trace`), and every service
call that raised an exception. The last helps while you write a federate:

```text
DEBUG microrti::service: service raised an exception session=8853f96d9aee8026 service="Destroy Federation Execution" exception=FederatesCurrentlyJoined details=federation execution 'Chat' has joined federates: alice
```

For a level per module, use the environment variable `RUST_LOG`
([logging](/docs/server/configure/#logging)); a running server also takes a new filter from
`microrti-cli server log FILTER` ([the server](/docs/server/operate/#the-server-itself-server)).

## Start and stop

These are the first lines of an RTI started with
`microrti --listen tcp://127.0.0.1:0 --admin-listen 127.0.0.1:15170`:

```text
2026-12-22T01:07:34.176523Z  INFO microrti: microrti starting version="0.7.2"
2026-12-22T01:07:34.176890Z  INFO microrti::admin: no token is configured for the administration API: one was generated, in a file that only this user can read file=/tmp/rti/tokens/admin-127.0.0.1-15170.token
2026-12-22T01:07:34.177140Z  INFO microrti::server: FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: set fom_urls = "none" or fom_url_directory to restrict this when federates outside a trusted network can reach the RTI timeout=30s
2026-12-22T01:07:34.177149Z  INFO microrti::server: federation saves are kept in memory and lost when the RTI stops: set save_directory to keep them in files
2026-12-22T01:07:34.177637Z  INFO microrti::admin: administration API listening endpoint=http://127.0.0.1:15170
2026-12-22T01:07:34.177662Z  INFO microrti::server: RTI listening endpoint=tcp://127.0.0.1:52911
2026-12-22T01:07:34.177748Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=127.0.0.1:52911 transport=tcp
```

This RTI ran with `MICRORTI_TOKEN_DIRECTORY` set, and the directories of the test are shown as
`/tmp/rti`. Without that variable, the token file is in `.microrti/tokens` in the home directory of the
user who started the RTI ([where the token is](/docs/server/security/#the-token-the-rti-generates)). The start of an RTI on every interface, with a password and a save directory
(`--listen tcp://0.0.0.0:0 --authorization true --password-env RTI_PASSWORD --save-directory saves`),
differs in three lines:

```text
2026-12-14T17:01:58.636773Z  WARN microrti::server: FOM modules and MIMs named by file:, http: or https: URL are read wherever they are, for federates of other hosts too: set fom_urls = "none" or fom_url_directory unless every host that reaches the RTI is trusted timeout=30s
2026-12-14T17:01:58.637050Z  INFO microrti::server: federation saves are written to files directory=/tmp/rti/saves
2026-12-14T17:01:58.637996Z  INFO microrti::server: authorization is required authorizer=HLAauthorizer
```

| Message | When |
| --- | --- |
| `microrti starting` | first line; `version` is the version of the server |
| `no token is configured for the administration API: one was generated` | the API is on and the settings give it no token; `file` is [where the token is](/docs/server/security/#the-token-the-rti-generates) |
| `the administration API is open to other hosts over plain HTTP` (WARN) | the API can be reached from other machines and is not `https://`, so the tokens cross the network in clear |
| `FOM modules and MIMs named by file:, http: or https: URL are read wherever they are` | `fom_urls = "all"`, the default. A warning when a listener can be reached from other hosts. `fom_urls = "none"` and `fom_url_directory` give other lines ([FOM modules named by URL](/docs/server/fom-urls/)) |
| `federation saves are kept in memory and lost when the RTI stops`, `federation saves are written to files` | without and with `save_directory` ([federation saves](/docs/server/federation-saves/)) |
| `administration API listening` | the API is on; `endpoint` is its URL |
| `RTI listening` | one line per listener; `endpoint` is the address federates use |
| `authorization is required` | authorisation is on; `authorizer` names the authorisation service |
| `Federate Protocol listener ready` | one line per listener, once it accepts connections |

Ctrl-C, `SIGTERM` or `microrti-cli server shutdown --yes` stop the RTI. It ends the remaining sessions and
logs totals. Federates still joined at that moment are lost for their federation execution, and
federation executions are not kept from one run to the next. Federation saves are kept, when
`save_directory` is set ([federation saves](/docs/server/federation-saves/)). Stopped through the
administration API, the log ends with:

```text
2026-12-14T17:01:40.653829Z  INFO microrti: the administration API asks the RTI to stop grace_seconds=0.0
2026-12-14T17:01:40.655222Z  INFO microrti: shutdown requested signal="administration API"
2026-12-14T17:01:40.656932Z  INFO microrti::server: RTI stopped
2026-12-14T17:01:40.657049Z  INFO microrti: microrti stopped sessions=2 calls=40 callbacks=8
```

With Ctrl-C, the first of these lines is missing and the second says `signal="SIGINT"`; with `SIGTERM`, it
says `signal="SIGTERM"`. Federates still joined at that moment get a `session lost` and a `federate lost`
line each.

## Sessions and federates

This is a federate, alice, arriving on the RTI ([watch and operate a federation](/docs/server/operate/)
runs the same session with `microrti-cli`):

```text
2026-12-09T23:38:19.898128Z  INFO microrti_fedpro::server: session created session=358acdad28abec8f peer=Some(127.0.0.1:62253) transport=tcp
2026-12-09T23:38:19.898305Z  INFO microrti::service: session opened session=358acdad28abec8f connection=1
2026-12-09T23:38:19.898634Z  INFO microrti::service: federate connected session=358acdad28abec8f
2026-12-09T23:38:19.916592Z  INFO microrti::service: federation execution created session=358acdad28abec8f federation=Chat
2026-12-09T23:38:19.928827Z  INFO microrti::service: federate joined session=358acdad28abec8f federation=Chat federate=alice federate_type=chat
```

and leaving, when `microrti-cli federation destroy --force` resigned her:

```text
2026-12-09T23:39:08.323525Z  INFO microrti::service: federate resigned by the RTI session=358acdad28abec8f federation=Chat federate=alice federate_type=chat
2026-12-09T23:39:08.323671Z  INFO microrti::service: federation execution destroyed by the administrator federation=Chat
2026-12-09T23:39:08.323988Z  INFO microrti::service: federate disconnected session=358acdad28abec8f
2026-12-09T23:39:08.324409Z  INFO microrti_fedpro::server: session ended session=358acdad28abec8f reason=terminated by the federate
2026-12-09T23:39:08.324566Z  INFO microrti::service: session closed by the federate session=358acdad28abec8f
```

The `session` field ties the lines of one federate together. It is the id that `microrti-cli sessions list`
shows. These are the messages you will see while the RTI runs:

| Message | When |
| --- | --- |
| `session created`, `session opened` | a federate opened a Federate Protocol session; `peer` is its address and port |
| `federate connected`, `federate disconnected` | the Connect and Disconnect services |
| `federation execution created`, `federation execution destroyed` | Create and Destroy Federation Execution |
| `federation execution destroyed by the administrator` | `federation destroy` through the administration API |
| `federate joined`, `federate resigned` | Join and Resign Federation Execution. `federate` is the federate name, the one the RTI chose when the federate gave none (`HLAfederate-` followed by its handle), and `federate_type` its federate type |
| `federate resigned by the RTI` | the RTI resigned the federate: the MOM interaction `HLAresignFederationExecution`, or `federate resign` and `federation destroy --force` through the API |
| `session ended`, `session closed by the federate` | the federate ended its session in the normal way |
| `session resumed` | the connection broke and the federate came back on a new one; `resent` counts the messages sent again |
| `session lost` (WARN) | the session is gone: purged after `rti_timeout_purge`, ended by a bad message, or ended by the RTI's shutdown |
| `federate lost` (WARN) | the federate of a lost session was still joined, so the RTI resigned it for its federation execution (4.1.6) |
| `authorization refused` (WARN) | the authorisation service refused a service, usually Connect with a wrong or missing password; `peer` is the address it came from |
| `TLS handshake failed; connection dropped` | a connection to a `tls` or `wss` listener did not get through the TLS handshake; `peer` is its address and `error` the reason. The same failure from the same address is logged once a minute, its repetitions at `debug` with `repeated=true`. Not logged when the peer closes the connection during the handshake, as a port scan does |
| `WebSocket handshake refused: origin not allowed` (WARN) | a web page whose origin is not in `websocket_allowed_origins` tried to reach a `ws` or `wss` listener; `origin` is the page's origin (see [browser pages](/docs/server/security/#browser-pages-and-websocket-listeners)). The same origin refused from the same address is logged once a minute, its repetitions at `debug` with `repeated=true` |
| `reading the FOM modules named by URL` | a Create or Join Federation Execution named FOM modules by URL, which the RTI reads before it carries the service out; `count` is their number and `urls` the URLs, with any user name and password in them masked as `***` (see [FOM modules named by URL](/docs/server/fom-urls/)) |
| `federation save written`, `federation save read` | only with `save_directory`: a save written to its file, or read back for a restore |
| `federation save completed`, `federation restore completed` | every federate has finished the save or the restore, with or without `save_directory`; `label` names the save |
| `federation save failed` (WARN) | the save was not completed; `reason` says why, for example `federate_reported_failure_during_save` |
| `federation restore failed` (WARN) | a Request Federation Restore was refused or could not be carried out; `label` names the save and `reason` says why, for example a damaged file or one written by an older server (see [federation saves](/docs/server/federation-saves/)) |
| `HLA_CALL_REQUEST larger than max_message_size dropped` (WARN) | a service call over `max_message_size`, refused (see [message size](/docs/server/configure/#message-size)) |

A `microrti-cli ping --fedpro` is a short session of its own. It connects and disconnects without
joining, so it leaves six lines, from `session created` to `session closed by the federate`:

```text
2026-12-14T17:57:20.146341Z  INFO microrti_fedpro::server: session created session=f3351c5e9fcecb96 peer=Some(127.0.0.1:50861) transport=tcp
2026-12-14T17:57:20.146657Z  INFO microrti::service: session opened session=f3351c5e9fcecb96 connection=1
2026-12-14T17:57:20.149205Z  INFO microrti::service: federate connected session=f3351c5e9fcecb96
2026-12-14T17:57:20.150552Z  INFO microrti::service: federate disconnected session=f3351c5e9fcecb96
2026-12-14T17:57:20.151030Z  INFO microrti_fedpro::server: session ended session=f3351c5e9fcecb96 reason=terminated by the federate
2026-12-14T17:57:20.151230Z  INFO microrti::service: session closed by the federate session=f3351c5e9fcecb96
```

Reading the administration API leaves no line in this log.

When a federate's process ends without resigning, its session waits for `rti_timeout_purge` in case it
comes back. With `--rti-timeout-purge 2` and bob's process killed with `kill -9`, the log had:

```text
2026-12-01T20:22:12.531731Z  INFO microrti_fedpro::server: session ended session=89a0a27b92187947 reason=session purged after RTI_TIMEOUT_PURGE
2026-12-01T20:22:12.533676Z  WARN microrti::service: session lost session=89a0a27b92187947 cause=session purged after RTI_TIMEOUT_PURGE
2026-12-01T20:22:12.533759Z  WARN microrti::service: federate lost session=89a0a27b92187947 federation=Chat federate=bob federate_type=chat
```

The other federates of the chat printed `* bob left`, since the RTI deleted bob's object instance when it
resigned him. `microrti-cli federation lost Chat` lists such federates with the time and the cause.

A client that fails the TLS handshake shows up as an `info` line, and a federate refused for its password
as a warning, both with the address they came from. These two are from
[TLS and authorisation](/docs/server/security/):

```text
2026-12-09T23:42:13.705324Z  INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62341 transport=tls error=transport error: TLS handshake: received fatal alert: UnknownCA
2026-12-09T23:42:13.738538Z  WARN microrti::service: authorization refused session=8786a027278ad096 peer=127.0.0.1:62347 service="Connect" exception=Unauthorized details=wrong password
```

Other failed service calls do not appear at `info`. Start the RTI with `--log-level debug` to see them,
or read them in the event log with `microrti-cli events --kind service_exception`.

## Other records

The server's log is not the only record:

* The administration API keeps an event log of its own, with most of the same events in a structured
  form. It also records every action taken through the API as an `admin_action` event, and the requests
  it refused as `access_refused` events ([the event log](/docs/server/operate/#the-event-log-events)).
* MOM service reports go to the subscribers of `HLAreportServiceInvocation`. When a federate's Send
  Service Reports To File switch is on, they go to a file per federate in `service_report_directory`
  (`microrti-service-reports` by default; see
  [MOM service report logs](/docs/server/configure/#mom-service-report-logs)).
* On the federate side, the Rust client logs through the `tracing` crate. Nothing is printed unless your
  program installs a subscriber, for example with `tracing-subscriber`.

## A federate cannot connect

Connect fails before the federate has joined anything, so start with what the federate prints, then look
for its address in the server's log. The usual causes:

* **Nothing listens at that address.** The RTI is not started, or listens on another port or transport.
  The `listening on` lines give the addresses. `microrti-cli ping --fedpro ADDRESS` checks a listener
  without a federate.
* **The transport does not match the listener.** A `tcp://` address on a `tls` or `ws` port fails, and the
  reverse too.
* **The client does not trust the certificate.** The log then has a `TLS handshake failed` line. Give the
  client the trust anchors, or check the name in the certificate
  ([what federates need](/docs/server/security/#what-federates-need)).
* **The password is wrong or missing.** Connect raises `Unauthorized` and the log has an
  `authorization refused` warning ([what a refused federate sees](/docs/server/security/#what-a-refused-federate-sees)).
* **A password was sent to an RTI that has none.** See [the next section](#a-tool-is-refused-with-unauthorized-by-an-rti-that-has-no-password).
* **A web page is refused by a WebSocket listener.** Its origin is not in `websocket_allowed_origins`
  ([browser pages](/docs/server/security/#browser-pages-and-websocket-listeners)).

The tables of the [Java client](/docs/clients/java/#when-it-does-not-connect) and of the
[C++ client](/docs/clients/cpp/#when-it-does-not-connect) give the exact messages of each cause. A
federate built on Pitch FedProClient takes the address in another form, `host:port`, without the `tcp://`
scheme, and in C++ it speaks plain TCP only.

## A tool is refused with Unauthorized by an RTI that has no password

The tool sent a password. An RTI without authorisation refuses any credentials (12.5), and `chat`,
`restaurant` and `microrti-cli ping --fedpro` send a password whenever the environment variable
`MICRORTI_PASSWORD` is set. The tools say so:

```text
microrti-cli: cannot connect to the RTI at wss://localhost:62372: Unauthorized: this RTI is not configured for authorization but credentials were supplied
hint: the password comes from --password or from the environment variable MICRORTI_PASSWORD; this RTI does not require authorization and refuses every password (IEEE 1516.1-2025, 12.5), so leave both out
```

Unset the variable (`unset MICRORTI_PASSWORD`) or drop `--password`.

## A FOM module is refused with CouldNotOpenFOM

The federate did not send the module: it gave a name, and the RTI could not, or would not, read what the
name designates. The MicroRTI clients send the content with `FomModule::file` in Rust, with a path in
Python, with a path, a `file:` URI or a `jar:` URL in Java, and with a path or a `file:` URI in C++: they
read the file on the federate's machine. Only `FomModule::url` in Rust, `FomModule.url` in Python and an
`http:` or `https:` URL in Java and C++ send a designator for the RTI to read, and the RTI refuses it in three cases:

* The designator is not a URL. Since version 0.5.0, a file name or a path without a scheme, such as
  `Chat.xml`, is refused by the server whatever its settings, and by an RTI inside your process too. A
  module must be named by a `file:`, `http:` or `https:` URL.
* Its operator restricted the reading, with `fom_urls = "none"` or with `fom_url_directory` and a URL
  outside that directory. The message then says that the RTI reads a module named by URL only from the
  files its operator makes available.
* The URL leads nowhere the RTI can read: a missing file, an HTTP error status, a server that does not
  answer within `fom_url_timeout`.

Pitch FedProClient, in Java and in C++, reads the file when it finds it where the federate runs and sends
its content. When it does not find it (nor, in Java, on the class path), it passes the name on to the RTI.
A Java federate built on it, started in a directory without `Chat.xml`, stopped with:

```text
Exception in thread "main" hla.rti1516_2025.exceptions.CouldNotOpenFOM: could not open FOM module 'Chat.xml': not a URL: write a file:, http: or https: URL, or send the content of the module
```

Run the federate where the file is, or give it the full path of the file. If the modules have to live on
the RTI's machine, give the federate a URL instead of a name. With the RTI started with
`--fom-url-directory foms` and `Chat.xml` in `foms`, federates built on Pitch FedProClient, in Java and in
C++, created their federation execution with the designator `file:Chat.xml`. The MicroRTI Java and
C++ clients read a `file:` URI themselves, on the federate's machine: to have the RTI read a module, give
it an `http:` or `https:` URL. See [FOM modules named by URL](/docs/server/fom-urls/).

## Report a problem

Open an issue in the [issue tracker on GitHub](https://github.com/microrti/microrti/issues). Give the
version (`microrti --version`) and the effective settings (`microrti check-config` with your RID file, or
`microrti-cli server settings` on a running server). Add the log at `debug` level around the problem, the
FOM modules, and the smallest federate that shows it, with the client and its version.

Report a security vulnerability privately instead, through
[a security advisory on GitHub](https://github.com/microrti/microrti/security/advisories/new).

## Next steps

* [Configure the RTI](/docs/server/configure/): the log level and every other setting.
* [Watch and operate a federation](/docs/server/operate/): the event log, sessions and federates through
  `microrti-cli`.
* [The administration page](/docs/server/admin-page/): see which federate is slow, lost or holds the
  others back.
* [TLS and authorisation](/docs/server/security/): certificates, passwords and what a refused federate sees.
