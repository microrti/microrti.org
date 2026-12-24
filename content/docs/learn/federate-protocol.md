---
title: "The HLA Federate Protocol"
seoTitle: "The HLA Federate Protocol explained | MicroRTI"
weight: 12
description: "How the HLA 4 Federate Protocol links a federate to an RTI: protobuf messages, sessions, heartbeats, resume after a broken connection, transports, TLS, ports."
---

# The HLA Federate Protocol

This page is for readers who want to understand the network protocol between a federate and an HLA 4
RTI: the Federate Protocol of IEEE 1516.1-2025, clause 12.13. It explains why the protocol exists, its
three layers, what a session looks like on the wire, how a session survives a broken connection, and
what MicroRTI implements. The last section shows a session in the logs and tools of the `microrti` server.

Clause numbers refer to IEEE 1516.1-2025 unless another standard is named. If HLA is new to you, read
[the concepts of HLA, one by one](/docs/learn/concepts/) first.

## Why a protocol

Up to HLA Evolved, the 2010 edition, the standard defined the programming interfaces of a federate in
Java and C++, but not what travels on the network behind them. Each RTI product shipped its own library,
linked into every federate, and that library spoke the product's own protocol.

HLA 4 adds the Federate Protocol: a standard link between a federate and an RTI. A client library that
speaks it works with any RTI that serves it, so the federate and the RTI can come from different makers.
The messages are protobuf messages, so a client can be written in any language that protobuf serves.
[Why HLA 4](/docs/learn/why-hla-4/) describes what this changes for a federation.

## Three layers

The standard builds the protocol in three layers, each on top of the next (12.13.2):

| Layer | What it carries | Clause |
| --- | --- | --- |
| HLA service layer | the service calls of the federate and the callbacks of the RTI, with their arguments, results and exceptions | 12.13.3 |
| Session layer | a session between one federate and the RTI: start and end, calls and callbacks, heartbeats, resume after a broken connection | 12.13.4 |
| Transport layer | the bytes, over TCP, TLS 1.3, WebSocket or secure WebSocket | 12.13.5 |

The session and transport layers do not look inside the HLA messages. In MicroRTI they are one crate,
[`microrti-fedpro`](https://github.com/microrti/microrti/tree/main/crates/microrti-fedpro), which carries
the service messages without reading them.

## The service layer: protobuf messages

The messages are defined in three protobuf files, listed in Annex D: `RTIambassador.proto` for the calls
of the federate, `FederateAmbassador.proto` for the callbacks, and `datatypes.proto` for the types they
share. The repository keeps them in
[`proto/`](https://github.com/microrti/microrti/tree/main/proto), under the IEEE licence stated in each
file.

Each service uses two messages (12.13.3.1):

* A call of the federate is a request and a response. Create Federation Execution is
  `CreateFederationExecutionRequest`, answered by `CreateFederationExecutionResponse`. All requests are
  alternatives of one message, `CallRequest`, and all responses of `CallResponse`.
* A callback of the RTI is also a request and a response: `CallbackRequest`, such as a Discover Object
  Instance, answered by `CallbackResponse`.
* An exception travels as `ExceptionData`: the name of the exception and a text with the details.
  Clause 12.13.3.3 i) points to Annex E for this encoding; the message is in `datatypes.proto` of Annex D.

Clause 12.13.3.3 fixes how some arguments travel:

* A service with optional arguments becomes several messages. Connect is `ConnectRequest`,
  `ConnectWithCredentialsRequest`, `ConnectWithConfigurationRequest` and
  `ConnectWithConfigurationAndCredentialsRequest`.
* Handles are the opaque bytes of their encoding. The RTI makes them; the federate only gives them back.
* A time representation is given by name, such as `HLAinteger64Time`. Logical times and lookaheads are
  bytes in the encoding of that time type.
* A FOM module is given by URL, by its full content, or as a Zip archive. See
  [FOM modules](/docs/learn/fom/#three-ways-to-give-a-module) and
  [FOM modules named by URL](/docs/server/fom-urls/).

### What the protocol leaves out

The protocol carries every service of clauses 4 to 10 except four: Evoke Callback, Evoke Multiple
Callbacks, Enable Callbacks and Disable Callbacks. Connect also loses its callback model argument
(12.13.3.2). These services decide when a federate receives its callbacks. Over the protocol, both sides
send whenever they have something to send, so the RTI does not wait for the federate to ask.

The client library provides these services itself. The MicroRTI clients queue callbacks in the
federate's process and offer both callback models. Evoked callbacks wait until the federate calls Evoke
Callback; immediate ones are delivered on a thread of the client
([callback models in Rust](/docs/clients/rust/#callback-models),
[in Python](/docs/clients/python/#callback-models-and-the-interpreter-lock)).

## The session layer

A session is the conversation of one federate with the RTI. It outlives the connection under it: when
the connection breaks, the federate can open a new one and carry on in the same session (12.13.4).

### The header and the message types

Every message starts with a header of 24 bytes (12.13.4.5, Table 33):

| Field | Size | Use |
| --- | --- | --- |
| Packet size | 4 bytes | length of the whole message, header included |
| Sequence number | 4 bytes | number of the message, counted by each side for its own messages |
| Session ID | 8 bytes | the session, chosen by the RTI; zero means "no session" |
| Last received message | 4 bytes | the sequence number of the last HLA message received from the other side |
| Message type | 4 bytes | one of the twelve types below |

The payload follows. All integers are big-endian. A sequence number uses 31 bits: after 2^31 − 1 it starts
again at 0. Clause 12.13.3.1 says the sequence number is specified in 12.13.5; it is in 12.13.4.5.

There are twelve message types (Table 34, rules in 12.13.4.6):

| Type | Value | Sent by | Purpose |
| --- | --- | --- | --- |
| `CTRL_NEW_SESSION` | 1 | federate | asks for a new session, with protocol version 1 |
| `CTRL_NEW_SESSION_STATUS` | 2 | RTI | success with the new session ID, or the reason for a refusal |
| `CTRL_HEARTBEAT` | 3 | federate | keeps a quiet session alive |
| `CTRL_HEARTBEAT_RESPONSE` | 4 | RTI | answers a heartbeat |
| `CTRL_TERMINATE_SESSION` | 5 | federate | ends the session |
| `CTRL_SESSION_TERMINATED` | 6 | RTI | confirms the end; the federate then closes the connection |
| `CTRL_RESUME_REQUEST` | 10 | federate | asks to resume a session on a new connection |
| `CTRL_RESUME_STATUS` | 11 | RTI | accepts or refuses the resume |
| `HLA_CALL_REQUEST` | 20 | federate | a service call: a `CallRequest` |
| `HLA_CALL_RESPONSE` | 21 | RTI | its result or exception: a `CallResponse`, with the sequence number it answers |
| `HLA_CALLBACK_REQUEST` | 22 | RTI | a callback: a `CallbackRequest` |
| `HLA_CALLBACK_RESPONSE` | 23 | federate | its outcome: a `CallbackResponse`, with the sequence number it answers |

A response names the request it answers by its sequence number, so a federate may send several calls
before the first response arrives. The RTI may do the same with callbacks. The federate handles the
callbacks it receives one at a time, response included (12.13.4.6 b)).

### A session from start to end

This diagram follows one session through the steps of 12.13.4.3 and 12.13.4.4. Solid arrows are sent by
the side that starts an exchange, dashed arrows answer them.

```mermaid
sequenceDiagram
    participant F as Federate
    participant R as RTI
    Note over F,R: connection 1
    F->>R: CTRL_NEW_SESSION, protocol version 1
    R-->>F: CTRL_NEW_SESSION_STATUS, success and session ID
    F->>R: HLA_CALL_REQUEST, Connect
    R-->>F: HLA_CALL_RESPONSE
    F->>R: HLA_CALL_REQUEST, Join Federation Execution
    R-->>F: HLA_CALL_RESPONSE
    R->>F: HLA_CALLBACK_REQUEST, Reflect Attribute Values
    F-->>R: HLA_CALLBACK_RESPONSE
    Note over F: nothing sent for FED_INT_HEART
    F->>R: CTRL_HEARTBEAT
    R-->>F: CTRL_HEARTBEAT_RESPONSE
    Note over F,R: connection 1 breaks, the federate opens connection 2
    F->>R: CTRL_RESUME_REQUEST, LRR and OAF
    R-->>F: CTRL_RESUME_STATUS, OK and LRF
    Note over F,R: each side resends the HLA messages the other did not receive
    F->>R: HLA_CALL_REQUEST, Resign Federation Execution
    R-->>F: HLA_CALL_RESPONSE
    F->>R: CTRL_TERMINATE_SESSION
    R-->>F: CTRL_SESSION_TERMINATED
    Note over F: closes connection 2
```

Connect, the first HLA service of a federate, is an ordinary call inside the session. The session
comes first, and the HLA connection lives in it.

### Heartbeats and time limits

A federate that has sent nothing for a while sends a heartbeat, and the RTI answers it (12.13.4.3 c)).
Each side watches the other with time limits. The federate's limits are in Table 32 and the RTI's, which
its RID sets, in Table 31:

| Setting | Side | Default | Meaning |
| --- | --- | --- | --- |
| `FED_INT_HEART` | federate | 60 s | a heartbeat is sent after this long without any other message |
| `FED_TIMEOUT_HEART` | federate | 180 s | after this long without a message from the RTI, the federate treats the connection as broken |
| `FED_TIMEOUT_RECONNECT` | federate | 600 s | the federate stops trying to reconnect after this long |
| `RTI_TIMEOUT_HEART` | RTI | 180 s | after this long without a message from a federate, the RTI marks its session inactive |
| `RTI_TIMEOUT_PURGE` | RTI | 600 s | an inactive session is purged after this long |

When the RTI purges a session, it resigns the federate from its federation execution with the automatic
resign directive (12.13.4.4). For the federation, that federate is lost (4.1.6).

In MicroRTI, the server's keys are `rti_timeout_heart` and `rti_timeout_purge`
([Federate Protocol timeouts](/docs/server/configure/#federate-protocol-timeouts)). The clients take the
`FED_` settings as `KEY=VALUE` lines in the additional settings of Connect
([Python](/docs/clients/python/#settings-and-credentials), [Rust](/docs/clients/rust/#connection-settings)).

### Resume after a broken connection

A broken socket and an expired heartbeat time limit are faults the session may survive (12.13.4.4). To
make that possible, each side keeps a history of the HLA messages it sent. The "last received message"
field of every header tells the other side what has arrived, so each side can drop those messages from
its history.

To resume, the federate opens a new connection and sends `CTRL_RESUME_REQUEST` with two sequence numbers.
They are the last RTI message it received (LRR) and the oldest of its own messages it still holds (OAF).
The RTI compares them with its own: the last federate message it received (LRF) and the oldest message
it still holds (OAR). If each side still has every message the other missed, the RTI answers OK. Then
both resend the missing HLA messages in their first order, with their first sequence numbers. Control
messages are never resent.

The resume fails when messages are missing from a history, or when the session is unknown. A bad message
is worse: one with a wrong format, sequence number or session ID, or of a type not expected at that
point. It ends the session for good, and a later resume is refused (12.13.4.6 a) 8), 12.13.4.7).

## Transports and ports

The protocol runs over four transports (12.13.5). The standard gives each a default port:

| Transport | Default port | MicroRTI address |
| --- | --- | --- |
| TCP | 15164 | `tcp://host:port` |
| TLS 1.3 over TCP | 15165 | `tls://host:port` |
| WebSocket | 80 | `ws://host:port` |
| Secure WebSocket, over TLS 1.3 | 443 | `wss://host:port` |

The federate opens the connection, and one connection carries exactly one session. Both sides may send
at the same time. Over WebSocket, messages travel in binary frames only (12.13.5.2), so a web page could
in principle be a federate. The `microrti` server serves all four
([transports and ports](/docs/server/#transports-and-ports)); MicroRTI has no browser client.

## Security

TLS 1.3 encrypts the connection. The standard asks for two modes (12.13.5.1): encryption alone, without
checking the RTI's certificate, and encryption with the federate checking the certificate of the RTI
against a trusted certificate. Secure WebSocket has the same two modes.

Credentials go in the Connect call. The RTI hands them to its authorisation service, which decides who
may connect, and who may create, destroy or join which federation execution (4.1.7, 12.5). Every RTI
has the predefined service `HLAauthorizer`, which checks a global plain-text password, given as
`HLAplainTextPassword` credentials (12.6). Send a password only over TLS.

The `microrti` server has both TLS modes (`--tls-self-signed` for encryption alone, or a certificate and
its key) and `HLAauthorizer`: see [HLA RTI security (TLS)](/docs/server/security/).

## What MicroRTI implements

[`microrti-fedpro`](https://github.com/microrti/microrti/tree/main/crates/microrti-fedpro) implements the
session and transport layers of 12.13 for both roles: the header and its twelve message types, sequence
numbers with wrap-around, message histories, heartbeats, resume and the four transports.

* **RTI side**, in the `microrti` server. Each session gets a random, non-zero 64-bit ID; a protocol
  version other than 1 is refused. A broken connection, or silence for `RTI_TIMEOUT_HEART`, makes the
  session inactive. It keeps its state and buffers what it has to send until the federate resumes it or
  `RTI_TIMEOUT_PURGE` ends it.
* **Federate side**, in the Rust client, and so in the Python and Java clients built on it. A broken
  connection is repaired by reconnecting and resuming, for up to `FED_TIMEOUT_RECONNECT`. Calls waiting
  for an answer meanwhile are neither lost nor carried out twice, and the federate notices nothing. If the resume does not succeed in time,
  the federate gets the Connection Lost callback (4.4).
* **Message size.** The standard sets no limit. Each side of MicroRTI has one, 64 MiB by default for the
  server ([message size](/docs/server/configure/#message-size)).

The C++ client that MicroRTI documents is not part of it. It comes from Pitch FedProClient, an
open-source library, and talks to the `microrti` server over this protocol
([C++ client](/docs/clients/cpp/)), as its Java variant does
([other Java clients](/docs/clients/java/#other-java-clients)).

## See it in practice

Start a server with its administration API, so that `microrti-cli` can read it:

```sh
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170
```

While a federate is joined, `microrti-cli sessions list` shows its session. This one is a Python federate,
`pilot`, joined to a federation execution `Harbour`:

```sh
microrti-cli sessions list
```

```text
ID                TRANSPORT  PEER             STATE   CONNECTED  FEDERATION  FEDERATE   LAST_ACTIVITY_AT
fea77a55736c9aa2  tcp        127.0.0.1:52129  active  true       Harbour     pilot (1)  2026-12-14T18:48:50.059Z
```

The ID is not the session ID of the protocol. It is derived from it, because whoever knows the session ID
can resume the session ([sessions](/docs/server/operate/#sessions)).

To see a resume, the same federate was run through a small TCP relay. The relay cut both of its
connections while the federate was joined, and the federate went on with its calls. The server logged:

```text
2026-12-14T18:49:49.149071Z  INFO microrti_fedpro::server: session created session=f8fb8b390e37cdd4 peer=Some(127.0.0.1:52225) transport=tcp
2026-12-14T18:49:49.149196Z  INFO microrti::service: session opened session=f8fb8b390e37cdd4 connection=10
2026-12-14T18:49:49.150177Z  INFO microrti::service: federate connected session=f8fb8b390e37cdd4
2026-12-14T18:49:49.152744Z  INFO microrti::service: federation execution created session=f8fb8b390e37cdd4 federation=Harbour
2026-12-14T18:49:49.157206Z  INFO microrti::service: federate joined session=f8fb8b390e37cdd4 federation=Harbour federate=pilot federate_type=harbour
2026-12-14T18:49:50.570358Z  INFO microrti_fedpro::server: session resumed session=f8fb8b390e37cdd4 resent=0
2026-12-14T18:49:53.187176Z  INFO microrti::service: federate resigned session=f8fb8b390e37cdd4 federation=Harbour federate=pilot federate_type=harbour
2026-12-14T18:49:53.188653Z  INFO microrti::service: federation execution destroyed session=f8fb8b390e37cdd4 federation=Harbour
2026-12-14T18:49:53.189395Z  INFO microrti::service: federate disconnected session=f8fb8b390e37cdd4
2026-12-14T18:49:53.189868Z  INFO microrti_fedpro::server: session ended session=f8fb8b390e37cdd4 reason=terminated by the federate
2026-12-14T18:49:53.189997Z  INFO microrti::service: session closed by the federate session=f8fb8b390e37cdd4
```

`session created` is `CTRL_NEW_SESSION`, `session resumed` a successful `CTRL_RESUME_REQUEST`, and
`session ended` the `CTRL_TERMINATE_SESSION` at the end. `resent=0` says that the RTI had no message to
send again: nothing of its own was in flight when the relay cut. The federate printed nothing about the cut. Another run,
read with `microrti-cli sessions show ID` after the cut, counted the resume. An excerpt:

```text
peer: 127.0.0.1:52249
state: active
connected: true
counters:
  messages_in: 5
  messages_out: 5
  calls: 3
  heartbeats_in: 0
  resumes: 1
```

The peer is the address of the new connection. [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/#sessions-and-federates)
lists every log message of a session, including `session lost` and `federate lost`.

## Next steps

* [FOM modules](/docs/learn/fom/): what a federate gives at Create and Join Federation Execution
* [Federate clients](/docs/clients/): which library to use, in which language
* [HLA RTI security (TLS)](/docs/server/security/): certificates and passwords
* [Why HLA 4](/docs/learn/why-hla-4/): what else the 2025 edition changes
