---
title: "Watch and operate a federation"
weight: 30
description: "Use microrti-cli to list HLA federation executions and their federates, follow and send traffic, ping and clean up the RTI, and read the server log."
---

# Watch and operate a federation

`microrti-cli` is the operator tool of MicroRTI, the HLA 4 RTI. It connects to the RTI over the Federate
Protocol, as a federate would, and uses the standard HLA services. With it you can list federation
executions and their members, print the traffic of a federation execution as it happens, send an
interaction, check that the RTI answers and remove an abandoned federation execution. This page runs
each command against two `chat` federates, then explains what the `microrti` server writes in its own
log.

## Get microrti-cli

The release archives for Linux (x86-64 and ARM64) hold `microrti-cli` next to the server:

```sh
tar tzf microrti-0.2.2-x86_64-unknown-linux-musl.tar.gz
```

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

On other systems, run it from a clone of the repository; it is part of the `microrti-examples` crate,
which is not published on crates.io:

```sh
git clone https://github.com/microrti/microrti
cd microrti
cargo run -p microrti-examples --bin microrti-cli -- list
```

The commands below are written as `microrti-cli ...`; from a clone, put
`cargo run -p microrti-examples --bin microrti-cli --` in front instead.
[Install and run the RTI](/docs/start/install/) covers the archives in more detail.

Every command takes the same connection options:

| Option | Meaning |
| --- | --- |
| `--rti URL` | the RTI address: `tcp://HOST[:PORT]`, `tls://`, `ws://HOST[:PORT][/PATH]` or `wss://`; default `tcp://localhost:15164` |
| `--password PASSWORD` | sent as `HLAplainTextPassword` credentials; the environment variable `MICRORTI_PASSWORD` works too |
| `--tls-trust-anchors FILE` | PEM file the RTI's certificate must chain to, for `tls://` and `wss://` |
| `--setting KEY=VALUE` | a connection setting such as `FED_TIMEOUT_CONNECT=3`; may be repeated |
| `--json` | one JSON object per line instead of text |

The exit status is 0 on success, 1 on failure (the reason is on the standard error) and 2 for a wrong
command line. [TLS and authorisation](/docs/guides/security/) shows these options against a protected
RTI.

## A federation to watch

The `chat` example is a chat room: each line you type is sent as an interaction of class
`Communication`, and each participant registers an object instance of class `Participant`. It comes
with the repository, not with the release archives. Start an RTI and two `chat` federates, each in its
own terminal:

```sh
# terminal 1: the RTI
microrti --listen tcp://127.0.0.1:15164

# terminals 2 and 3, from the clone
cargo run -p microrti-examples --bin chat -- --name alice
cargo run -p microrti-examples --bin chat -- --name bob
```

Type a few lines in each. By the end of the session on this page, alice's terminal showed this (the
lines alice typed herself are not echoed back):

```text
* alice joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* bob joined
<bob> hi alice
<operator> lunch is ready
<bob> see you there
* left Chat
```

The `<operator>` line was sent by `microrti-cli`, further down.

## Follow the traffic: monitor

`monitor` joins the federation execution as an observer, subscribes to every class of the FOM and
prints what it receives: object instances discovered, attributes reflected, interactions, object
instances removed. It needs the FOM modules of the federation execution to name and decode what it sees
(the standard MIM is built in). In a fourth terminal:

```sh
microrti-cli monitor Chat --fom crates/microrti-examples/fom/Chat.xml
```

```text
monitoring Chat: 1 object classes, 1 interaction classes
discover    alice class=HLAobjectRoot.Participant federate=alice
discover    bob class=HLAobjectRoot.Participant federate=bob
interaction HLAinteractionRoot.Communication federate=alice Sender="alice" Message="hi bob"
interaction HLAinteractionRoot.Communication federate=bob Sender="bob" Message="hi alice"
interaction HLAinteractionRoot.Communication federate=alice Sender="alice" Message="lunch at noon?"
interaction HLAinteractionRoot.Communication federate=federate 00000004 Sender="operator" Message="lunch is ready"
interaction HLAinteractionRoot.Communication federate=bob Sender="bob" Message="see you there"
remove      alice class=HLAobjectRoot.Participant federate=alice
remove      bob class=HLAobjectRoot.Participant federate=bob
```

It runs until Ctrl-C. `federate=` names the federate that sent the message. A federate that has already
resigned when the line is printed has no name any more, so it shows as its federate handle
(`federate 00000004` is the short-lived `send` described below).

Without `--fom` the monitor stops at once:

```text
microrti-cli: monitor names and decodes what it receives with the FOM: give the FOM modules of the federation execution with --fom FILE (reading the current FDD from the RTI, through the MOM attribute HLAcurrentFDD, is not possible yet)
```

Other options of `monitor`:

| Option | Effect |
| --- | --- |
| `--class NAME` | subscribe to this object or interaction class only; may be repeated |
| `--mom` | also subscribe to the classes of the Management Object Model |
| `--name NAME` | the federate name of the observer; by default the RTI chooses one |
| `--seconds N`, `--events N` | stop after N seconds, or after N events |
| `--json` | one JSON object per event |

For example, this follows only the chat lines, under a name of your choosing, and stops after the first
one (here a line posted with `send`, described below):

```sh
microrti-cli monitor Chat --fom crates/microrti-examples/fom/Chat.xml --class Communication --name operator-desk --events 1
```

```text
monitoring Chat: 0 object classes, 1 interaction classes
interaction HLAinteractionRoot.Communication federate=federate 00000004 Sender="operator" Message="closing at six"
```

With `--json`, every line is an object that a script can read. A shorter chat, from start to end:

```text
{"event":"monitoring","federation":"Chat","interaction_classes":1,"object_classes":1}
{"class":"HLAobjectRoot.Participant","event":"discover","federate":"alice","object":"alice"}
{"class":"HLAobjectRoot.Participant","event":"discover","federate":"bob","object":"bob"}
{"class":"HLAinteractionRoot.Communication","event":"interaction","federate":"alice","parameters":{"Message":"hi bob","Sender":"alice"}}
{"class":"HLAinteractionRoot.Communication","event":"interaction","federate":"bob","parameters":{"Message":"hi alice","Sender":"bob"}}
{"class":"HLAobjectRoot.Participant","event":"remove","federate":"alice","object":"alice"}
{"class":"HLAobjectRoot.Participant","event":"remove","federate":"bob","object":"bob"}
```

## List the federation executions: list

```sh
microrti-cli list
```

```text
Chat	HLAfloat64Time
```

One line per federation execution: its name and its logical time representation, separated by a tab.
With `--json`:

```text
{"federation":"Chat","time":"HLAfloat64Time"}
```

An RTI with none says so on the standard error and exits with 0:

```text
microrti-cli: the RTI at tcp://localhost:15164 has no federation executions
```

## See who is joined: members

```sh
microrti-cli members Chat
```

```text
HLAfederate-3	microrti-cli
alice	chat
bob	chat
```

Each line is a federate name and its federate type. The monitor of the previous section is a member
too: `HLAfederate-3` is the name the RTI gave it. With `--json`:

```text
{"federate":"HLAfederate-3","federation":"Chat","type":"microrti-cli"}
{"federate":"alice","federation":"Chat","type":"chat"}
{"federate":"bob","federation":"Chat","type":"chat"}
```

A name that does not exist is an error (exit status 1):

```text
microrti-cli: federation execution Nope does not exist at tcp://localhost:15164
```

## Send an interaction: send

`send` joins, sends one interaction and resigns. Like `monitor`, it needs the FOM modules, here to
encode the parameter values:

```sh
microrti-cli send Chat Communication --fom crates/microrti-examples/fom/Chat.xml Sender=operator 'Message=lunch is ready'
```

```text
sent HLAinteractionRoot.Communication with 2 parameters
```

Both chat participants print `<operator> lunch is ready`. Parameters are `NAME=VALUE`; the value is JSON
or plain text, converted to the data type the FOM gives the parameter. From `microrti-cli --help`:

```text
  numbers                3, 12.5               integer and float data types
  true, false                                  HLAboolean
  plain text, "quoted"   hello, "42"           strings (plain text that is not JSON is a string)
  an enumerator          Cola, 101             by name or by number
  a JSON array           ["salt","pepper"]     arrays
  a JSON object          {"EntreeOk":true,"Veggy1Ok":false,"Veggy2Ok":true}
                                               fixed records, fields in any order
  {"$variant":{"discriminant":{"name":"Trainee"},"value":true}}
                                               variant records
  {"$bytes":"0a0b"}                            opaque octets
```

`--tag TEXT` sets the user-supplied tag of the interaction.

## Check that the RTI answers: ping

`ping` connects, makes one service call and disconnects, and reports the times:

```sh
microrti-cli ping
```

```text
tcp://localhost:15164: connected in 5.022 ms, service round trip 0.25 ms, 6.125 ms in all
```

`--count N` repeats it, and `--json` gives numbers a script can use:

```sh
microrti-cli ping --count 3 --json
```

```text
{"connect_ms":4.441,"round_trip_ms":0.375,"rti":"tcp://localhost:15164","total_ms":5.692}
{"connect_ms":1.553,"round_trip_ms":0.322,"rti":"tcp://localhost:15164","total_ms":2.488}
{"connect_ms":4.881,"round_trip_ms":1.526,"rti":"tcp://localhost:15164","total_ms":8.123}
```

The exit status makes it a health check, for a script or a container:

```sh
microrti-cli ping && echo the RTI is up
```

When nothing listens, the exit status is 1 and the reason is on the standard error:

```text
microrti-cli: cannot connect to the RTI at tcp://localhost:15164: ConnectionFailed: cannot reach the RTI: tcp://localhost:15164: transport error: cannot connect to tcp://localhost:15164: Connection refused (os error 61)
```

## Remove an abandoned federation execution: destroy

A federation execution stays on the RTI until a federate destroys it. The chat example destroys its
room when the last participant leaves, but here the monitor was still joined when alice and bob left,
so the room stayed. `destroy` refuses while any federate is joined:

```sh
microrti-cli destroy Chat
```

```text
microrti-cli: federation execution Chat still has joined federates (see `members Chat`): FederatesCurrentlyJoined: federation execution 'Chat' has joined federates: alice, bob, HLAfederate-3
```

Once the monitor is stopped with Ctrl-C, nobody is left, and the same command works:

```text
$ microrti-cli members Chat
microrti-cli: federation execution Chat has no joined federates
$ microrti-cli destroy Chat
federation execution Chat destroyed
$ microrti-cli list
microrti-cli: the RTI at tcp://localhost:15164 has no federation executions
```

## What the tool uses

`list` and `members` call two services of the standard, List Federation Executions (4.7) and List
Federation Execution Members (4.9); `monitor` and `send` are ordinary federates that join, subscribe or
publish, and resign.

The Management Object Model (MOM, clause 11) is a set of object and interaction classes under
`HLAmanager` that the RTI itself publishes in every federation execution. Its objects describe the
federation and each joined federate, and its interactions let a federate query and adjust them. With
`--mom`, the monitor subscribes to those classes as well (see
[the Management Object Model](/docs/learn/concepts/#the-management-object-model) in the concepts page):

```text
monitoring Chat: 5 object classes, 94 interaction classes
discover    HLAmanager-federate-1 class=HLAobjectRoot.HLAmanager.HLAfederate federate=federate 00000000
discover    HLAmanager-federate-2 class=HLAobjectRoot.HLAmanager.HLAfederate federate=federate 00000000
discover    HLAmanager-federation class=HLAobjectRoot.HLAmanager.HLAfederation federate=federate 00000000
discover    alice class=HLAobjectRoot.Participant federate=alice
interaction HLAinteractionRoot.Communication federate=alice Sender="alice" Message="hi"
```

The MOM objects come from the RTI itself, so they show the handle `federate 00000000` with no name
behind it.

## The server's log

`microrti` logs to the standard error. At the default level, `info`, each line holds a UTC timestamp,
the level, the part of the server that wrote it and a message with its fields. This is alice arriving in
the session above:

```text
2026-12-01T17:31:33.018005Z  INFO microrti_fedpro::server: session created session=bf8972ddad3f9cda peer=Some(127.0.0.1:64129) transport=tcp
2026-12-01T17:31:33.018153Z  INFO microrti::service: session opened session=bf8972ddad3f9cda connection=1
2026-12-01T17:31:33.018456Z  INFO microrti::service: federate connected session=bf8972ddad3f9cda
2026-12-01T17:31:33.035066Z  INFO microrti::service: federation execution created session=bf8972ddad3f9cda federation=Chat
2026-12-01T17:31:33.046612Z  INFO microrti::service: federate joined session=bf8972ddad3f9cda federation=Chat federate=alice
```

and leaving:

```text
2026-12-01T17:31:48.388590Z  INFO microrti::service: federate resigned session=bf8972ddad3f9cda federation=Chat federate=alice
2026-12-01T17:31:48.389130Z  INFO microrti::service: federate disconnected session=bf8972ddad3f9cda
2026-12-01T17:31:48.389313Z  INFO microrti_fedpro::server: session ended session=bf8972ddad3f9cda reason=terminated by the federate
2026-12-01T17:31:48.389368Z  INFO microrti::service: session closed by the federate session=bf8972ddad3f9cda
```

The `session` field ties the lines of one federate together. These are the messages you will see:

| Message | When |
| --- | --- |
| `session created`, `session opened` | a federate opened a Federate Protocol session; `peer` is its address and port |
| `federate connected`, `federate disconnected` | the Connect and Disconnect services |
| `federation execution created`, `federation execution destroyed` | Create and Destroy Federation Execution |
| `federate joined`, `federate resigned` | Join and Resign Federation Execution. `federate` is the name the federate asked for, or its federate type when it let the RTI choose the name (the monitor appears as `federate=microrti-cli`) |
| `session ended`, `session closed by the federate` | the federate ended its session in the normal way |
| `session resumed` | the connection broke and the federate came back on a new one; `resent` counts the messages sent again |
| `session lost` (WARN) | the session is gone: purged after `rti_timeout_purge`, ended by a bad message, or ended by the RTI's shutdown |
| `federate lost` (WARN) | the federate of a lost session was still joined, so the RTI resigned it for its federation execution (4.1.6) |

Each `microrti-cli` command is a short session of its own, so a busy operator shows up as a run of
`session created` and `session closed by the federate` lines.

When a federate's process ends without resigning, its session waits for `rti_timeout_purge` in case it
comes back. With `--rti-timeout-purge 2` and bob's process killed with `kill -9`, the log had:

```text
2026-12-01T17:30:15.551473Z  INFO microrti_fedpro::server: session ended session=7e82c3f0a7e93b5d reason=session purged after RTI_TIMEOUT_PURGE
2026-12-01T17:30:15.552862Z  WARN microrti::service: session lost session=7e82c3f0a7e93b5d cause=session purged after RTI_TIMEOUT_PURGE
2026-12-01T17:30:15.552971Z  WARN microrti::service: federate lost session=7e82c3f0a7e93b5d federation=Chat federate=bob
```

and alice's chat printed `* bob left`, since the RTI deleted bob's object instance when it resigned him.

Stopping the RTI with Ctrl-C or `SIGTERM` ends the remaining sessions and prints totals:

```text
2026-12-01T17:31:49.767877Z  INFO microrti: shutdown requested signal="SIGINT"
2026-12-01T17:31:49.768160Z  INFO microrti::server: RTI stopped
2026-12-01T17:31:49.768191Z  INFO microrti: microrti stopped sessions=15 calls=102 callbacks=30
```

Federates still joined at that moment get a `session lost` and a `federate lost` line each. Refused
connections and failed service calls do not appear at `info`; start the RTI with `--log-level debug` to
see them. [Configure the RTI](/docs/guides/configure/#logging) has the details, including `RUST_LOG`.

## Next steps

* [Configure the RTI](/docs/guides/configure/): the listeners, timeouts and log level used above.
* [TLS and authorisation](/docs/guides/security/): run these commands against a protected RTI.
* [The concepts of HLA](/docs/learn/concepts/): federation executions, federates, objects and
  interactions.
