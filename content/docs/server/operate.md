---
aliases: ["/docs/guides/operate/"]
title: "Watch and operate a federation"
linkTitle: "microrti-cli: watch and operate"
seoTitle: "Monitor an HLA federation with microrti-cli | MicroRTI"
weight: 32
description: "Watch a running HLA federation with microrti-cli and the MicroRTI administration API: list federates, read decoded traffic and events, resign a federate."
---

# Watch and operate a federation

`microrti-cli` is the operator tool of MicroRTI, the HLA 4 RTI. It is a client of the HTTP administration
API of the `microrti` server: it reads what the server knows (federation executions, federates, object
instances with the last value of each attribute, logical time, sessions, the event log), streams the
traffic of a federation execution decoded with its FOM, and runs a few actions such as resigning a
federate. It never joins a federation execution, so it does not appear among the federates and cannot
slow a federation down. This page runs each command against two `chat` federates, then explains what the
`microrti` server writes in its own log.

> [!NOTE]
> Coming from 0.5? Version 0.6.0 rewrote `microrti-cli`. `monitor`, `list`, `members` and `send` joined
> federation executions as a federate and are gone: `federation watch` replaces `monitor` (with
> `federation objects` and `federation object` for the instances that already exist), `federations list`
> replaces `list`, and `federates list` replaces `members`. `send` has no replacement, because the tool
> no longer joins: data comes from a federate ([send a line](#send-a-line-to-the-federation)). `--rti` is
> now the URL of the administration API, and `ping --fedpro` checks a Federate Protocol listener.

## Turn the administration API on

The API is off unless you ask for it, with `--admin-listen` on the command line or `listen` in the
`[admin]` table of the RID. Its standard port is 15170:

```sh
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170
```

```text
listening on tcp://127.0.0.1:15164
listening on http://127.0.0.1:15170
```

The same in a RID file:

```toml
[admin]
listen = "127.0.0.1:15170"
```

On your own machine there is nothing else to set up. The API wants a token with every request, but the RTI
generates one at each start and `microrti-cli` finds it. For a program other than `microrti-cli`, another
user or another machine, see
[protect the administration API](/docs/server/security/#protect-the-administration-api).
[Configure the RTI](/docs/server/configure/#administration-api) lists every key of `[admin]`.

The server also has a page for your browser, which `microrti-cli page` opens:
[the administration page](/docs/server/admin-page/).

The API reads a copy of the engine's state, taken under the engine lock and turned into JSON after the
lock is released. Its streams go through bounded buffers: a reader that is too slow loses records, and is
told how many, instead of holding the federation back. It is not in the Management Object Model, and it
counts neither in synchronization points nor in saves.

## Get microrti-cli

`microrti-cli` has its own installers and archives for macOS, Windows and Linux. You can also build it
with `cargo install --locked microrti-cli` or run it from a clone with `cargo run -p microrti-cli --`
followed by the arguments. See [Install and run the RTI](/docs/start/install/) for the commands and
downloads.

At a terminal, `microrti-cli` checks GitHub at most once a day and prints an update command on
standard error when a newer release is available. The check is skipped when standard output or
standard error is redirected, with `--json`, or when `CI` is set. Set `MICRORTI_NO_UPDATE_CHECK=1`
to turn it off.

Every command takes the same options:

| Option | Meaning |
| --- | --- |
| `--rti URL` | the administration API: `http://HOST:PORT` or `https://HOST:PORT`; default `http://127.0.0.1:15170`, or the environment variable `MICRORTI_RTI` |
| `--token-file FILE` | a file that holds the reader or admin token; without it, the environment variable `MICRORTI_TOKEN` holds the token itself. You need neither for an RTI that you started on the same machine without giving it a token |
| `--json` | print the data of the API unchanged, as JSON; one object per line for streams (or set `MICRORTI_CLI_FORMAT=json`) |
| `--timeout SECONDS` | how long to wait for an answer, or for a stream to start; default 10 |
| `--tls-trust-anchors FILE` | PEM file the certificate of an `https://` server must chain to (and, with `ping --fedpro`, that of a `tls://` or `wss://` listener) |
| `--tls-insecure` | accept any certificate of an `https://` server, for self-signed certificates on a test bench |

Errors go to the standard error as one line, `microrti-cli: <message>`, often followed by a `hint:` line,
and by a `command:` line when another command helps.
The exit status says what happened:

| Status | Meaning |
| --- | --- |
| 0 | success |
| 1 | failure: server error, unreadable answer, output not written |
| 2 | bad command line, or a value the API refused |
| 3 | not found: no such federation execution, federate, object instance, session or event |
| 4 | refused: no valid token, a token without the right role, or, for `ping --fedpro`, a password the RTI did not accept |
| 5 | the server cannot be reached, or the connection broke |
| 6 | conflict: for example a federation execution that still has joined federates |

The tool never asks a question. The actions that cannot be undone (`federation destroy`,
`federate resign`, `sessions close`, `server shutdown`) refuse to run without `--yes`.

## A federation to watch

The `chat` example is a chat room: each line you type is sent as an interaction of class
`Communication`, and each participant registers an object instance of class `Participant`. It comes
with the repository, not with the release archives. Start an RTI with its administration API, and two
`chat` federates, each in its own terminal:

```sh
# terminal 1: the RTI
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170

# terminals 2 and 3, from the clone
cargo run -p microrti-examples --bin chat -- --name alice
cargo run -p microrti-examples --bin chat -- --name bob
```

The API is on the default address of `microrti-cli`, so the commands below need no `--rti`. Type a few
lines in each `chat`. By the end of the session on this page, alice's terminal showed this (the lines
alice typed herself are not echoed back):

```text
* alice joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* bob joined
<bob> hi alice
<bob> see you there
* operator joined
<operator> lunch is ready
* operator left
* carol joined
<carol> bye
* carol left
<bob> are you there?
* bob left
chat: the RTI resigned this federate from its federation execution (Federate Resigned, 4.13): resigned by the administrator of the RTI
```

The `operator` and `carol` participants, bob's departure and the last line all come from commands further
down.

## Follow the traffic: federation watch

`federation watch` prints what the federates send, as the RTI accepts it: registrations, attribute
updates, interactions, directed interactions and deletions, with the values decoded by the FOM of the
federation execution. In a fourth terminal:

```sh
microrti-cli federation watch Chat
```

```text
interaction class=HLAinteractionRoot.Communication federate=1 Message="lunch at noon?" Sender="alice"
interaction class=HLAinteractionRoot.Communication federate=2 Message="see you there" Sender="bob"
register    object=3 name=operator class=HLAobjectRoot.Participant federate=3
update      object=3 class=HLAobjectRoot.Participant federate=3 Name="operator"
interaction class=HLAinteractionRoot.Communication federate=3 Message="lunch is ready" Sender="operator"
delete      object=3 federate=3
```

`federate=` is the handle of the federate that sent the record, and `object=` the handle of the object
instance; [`federates list`](#see-who-is-joined-federates-list) gives the names behind the federate
handles. The first lines alice and bob said came before the command started and are not there: the
server keeps no traffic, so the stream starts with what is sent after it opens. For the same reason the
registrations of alice and bob are missing, while the third participant, who joined later, shows from
`register` to `delete`. The object instances that exist are kept, though:
[`federation objects`](#look-inside-a-federation-execution) lists them.

The federation execution must exist when the command starts; otherwise it fails with exit status 3.
Once started, it follows the federation execution by its name: if the last federate destroys it and
another creates it again under the same name, the stream goes on with the new one. It runs until Ctrl-C,
SIGTERM or SIGHUP, or until a bound you give, and then exits with status 0. A second signal stops it at
once.

| Option | Effect |
| --- | --- |
| `--class C` | only this class, by qualified name, with or without the root, subclasses included; may be repeated |
| `--kind K` | only these kinds of records: `update`, `interaction`, `directed_interaction`, `register`, `delete`; comma-separated or repeated |
| `--seconds N`, `--count N` | stop after N seconds, or after N records |
| `--json` | one JSON object per record |

This one waits for the next chat line and stops:

```sh
microrti-cli federation watch Chat --class Communication --count 1
```

```text
interaction class=HLAinteractionRoot.Communication federate=1 Message="closing at six" Sender="alice"
```

This one keeps only registrations and deletions for three seconds, while a fourth participant, carol,
came in, said one line and left:

```sh
microrti-cli federation watch Chat --kind register,delete --seconds 3
```

```text
register    object=4 name=carol class=HLAobjectRoot.Participant federate=4
delete      object=4 federate=4
```

With `--json`, each record is one line that a script can read. Here is the interaction of the operator:

```text
{"seq":"5","kind":"interaction","time":"2026-12-09T23:38:30.244Z","federation":"Chat","federate":3,"class":"HLAinteractionRoot.Communication","tag":"","values":{},"parameters":{"Message":{"raw":"0000000e006c0075006e00630068002000690073002000720065006100640079","decoded":{"text":"lunch is ready"}},"Sender":{"raw":"00000008006f00700065007200610074006f0072","decoded":{"text":"operator"}}}}
```

Each value has its bytes in hexadecimal (`raw`) and, when the FOM data type could decode them, the
decoded value (`decoded`); [for scripts and agents](#for-scripts-and-agents) explains the format. When
the reader falls behind, the server drops records rather than wait, and the stream says how many with a
record `{"kind": "dropped", "count": n}`.

## List the federation executions: federations list

```sh
microrti-cli federations list
```

```text
NAME  TIME            FEDERATES  CREATED_AT
Chat  HLAfloat64Time  2          2026-12-09T23:38:19.916Z
```

One line per federation execution: its name, its logical time representation, the number of joined
federates and when it was created. With `--json`:

```text
{"items":[{"name":"Chat","time_representation":"HLAfloat64Time","federates":2,"created_at":"2026-12-09T23:38:19.916Z","created_by":{"session":"358acdad28abec8f","host":"127.0.0.1"}}],"total":1}
```

An RTI with none prints `no federation executions` and exits with 0.

## See who is joined: federates list

```sh
microrti-cli federates list Chat
```

```text
HANDLE  NAME   TYPE  HOST       SESSION           REGULATING  CONSTRAINED  JOINED_AT
1       alice  chat  127.0.0.1  358acdad28abec8f  false       false        2026-12-09T23:38:19.928Z
2       bob    chat  127.0.0.1  6156d681003db5d7  false       false        2026-12-09T23:38:21.577Z
```

Each line is a federate: its handle, name, federate type, the address it came from, its Federate Protocol
session and whether it is time-regulating or time-constrained. `microrti-cli` itself is not in the list,
since it never joins. With `--json`:

```text
{"items":[{"handle":1,"name":"alice","type":"chat","host":"127.0.0.1","session":"358acdad28abec8f","joined_at":"2026-12-09T23:38:19.928Z","regulating":false,"constrained":false},{"handle":2,"name":"bob","type":"chat","host":"127.0.0.1","session":"6156d681003db5d7","joined_at":"2026-12-09T23:38:21.577Z","regulating":false,"constrained":false}],"total":2}
```

A name that does not exist is an error, with exit status 3:

```text
microrti-cli: there is no federation execution named `Nope`
hint: GET /v1/federations lists them; the name is percent-encoded in the path
```

## Look inside a federation execution

`federation show Chat` prints the details of the federation execution: its time representation, MIM and
number of FOM modules, its switches and automatic resign action, the federates, the state of a save or a
restore, and how many synchronization points, object instances and regions it has.

`federation objects` lists the object instances, those of the Management Object Model included, which the
RTI registers itself (`rti` in the last column):

```sh
microrti-cli federation objects Chat
```

```text
HANDLE               NAME                   CLASS                                       REGISTERED_BY
1                    alice                  HLAobjectRoot.Participant (4)               alice (1)
2                    bob                    HLAobjectRoot.Participant (4)               bob (2)
9223372036854775808  HLAmanager-federation  HLAobjectRoot.HLAmanager.HLAfederation (3)  rti
9223372036854775809  HLAmanager-federate-1  HLAobjectRoot.HLAmanager.HLAfederate (2)    rti
9223372036854775810  HLAmanager-federate-2  HLAobjectRoot.HLAmanager.HLAfederate (2)    rti
```

`--class Participant` keeps one class and its subclasses, and `--registered-by rti`, or a federate handle,
keeps what one registered. `federation object` shows one instance: who owns each attribute, its last
value, decoded, and which federates know the instance, under which class:

```sh
microrti-cli federation object Chat 1
```

```text
handle: 1
name: alice
class: HLAobjectRoot.Participant (4)
registered_by: alice (1)
attributes:
  HANDLE  NAME                        OWNER  OWNERSHIP  VALUE    TIMESTAMP  PRODUCER  UPDATED_AT
  0       HLAprivilegeToDeleteObject  1      owned      -        -          -         -
  59      Name                        1      owned      "alice"  -          1         2026-12-09T23:38:19.932Z
known_by:
  FEDERATE  KNOWN_CLASS
  1         HLAobjectRoot.Participant (4)
  2         HLAobjectRoot.Participant (4)
```

The last values come from a cache of the server, which keeps the last accepted update of up to 100 000
instance attributes (`last_values` in `[admin]`). It records the updates that federates send, so the
attributes of the Management Object Model, which the RTI produces itself, have no value there.

`federation time` gives the logical time of each joined federate. The chat does not use time
management, so there is little to see here; a time-managed federation shows its lookahead, GALT, LITS and
pending requests, and `--follow --interval 0.5` polls it:

```sh
microrti-cli federation time Chat
```

```text
HANDLE  NAME   REG    CON    TIME  LOOKAHEAD  GALT  LITS  STATE    REQUEST  REQUESTED  GRANTS
1       alice  false  false  0.0   -          -     -     granted  -        -          0
2       bob    false  false  0.0   -          -     -     granted  -        -          0
```

The other commands of `federation`:

| Command | What it shows |
| --- | --- |
| `federation fom F` | the merged FOM (the FDD) as a tree of classes with their handles; `--xml` gives the XML document, `--out FILE` writes it to a file |
| `federation modules F`, `federation module F INDEX` | the FOM modules, who brought them, and the content of one |
| `federation sync-points F` | the synchronization points, with who has achieved them |
| `federation lost F` | the federates the RTI lost, with when and why |
| `federation diagnose-join F` | why a join may hang or fail: FOM modules being read by URL, a save or restore in progress, authorisation, the last refusals |

## One federate: federate show, perf, trace

The `federate` commands take the federation execution and a federate handle, or a federate name with
`--by-name`. `federate show` gives the federate's address, its FOM modules, the counters of the
Management Object Model (updates, reflections, interactions sent and received...), its time state, its
switches and its save, restore and synchronization state. `federate declarations` lists what it
publishes and subscribes, `federate ddm` its regions, and `federate objects` the instances it knows.

`federate perf` gives what the server measured for this federate over the last 1, 10 and 60 seconds:

```sh
microrti-cli federate perf Chat alice --by-name
```

```text
windows:
  SECONDS  CALLS_PER_SECOND  CALLBACKS_PER_SECOND  CALLBACK_RESPONSE_MS_AVG  CALLBACK_RESPONSE_MS_MAX  QUEUE_MS_AVG  QUEUE_MS_MAX
  1        0.0               0.0                   -                         -                         -             -
  10       0.2               0.1                   0.599                     0.599                     0.097         0.097
  60       0.14              0.36                  0.379                     0.776                     0.065         0.097
queue:
  callbacks_waiting: 0
  callbacks_awaiting_response: 0
totals:
  calls: 20
  callbacks: 14
  exceptions: 0
status:
  connection: ok
  performance: ok
```

`performance` turns to `warn` when callbacks have waited more than a second on average over ten
seconds, or when more than 1000 wait: the federate is not taking its callbacks fast enough.
`federate exceptions` lists the last 100 exceptions raised to the federate's calls, with a hint where the
server has one.

`federate trace` prints the calls and callbacks of one federate as they happen. Here alice for three
seconds, while bob asked a question and she answered:

```sh
microrti-cli federate trace Chat alice --by-name --seconds 3
```

```text
tracing federate alice of Chat (stream)
2026-12-09T23:38:51.912Z callback ReceiveInteraction class=HLAinteractionRoot.Communication producing_federate=2 parameters=Message="are you there?" Sender="bob"
2026-12-09T23:38:52.342Z call     SendInteraction class=HLAinteractionRoot.Communication parameters=Message="yes" Sender="alice" -> debug=SendInteractionResponse(SendInteractionResponse) (204 us)
```

The first line goes to the standard error. `--services` keeps some services, or groups of them such as
`group:time_management`, and `--no-callbacks` leaves the callbacks out. When the command ends, the trace
setting the federate had before is put back. With `--to file`, the server writes the trace to JSON-lines
files in its `trace_directory` instead, and goes on until `federate trace ... --off`.

### Trace a federate from its first call: trace-rules

`federate trace` needs a federate that has joined, so it misses the first calls, and everything when the
federate fails as it starts. A trace rule has the RTI trace each federate that matches it from its Join
Federation Execution on:

```sh
microrti-cli trace-rules add --federation Chat --federate-name dave --to both
```

Start dave, or start it again. The [administration page](/docs/server/admin-page/) shows its calls, and they
also go to a file in the `trace_directory` of the server, `trace-rule-<rule>-<start time>-1.jsonl`. Without
`--to both`, there is no file. A rule can choose by federation execution, federate name and federate type
(`--federate-type`); what you leave out matches any. `--services` and `--no-callbacks` are the options of
`federate trace`.

Rules stay until the RTI stops, or until `trace-rules remove` with the number that `trace-rules list` gives:

```sh
microrti-cli trace-rules list
```

```text
RULE  FEDERATION  FEDERATE  TYPE  SERVICES  CALLBACKS  TO    CREATED_AT
1     Chat        dave      -     -         true       both  2026-12-11T17:22:57.505Z
```

## The event log: events

The server keeps a log of what happened, newest first: sessions opened and closed, federation executions
created and destroyed, federates joined, resigned and lost, failed TLS handshakes, refusals, exceptions
raised to service calls, administration actions. The warnings of this session:

```sh
microrti-cli events --level warn
```

```text
SEQ  TIME                      LEVEL  KIND               HOST       FEDERATION  FEDERATE  MESSAGE
18   2026-12-11T17:20:25.465Z  warn   service_exception  127.0.0.1  Chat        -         DestroyFederationExecution raised FederatesCurrentlyJoined: federation execution 'Chat' has joined federates: alice, bob
15   2026-12-11T17:20:25.293Z  warn   service_exception  127.0.0.1  Chat        -         CreateFederationExecution raised FederationExecutionAlreadyExists: a federation execution named 'Chat' exists already
12   2026-12-11T17:20:20.984Z  warn   service_exception  127.0.0.1  Chat        -         DestroyFederationExecution raised FederatesCurrentlyJoined: federation execution 'Chat' has joined federates: alice, bob
9    2026-12-11T17:20:20.975Z  warn   service_exception  127.0.0.1  Chat        -         CreateFederationExecution raised FederationExecutionAlreadyExists: a federation execution named 'Chat' exists already
6    2026-12-11T17:20:15.752Z  warn   service_exception  127.0.0.1  Chat        -         CreateFederationExecution raised FederationExecutionAlreadyExists: a federation execution named 'Chat' exists already
```

These are normal for `chat`: each one tries to create the room before it joins, which fails when the room
exists, and tries to destroy it when it leaves, which fails while others are still in it. The filters
are `--level`, `--kind`, `--federation`, `--federate`, `--session` and `--host`. The command shows one
page, 100 events by default, and says how to get the next one:

```sh
microrti-cli events --federation Chat --limit 5
```

```text
SEQ  TIME                      LEVEL  KIND               HOST       FEDERATION  FEDERATE   MESSAGE
18   2026-12-11T17:20:25.465Z  warn   service_exception  127.0.0.1  Chat        -          DestroyFederationExecution raised FederatesCurrentlyJoined: federation execution 'Chat' has joined federates: alice, bob
17   2026-12-11T17:20:25.465Z  info   federate_resigned  127.0.0.1  Chat        carol (4)  federate carol resigned from Chat
16   2026-12-11T17:20:25.293Z  info   federate_joined    127.0.0.1  Chat        carol (4)  federate carol (type chat) joined Chat
15   2026-12-11T17:20:25.293Z  warn   service_exception  127.0.0.1  Chat        -          CreateFederationExecution raised FederationExecutionAlreadyExists: a federation execution named 'Chat' exists already
12   2026-12-11T17:20:20.984Z  warn   service_exception  127.0.0.1  Chat        -          DestroyFederationExecution raised FederatesCurrentlyJoined: federation execution 'Chat' has joined federates: alice, bob
5 of 12 shown; the next page: --cursor cc
```

`events --follow` prints new events as they come, for example
`microrti-cli events --follow --kind federate_joined,federate_lost --seconds 60`, and `events show SEQ`
prints one. The server keeps the last 10 000 events in memory; with `event_log_directory` in `[admin]`
it also writes every event to JSON-lines files, with rotation.

## Sessions

Every federate talks to the RTI through a Federate Protocol session:

```sh
microrti-cli sessions list
```

```text
ID                TRANSPORT  PEER             STATE   CONNECTED  FEDERATION  FEDERATE   LAST_ACTIVITY_AT
358acdad28abec8f  tcp        127.0.0.1:62253  active  true       Chat        alice (1)  2026-12-09T23:38:37.099Z
6156d681003db5d7  tcp        127.0.0.1:62254  active  true       Chat        bob (2)    2026-12-09T23:38:37.099Z
```

The id is the one the server's log uses. It is derived from the session identifier of the Federate
Protocol, which is never shown, since whoever holds it can resume the session. `sessions show ID` adds the
counters of messages, bytes, calls, callbacks and heartbeats, and the queue of the session.
`sessions close ID --yes` ends a session the way `rti_timeout_purge` would: a federate still joined on it
is lost.

## Send a line to the federation

`microrti-cli` sends nothing to a federation: `send` was removed in 0.6.0 along with every command that
joined. Data comes from federates. For the chat room, a third `chat` that reads one line and leaves does
the job; this is where the operator's line above came from:

```sh
printf 'lunch is ready\n' | cargo run -p microrti-examples --bin chat -- --name operator
```

```text
* operator joined Chat at tcp://localhost:15164; type a line to say it, end the input (Ctrl-D) to leave
* alice joined
* bob joined
* left Chat
```

For another FOM, a small federate does the same; [your first federate in Python](/docs/start/first-federate-python/)
sends an interaction in a few lines.

## Check that the RTI answers: health and ping

`health` asks the API whether it answers, and prints `ok`. Its exit status, 0 or 5, makes it a health
check for a script or a container. It needs no token:

```sh
microrti-cli health && echo the API answers
```

`ping`, which needs the token, reports how long the API took to answer, and `--count N` repeats it:

```sh
microrti-cli ping
```

```text
http://127.0.0.1:15170: healthz 1.383 ms, server 0.389 ms (microrti 0.7.0)
```

```sh
microrti-cli ping --count 3 --json
```

```text
{"rti":"http://127.0.0.1:15170","healthz_ms":1.588,"server_ms":0.462,"name":"microrti","version":"0.7.0"}
{"rti":"http://127.0.0.1:15170","healthz_ms":0.273,"server_ms":0.335,"name":"microrti","version":"0.7.0"}
{"rti":"http://127.0.0.1:15170","healthz_ms":0.29,"server_ms":0.345,"name":"microrti","version":"0.7.0"}
```

`ping --fedpro ADDRESS` checks a Federate Protocol listener instead, and works without the API: it opens
a session, connects and disconnects, without joining. It takes `--password`, `--setting KEY=VALUE` and
`--tls-trust-anchors` like a federate:

```sh
microrti-cli ping --fedpro tcp://127.0.0.1:15164
```

```text
tcp://127.0.0.1:15164: connected in 2.178 ms, disconnected in 0.587 ms, 2.765 ms in all
```

When nothing answers at the address of the API, the exit status is 5 and the hint names the usual cause:

```text
microrti-cli: GET http://127.0.0.1:15170/healthz: connection refused
hint: is the server running, with an administration listener at that address ([admin] listen in its RID, or --admin-listen)?
```

## Act: resign a federate, destroy a federation execution

Actions need `--yes` and the admin token. The token the RTI generates is one; a reader token is not
enough. A federation execution stays on the RTI until a federate destroys it, or until you do. Destroy
Federation Execution (4.6) is refused while federates are joined, and so is `federation destroy`:

```sh
microrti-cli federation destroy Chat --yes
```

```text
microrti-cli: the federation execution 'Chat' has joined federates: alice (1), bob (2)
hint: resign them first, or destroy with force=true&resign_action=<action>
command: microrti-cli federation destroy F --yes --force --resign-action A
```

The exit status is 6. `federate resign` resigns one federate on its behalf, as the MOM interaction
`HLAresignFederationExecution` does (Resign Federation Execution, 4.12), with the resign action you choose:

```sh
microrti-cli federate resign Chat bob --by-name --resign-action delete_objects --yes
```

```text
federate bob resigned from Chat
```

Bob's session stays open, and the RTI tells bob with the callback Federate Resigned (4.13). `chat` stops
there and says why:

```text
chat: the RTI resigned this federate from its federation execution (Federate Resigned, 4.13): resigned by the administrator of the RTI
```

The resign action deleted bob's `Participant`, so alice printed `* bob left`. `--force` resigns every
joined federate, in handle order, before it destroys the federation execution:

```sh
microrti-cli federation destroy Chat --yes --force --resign-action cancel_then_delete_then_divest
```

```text
federation Chat destroyed
resigned federates: 1
```

Alice got the same notice as bob. The resign actions are `unconditionally_divest_attributes`,
`delete_objects`, `cancel_pending_ownership_acquisitions`, `delete_objects_then_divest`,
`cancel_then_delete_then_divest` and `no_action`. None of these actions can be undone. The server also
takes `server log FILTER` (a new log filter until it stops, in the syntax of `RUST_LOG`) and
`server shutdown --yes`, which stops it as SIGTERM does.

## For scripts and agents

With `--json`, the standard output is the data of the API unchanged, on one line: the JSON mapping of
protobuf (ProtoJSON) of the messages of the API's schema, `microrti.admin.v1`. A few rules make it safe
for any reader:

* integers of 64 bits are strings: sequence numbers (`"seq":"5"`), handles of object instances
  (`"9223372036854775808"`), counters and logical times. Integers of 32 bits, such as federate and class
  handles, are numbers;
* an attribute or parameter value is `{"raw": "<hex>", "decoded": {...}}`, with `error` instead of
  `decoded` when it could not be decoded. `decoded` has one member named after the kind of value:
  `{"text": "alice"}`, `{"boolean": true}`, `{"int32": 7}`, `{"int64": "7"}`, `{"enumerator": ...}`,
  `{"record": ...}`. The FOM data type decides the member, never the number: an `HLAinteger64BE` that
  holds 7 is `{"int64": "7"}`;
* in the answers of the API, a field without a value is left out rather than written as `null`. A list
  that `microrti-cli` assembles from several pages has no `next_cursor` either, like the last page of the
  API.

Errors go to the standard error as the error object of the API, with the same exit statuses:

```text
{"error":{"code":"unreachable","message":"GET http://127.0.0.1:15170/healthz: connection refused","hint":"is the server running, with an administration listener at that address ([admin] listen in its RID, or --admin-listen)?"}}
```

`microrti-cli describe` prints, as one JSON document, every command with its arguments, options and help,
the exit statuses, the environment variables, the `.proto` files of the schema, and the OpenAPI document
of the server (`--offline` leaves the server out). `microrti-cli api METHOD PATH` calls any operation and
prints the whole answer, envelope included:

```sh
microrti-cli api GET /v1/federations
```

```text
{
  "as_of": "2026-12-09T23:38:04.397Z",
  "revision": "627",
  "data": {
    "items": [],
    "total": 0
  }
}
```

Any HTTP client can do the same: the [reference of the API](/docs/reference/admin-api/) describes every
operation. [Operate MicroRTI with an AI agent](/docs/server/agents/) has prompts that use these commands.

### The OpenAPI document

An OpenAPI 3.1 document describes the whole API for programs, with the role each operation needs
(`x-role`) and the JSON Schema of every body. This site has
[the one of the latest release](https://microrti.org/docs/reference/admin-api/openapi.json). Every server
gives its own:

```sh
microrti-cli api GET /v1/openapi.json > openapi.json
```

Any other HTTP client must send a token, and the reader token is enough. With curl, this is the token that
the RTI generated ([where it is](/docs/server/security/#the-token-the-rti-generates)):

```sh
printf 'Authorization: Bearer %s' "$(cat ~/.microrti/tokens/admin-127.0.0.1-15170*.token)" |
    curl -fsS -H @- http://127.0.0.1:15170/v1/openapi.json -o openapi.json
```

Client generators read this document. For example,
[openapi-python-client](https://github.com/openapi-generators/openapi-python-client) writes a typed
Python client of the API:

```sh
pipx run openapi-python-client generate --path openapi.json
```

This client reads the JSON resources; its `AuthenticatedClient` takes the token. The generator warns that
it leaves out the answer of the operation that returns a FOM module as XML. For the live streams, use
`microrti-cli` or a library that reads Server-Sent Events.

## The server's log

`microrti` logs to the standard error. At the default level, `info`, each line holds a UTC timestamp,
the level, the part of the server that wrote it and a message with its fields. This is alice arriving in
the session above:

```text
2026-12-09T23:38:19.898128Z  INFO microrti_fedpro::server: session created session=358acdad28abec8f peer=Some(127.0.0.1:62253) transport=tcp
2026-12-09T23:38:19.898305Z  INFO microrti::service: session opened session=358acdad28abec8f connection=1
2026-12-09T23:38:19.898634Z  INFO microrti::service: federate connected session=358acdad28abec8f
2026-12-09T23:38:19.916592Z  INFO microrti::service: federation execution created session=358acdad28abec8f federation=Chat
2026-12-09T23:38:19.928827Z  INFO microrti::service: federate joined session=358acdad28abec8f federation=Chat federate=alice federate_type=chat
```

and leaving, when the `federation destroy --force` above resigned her:

```text
2026-12-09T23:39:08.323525Z  INFO microrti::service: federate resigned by the RTI session=358acdad28abec8f federation=Chat federate=alice federate_type=chat
2026-12-09T23:39:08.323671Z  INFO microrti::service: federation execution destroyed by the administrator federation=Chat
2026-12-09T23:39:08.323988Z  INFO microrti::service: federate disconnected session=358acdad28abec8f
2026-12-09T23:39:08.324409Z  INFO microrti_fedpro::server: session ended session=358acdad28abec8f reason=terminated by the federate
2026-12-09T23:39:08.324566Z  INFO microrti::service: session closed by the federate session=358acdad28abec8f
```

The `session` field ties the lines of one federate together, and is the id that `sessions list` shows.
These are the messages you will see:

| Message | When |
| --- | --- |
| `administration API listening` | at start, when the API is on; `endpoint` is its URL |
| `no token is configured for the administration API: one was generated` | at start, when the settings give the API no token; `file` is [where the token is](/docs/server/security/#the-token-the-rti-generates) |
| `the administration API is open to other hosts over plain HTTP` (WARN) | at start: its address can be reached from other machines and is not `https://`, so the tokens cross the network in clear |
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
| `WebSocket handshake refused: origin not allowed` (WARN) | a web page whose origin is not in `websocket_allowed_origins` tried to reach a `ws` or `wss` listener; `origin` is the page's origin (see [browser pages](/docs/server/security/#browser-pages-and-websocket-listeners)) |
| `reading the FOM modules named by URL` | a Create or Join Federation Execution named FOM modules by URL, which the RTI reads before it carries the service out; `count` is their number and `urls` the URLs, with any user name and password in them masked as `***` (see [FOM modules named by URL](/docs/server/fom-urls/)) |
| `federation save written`, `federation save read` | only with `save_directory`: a save written to its file, or read back for a restore |
| `federation restore failed` (WARN) | a Request Federation Restore was refused or could not be carried out; `label` names the save and `reason` says why, for example a damaged file or one written by an older server (see [federation saves](/docs/server/federation-saves/)) |
| `HLA_CALL_REQUEST larger than max_message_size dropped` (WARN) | a service call over `max_message_size`, refused (see [message size](/docs/server/configure/#message-size)) |

Reading the API leaves no line in this log. The event log of the API holds most of the same events in a
structured form. It also records every action taken through the API as an `admin_action` event, and the
requests the API refused as `access_refused` events, with the address they came from. A `ping --fedpro` is
a short session of its own, so it shows as a `session created` and a `session closed by the federate`.

When a federate's process ends without resigning, its session waits for `rti_timeout_purge` in case it
comes back. With `--rti-timeout-purge 2` and bob's process killed with `kill -9`, the log had:

```text
2026-12-01T20:22:12.531731Z  INFO microrti_fedpro::server: session ended session=89a0a27b92187947 reason=session purged after RTI_TIMEOUT_PURGE
2026-12-01T20:22:12.533676Z  WARN microrti::service: session lost session=89a0a27b92187947 cause=session purged after RTI_TIMEOUT_PURGE
2026-12-01T20:22:12.533759Z  WARN microrti::service: federate lost session=89a0a27b92187947 federation=Chat federate=bob federate_type=chat
```

and alice's chat printed `* bob left`, since the RTI deleted bob's object instance when it resigned him.
`microrti-cli federation lost Chat` lists such federates with the time and the cause.

Stopping the RTI with Ctrl-C or `SIGTERM` ends the remaining sessions and prints totals:

```text
2026-12-09T23:39:18.842897Z  INFO microrti: shutdown requested signal="SIGINT"
2026-12-09T23:39:18.852082Z  INFO microrti::server: RTI stopped
2026-12-09T23:39:18.852212Z  INFO microrti: microrti stopped sessions=4 calls=80 callbacks=38
```

Federates still joined at that moment get a `session lost` and a `federate lost` line each.

A client that fails the TLS handshake shows up as an `info` line, and a federate refused for its
password as a warning, both with the address they came from. These two are from [TLS and authorisation](/docs/server/security/):

```text
2026-12-09T23:42:13.705324Z  INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62341 transport=tls error=transport error: TLS handshake: received fatal alert: UnknownCA
2026-12-09T23:42:13.738538Z  WARN microrti::service: authorization refused session=8786a027278ad096 peer=127.0.0.1:62347 service="Connect" exception=Unauthorized details=wrong password
```

Other failed service calls do not appear at `info`; start the RTI with `--log-level debug` to see them,
or read them in the event log with `microrti-cli events --kind service_exception`. When nobody reads the
standard error, the RTI drops log lines instead of slowing down, and says how many at shutdown.
[Configure the RTI](/docs/server/configure/#logging) has the details, including `RUST_LOG`.

## Next steps

* [Configure the RTI](/docs/server/configure/): the listeners, timeouts, log level and `[admin]` table
  used above.
* [The administration page](/docs/server/admin-page/): the same in your browser.
* [TLS and authorisation](/docs/server/security/): tokens and HTTPS for the API, and a protected RTI.
* [Operate MicroRTI with an AI agent](/docs/server/agents/): the same commands, driven by an agent.
* [The concepts of HLA](/docs/learn/concepts/): federation executions, federates, objects and
  interactions.
