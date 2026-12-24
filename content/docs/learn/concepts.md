---
title: "The concepts of HLA, one by one"
seoTitle: "HLA concepts: federate, federation, RTI, FOM | MicroRTI"
weight: 5
description: "Each concept of HLA in plain words, on one chat example: federation, federate, RTI, callbacks, FOM modules, objects, interactions, ownership, DDM, MOM."
---

# The concepts of HLA, one by one

This page goes through the concepts of HLA 4 (IEEE 1516-2025) in the order you meet them when you write a
federate. Each section says what the concept is and why you would use it, names the services of
IEEE 1516.1-2025 involved (with their clause numbers), and points to where MicroRTI implements it. The
services marked † are callbacks: the RTI invokes them on the federate. Terms in bold are defined where
they first appear, and all of them are in the [glossary](/docs/learn/glossary/).

## The running example

The repository has a chat room written as an HLA federation: the `chat` program in
[`crates/microrti-examples`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/src/bin/chat.rs).
Each copy of `chat` is a federate. Its FOM module,
[`Chat.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Chat.xml), defines
two classes:

| Kind | Class | Members | Data type |
| --- | --- | --- | --- |
| object class | `Participant`: somebody in the room | attribute `Name` | `HLAunicodeString` |
| interaction class | `Communication`: one line said | parameters `Sender` and `Message` | `HLAunicodeString` |

Start an RTI and two `chat` programs named `alice` and `bob` (the
[five-minute tour](/docs/start/tour/) has the commands). Here is bob's terminal
while alice joins, says one line and leaves:

```text
* bob joined Chat at tcp://127.0.0.1:62323; type a line to say it, end the input (Ctrl-D) to leave
* alice joined
<alice> hello bob
* alice left
* left Chat; the room is closed
```

The three lines in the middle are callbacks from the RTI; the sections below say which.

## Federation execution

A federation execution is one running federation, known by a name that is unique on its RTI. The first
federate creates it and gives the FOM modules and, if it wants, the **logical time representation**: the
type of every logical time value in that execution, such as a 64-bit floating-point number
([the two time representations](/docs/learn/time/#the-two-time-representations)).
Federates join it, work, and resign; when nobody is left, a federate destroys it. One RTI can run any
number of federation executions side by side, and nothing passes from one to another: two test runs on
the same RTI under different names do not see each other.

Services: Create Federation Execution (4.5), Destroy Federation Execution (4.6), which is refused while
federates are joined, and List Federation Executions (4.7), answered by Report Federation Executions †
(4.8).

In MicroRTI, the chat creates `Chat` when it does not exist, and its last participant destroys it, hence
"the room is closed" above. `microrti-cli` lists the federation executions of a running server with their
time representation ([federations list](/docs/server/operate/#list-the-federation-executions-federations-list)). The handlers are in
[`crates/microrti-engine/src/services/federation.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/src/services/federation.rs).

## Federate

A federate is one member of a federation execution, usually a program of its own: a simulator, a
recorder, a bridge to real equipment, a monitoring tool. The standard is more precise (IEEE 1516-2025,
3.1): the program is a **federate application**, and each time it joins a federation execution it
becomes a new **joined federate**. These pages say "federate" for both when the difference does not
matter.

A federate connects to the RTI (Connect, 4.2), joins a federation execution under a name that must be
unique there and a **federate type** of its choice, a free label such as `chat` (Join Federation
Execution, 4.11). At the end it resigns (Resign Federation Execution, 4.12) and disconnects (Disconnect,
4.3). When it resigns it gives a **resign action** for what it still holds. Its object instances can be
deleted, or **divested**: their attributes are released without an owner, for another federate to take
over (see [ownership](#ownership)). Its pending requests to acquire attributes can be cancelled. The
standard offers each of these alone, deleting then divesting, all three (cancel, delete, then divest), or
nothing (4.12.1).

A federate that vanishes without resigning, because its process crashed or its network went away, is
**lost**. The RTI then resigns it on its behalf (4.1.6) with the **automatic resign directive**. That is
a **switch**: a setting of the federation execution or of one federate, whose initial value comes from
the switches table of the FOM (IEEE 1516.2-2025, 4.13). This one holds the resign action to use when a
federate is lost. `Chat.xml` sets it to `CancelThenDeleteThenDivest`,
which is also the standard's default (IEEE 1516.2-2025, 4.13.3): pending acquisitions are cancelled,
then the participant's object is deleted, so the others see `* alice left`.

Over the Federate Protocol, a federate's link to the RTI is a **session**, which can outlive a broken
connection ([the Federate Protocol](#the-federate-protocol)). In MicroRTI, a federate whose connection
breaks can reconnect and resume its session as if nothing had happened; it is lost only if it does not
come back in time. The others still see it in the room until then. The two timeouts are set in the
server's configuration ([Federate Protocol timeouts](/docs/server/configure/#federate-protocol-timeouts)).

When a federate joins, the RTI gives it a **federate handle**, a short value that identifies it in
service calls and callbacks. One process may hold several federates: `restaurant demo` runs a waiter and
a guest in the same program. `microrti-cli federates list Chat` lists who is joined, with the federate
handle and the federate type of each:

```text
HANDLE  NAME  TYPE  HOST       SESSION           REGULATING  CONSTRAINED  JOINED_AT
1       bob   chat  127.0.0.1  9512b0507d0a1c1d  false       false        2026-12-09T23:41:33.291Z
```

A federate that joins without a name gets one from MicroRTI: `HLAfederate-` followed by its federate
handle.

## The RTI

The Run-Time Infrastructure (RTI) is the software every federate talks to. It keeps the federation
executions, knows which federate publishes and subscribes to what, and routes every update and
interaction. It enforces the rules (only the owner of an attribute may update it, nobody may send into
another federate's past) and coordinates logical time. Federates never open connections to each other.

In MicroRTI the RTI is
[`microrti-engine`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine), a
deterministic state machine without any input or output of its own. It runs in one of two hosts. The
`microrti` server puts it behind Federate Protocol listeners on TCP, TLS, WebSocket and secure
WebSocket. `EmbeddedRti`, in the Rust, Python and Java clients, makes it an RTI inside your process
([an RTI inside your process](/docs/clients/embedded/)). The
[architecture page](/docs/reference/architecture/) shows how the pieces fit.

## Ambassadors and callbacks

Everything between a federate and the RTI goes through two objects. The **RTI ambassador** is the one
your code calls, with one method per service: register this object, send this interaction, advance my
time to 10. The **federate ambassador** is the one your code supplies and the RTI calls back, with one
method per callback: an object was discovered, an interaction arrived, your time advance is granted.

You choose when callbacks run with the callback model, given at Connect (4.2):

* evoked: callbacks wait in a queue until your code asks for them with Evoke Callback (10.57) or Evoke
  Multiple Callbacks (10.58), so they run on your thread, inside your main loop;
* immediate: callbacks run as soon as they arrive, on a thread of the client library, while your own
  threads do something else.

A few services may not be invoked from inside a callback (12.8), and Disable Callbacks and Enable
Callbacks (10.60, 10.59) pause and resume delivery.

In the Rust client of MicroRTI, the callbacks of one federate never run at the same time, whatever the
model. The RTI ambassador is `RtiAmbassador`, and the federate ambassador is either your implementation
of the `FederateAmbassador` trait or a closure that receives `Callback` values, wrapped in
`CallbackFn`. The callback models are `CallbackModel::Evoked` and `CallbackModel::Immediate`; in Python
they are `CallbackModel.EVOKED` and `CallbackModel.IMMEDIATE`, and you subclass `FederateAmbassador`.
These lines come from
[`minimal_federate.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/examples/minimal_federate.rs),
a whole federate in about thirty lines:

```rust
let (queue, callbacks) = std::sync::mpsc::channel();
let federate_ambassador = CallbackFn::new(move |callback: Callback| queue.send(callback).or(Ok(())));
let rti = RtiAmbassador::new();
let configuration = RtiConfiguration::new().with_rti_address(address);
rti.connect_with_configuration(federate_ambassador, CallbackModel::Evoked, &configuration)?;
// ...
rti.evoke_callback(Duration::from_millis(100))?;
for callback in callbacks.try_iter() {
    if let Callback::ReceiveInteraction { parameter_values: said, .. } = callback {
        // ...
    }
}
```

The callback model lives in the client library alone: the RTI sends callbacks over the Federate
Protocol session as they become due, and the client holds them back or delivers them. `chat` takes
`--callback-model evoked` or `immediate` (the default) to show both.

## FOM modules and the MIM

The FOM says what a federation can exchange: object classes with their attributes, interaction classes
with their parameters, and the data type of each attribute and parameter. It has a few more tables, such
as dimensions for regions, transportation types, the logical time types and switches. It is an XML document in the format
of IEEE 1516.2-2025, the Object Model Template. [FOM modules](/docs/learn/fom/) builds a small one step by step.

A FOM is usually split into modules: a base module that every federate uses, plus modules for one domain
or one federate. The federate that creates the federation execution gives a list of modules, and a
federate that joins may add more. The RTI merges them into the **current FOM** of the federation
execution: the union of its modules and of the MIM (see below).
From it the RTI extracts the data it works with, the **FDD** (FOM Document Data, 4.1.4): class trees,
attributes and parameters with their transportation and order, dimensions, switches and a few more
tables. Modules must agree where they overlap, or the RTI refuses them with `InconsistentFOM`.

The **MIM** (MOM and Initialization Module, Annex G of 1516.1) is a module the RTI loads before all others.
It defines the roots `HLAobjectRoot` and `HLAinteractionRoot`, the classes of the Management Object Model,
the standard data types such as `HLAunicodeString` and `HLAinteger32BE`, and the transportation types
`HLAreliable` and `HLAbestEffort`. Your modules build on it: `Chat.xml` uses `HLAunicodeString` without
defining it. The data types of the two standard time representations, `HLAinteger64Time` and
`HLAfloat64Time`, are in the MIM too; clause 12.4 of 1516.1 says how they behave.

In MicroRTI,
[`microrti-fom`](https://github.com/microrti/microrti/tree/main/crates/microrti-fom) reads, checks and
merges modules, and has the standard MIM built in. It reads the 2025 format and also the 2010 format of
HLA Evolved. Joining with more modules never changes a handle given out before. A federation execution
can be created with a MIM of your own (the "with MIM" variants of Create Federation Execution), as long as
it extends the standard one.

## Object classes and interaction classes

An **object class** describes something that lasts and has a state: a participant, a vehicle, a radar.
Its **attributes** are the parts of that state. An **object instance** is one such thing during a run:
alice's `Participant` in the chat room. One federate registers it and the others discover it; from then
on the owner sends new values of its attributes and the others receive them. The RTI keeps track of
every instance until it is deleted, so a federate that arrives late still discovers what exists.

An **interaction class** describes an event: something that happens once, such as one line said in the
chat room, a shot fired or a customer paying. Its **parameters** carry the details. An interaction is not
kept anywhere: a federate that subscribes later never sees the ones sent before.

When you design a FOM and hesitate between the two, ask whether a federate that joins late should learn
about the thing. If it should, make it an object; if it only counts at the moment it happens, make it an
interaction.

Classes form two trees, under `HLAobjectRoot` and `HLAinteractionRoot`, and a subclass inherits the
attributes or parameters of its parents. A federate receives things as the class it subscribed to. In the
Restaurant FOM of IEEE 1516.2, a guest that subscribes to `Food.Drink` and to `Food.Drink.Soda` discovers
a glass of water as a `Drink` and a soda as a `Soda`. The class a federate registered an instance with,
or discovered it as, is the instance's **known class** for that federate (IEEE 1516.1-2025, 3.1).
`restaurant demo` runs that case and checks it.

In the FOM everything has a name, but services take **handles**, short values the RTI hands out. A
federate asks for them once with Get Object Class Handle (10.4), Get Attribute Handle (10.9), Get
Interaction Class Handle (10.13) and Get Parameter Handle (10.15). Values of attributes and parameters
travel as bytes that the RTI does not read; their encoding follows the data types of the FOM (IEEE
1516.2, 4.14). MicroRTI has
[`microrti-encoding`](https://github.com/microrti/microrti/tree/main/crates/microrti-encoding) for that,
and the Python client has `microrti.encoding`.

## Declaration management: publish and subscribe

Before a federate registers an instance of a class or sends an interaction, it declares that it
**publishes** the class: "I may produce these". To receive anything, it **subscribes**: "send me these".
The RTI routes with these declarations: an update goes only to the federates that subscribed to that
class and attribute, an interaction only to those that subscribed to its class.

Services: Publish Object Class Attributes (5.2), Publish Interaction Class (5.4), Subscribe Object Class
Attributes (5.8) and Subscribe Interaction Class (5.10), with their Unpublish and Unsubscribe
counterparts (5.3, 5.5, 5.9, 5.11). HLA 4 adds directed interactions, addressed to one object instance,
with their own publish and subscribe services (5.6, 5.7, 5.12, 5.13) and Send Directed Interaction
(6.14). A federate receives one if it subscribed by ownership and owns an attribute of that instance,
or if it subscribed universally and knows the instance (5.12, 6.1.8).

The RTI can also tell a publisher whether anybody listens, so that it stays quiet otherwise. It does so
with Start Registration For Object Class † and Stop Registration For Object Class † (5.14, 5.15), Turn
Interactions On † and Turn Interactions Off † (5.16, 5.17). A federate turns these advisories on or off
with switches (10.35, 10.41).

Each `chat` publishes `Participant` (attribute `Name`) and `Communication`, then subscribes to both. In
MicroRTI the handlers are in
[`services/declaration.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/src/services/declaration.rs)
of the engine.

## Object management

Object management is the traffic itself. This is what one federate calls, and what the others receive:

| The federate calls | The subscribers receive |
| --- | --- |
| Register Object Instance (6.8) | Discover Object Instance † (6.9) |
| Update Attribute Values (6.10) | Reflect Attribute Values † (6.11) |
| Send Interaction (6.12) | Receive Interaction † (6.13) |
| Delete Object Instance (6.16) | Remove Object Instance † (6.17) |
| Request Attribute Value Update (6.21) | the owner receives Provide Attribute Value Update † (6.22) and answers with an update |

The same exchange in the chat room, as a sequence: alice calls the RTI, and the RTI calls bob back. alice
and bob never talk to each other directly.

```mermaid
sequenceDiagram
    participant alice
    participant RTI
    participant bob
    alice->>RTI: Register Object Instance (6.8), class Participant
    RTI-->>bob: Discover Object Instance † (6.9)
    alice->>RTI: Update Attribute Values (6.10), Name = "alice"
    RTI-->>bob: Reflect Attribute Values † (6.11)
    alice->>RTI: Send Interaction (6.12), Communication
    RTI-->>bob: Receive Interaction † (6.13)
    alice->>RTI: Delete Object Instance (6.16)
    RTI-->>bob: Remove Object Instance † (6.17)
```

In bob's terminal at the top of this page, `* alice joined` is Discover Object Instance, `<alice> hello bob`
is Receive Interaction and `* alice left` is Remove Object Instance. An instance can be registered under a
name reserved first with Reserve Object Instance Name (6.2); the chat names each participant's object
after the participant that way. Every update and interaction may carry a user-supplied tag, bytes the RTI
passes along without reading them.

`microrti-cli federation watch` shows the calls on the sending side, as the RTI accepts them, with the
values decoded by the FOM. It reads the server's administration API and is not a federate. Started after
bob and before alice, in the same conversation, it printed (`federate=2` is alice's federate handle):

```sh
microrti-cli federation watch Chat
```

```text
register    object=2 name=alice class=HLAobjectRoot.Participant federate=2
update      object=2 class=HLAobjectRoot.Participant federate=2 Name="alice"
interaction class=HLAinteractionRoot.Communication federate=2 Message="hello bob" Sender="alice"
delete      object=2 federate=2
```

bob's registration is not there: he registered before the command started, and the RTI does not keep
the traffic. It keeps the instances, though, which is why alice discovered bob when she arrived, and why
`microrti-cli federation objects Chat --class Participant`, run while both were in the room, listed both:

```text
HANDLE  NAME   CLASS                          REGISTERED_BY
1       bob    HLAobjectRoot.Participant (4)  bob (1)
2       alice  HLAobjectRoot.Participant (4)  alice (2)
```

In MicroRTI the handlers are in
[`services/object.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/src/services/object.rs).

## Ownership

At any moment each attribute of each object instance has at most one **owner**, the only federate allowed
to update it. The federate that registers an instance owns the attributes it publishes; the RTI owns the
attributes of the Management Object Model. Ownership can move. One federate gives attributes away, at once (Unconditional Attribute Ownership Divestiture, 7.2) or only
when somebody takes them (Negotiated Attribute Ownership Divestiture, 7.3). Another asks for them
(Attribute Ownership Acquisition, 7.8, or Attribute Ownership Acquisition If Available, 7.9). Query
Attribute Ownership (7.17) and Is Attribute Owned By Federate (7.19) tell who owns what.

You need it for hand-overs, such as an aircraft whose position comes from a flight simulator until it
lands and from an airport ground model afterwards. You also need it to split one object between
federates: one federate updates the position of a vehicle, another its fuel.

The chat does not transfer anything. The interoperability scenario of the repository
([`interop_scenario.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/examples/interop_scenario.rs))
moves one attribute from federate A to B and back, and MicroRTI keeps the negotiation state in
[`crates/microrti-engine/src/ownership`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine/src/ownership).

## Time management

Without time management, the RTI delivers everything as soon as it can, in the order it arrives: receive
order. The chat works like that. With time management, messages carry a timestamp in logical time,
federates advance their logical time only when the RTI grants it, and the RTI makes sure a
time-constrained federate never receives a message from its own past. A federate must be
time-regulating to send timestamp-order messages, and time-constrained to receive them in timestamp
order.

Services: Enable Time Regulation (8.2), Enable Time Constrained (8.5), Time Advance Request (8.8), Next
Message Request (8.10), Time Advance Grant † (8.14), and the variants of update, send and delete that take
a timestamp. The page on [HLA time management](/docs/learn/time/) covers all of it with an example.

MicroRTI implements clause 8 in
[`services/time.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/src/services/time.rs)
and [`src/timemgmt`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine/src/timemgmt),
with the two standard time representations, `HLAfloat64Time` (the default) and `HLAinteger64Time`.

## Data distribution management

Subscriptions work per class: a federate that subscribes to a class receives every instance of it,
wherever it is. In a large scenario that is too much, since a sensor in one corner of the map has no use
for updates from the opposite corner. Data distribution management (DDM) narrows delivery with
**regions**. The FOM defines **dimensions**, axes of integers from 0 to an upper bound onto which the
model maps something like a grid cell or a frequency band, and says which classes use them. A federate
creates a region and sets a range on each dimension, the lower bound included and the upper bound
excluded. Subscribers attach regions to their subscriptions, senders to their updates and interactions,
and the RTI delivers only where a sender's region overlaps a subscriber's.

Services: Create Region (9.2), Set Range Bounds (10.28) and Commit Region Modifications (9.3) build a
region. Subscribe Object Class Attributes With Regions (9.8), Subscribe Interaction Class With Regions
(9.10), Register Object Instance With Regions (9.5), Associate Regions For Updates (9.6) and Send
Interaction With Regions (9.12) use it. Delete Region (9.4) removes it.

The interoperability scenario of the repository shows it with the FOM module
[`Interop.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Interop.xml),
whose interaction class `Zoned` uses a dimension `Zone` from 0 to 100. Federate B subscribes to `Zoned`
with a region covering 10 to 20. Federate A sends one `Zoned` interaction with its region set to 0 to 5,
then another with 15 to 16. B receives only the second. The filtering happens in the RTI, so the first
interaction never travels to B.

MicroRTI implements 9.2 to 9.13 in
[`services/ddm.rs`](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/src/services/ddm.rs)
and [`src/regions`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine/src/regions).

## Synchronization points

A synchronization point is a label that a set of federates must all reach before any of them goes on,
for example "everybody has joined and subscribed, start now". One federate registers the point. The RTI
confirms the registration and announces the point to every federate (or to the set given), and each
federate reports when it has reached it. When all have, the RTI tells them the federation is
synchronized. The RTI pauses nothing itself: each federate waits for that last callback before it goes
on.

Services: Register Federation Synchronization Point (4.14), Confirm Synchronization Point Registration †
(4.15), Announce Synchronization Point † (4.16), Synchronization Point Achieved (4.17), Federation
Synchronized † (4.18).

MicroRTI keeps synchronization points, save and restore in
[`src/coordination`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine/src/coordination)
of the engine.

## Save and restore

A federation save is a checkpoint of the whole federation under a label, now or at a logical time; a
restore brings every federate back to it. The RTI saves its own state (instances, ownership,
subscriptions, regions, logical times, queued messages) and tells every federate to save its own. Each
federate must therefore be able to write and read its internal state under the label it is given.

Saving: Request Federation Save (4.19), Initiate Federate Save † (4.20), Federate Save Begun (4.21),
Federate Save Complete (4.22), Federation Saved † (4.23). Restoring: Request Federation Restore (4.27),
Confirm Federation Restoration Request † (4.28), Federation Restore Begun † (4.29), Initiate Federate
Restore † (4.30), Federate Restore Complete (4.31), Federation Restored † (4.32). Abort and status
services complete the set (4.24 to 4.26, 4.33 to 4.35).

MicroRTI saves the whole state of the federation execution, the Management Object Model included. By
default the `microrti` server keeps saves in its memory, so they last as long as the RTI process. With
the setting `save_directory`, each save is a file that survives a restart of the RTI, and a restore can
read it later ([federation saves](/docs/server/federation-saves/)).

## The Management Object Model

The Management Object Model (MOM, clause 11) is how the RTI describes the federation to the federates,
with HLA's own objects and interactions. The MIM defines its object classes under `HLAmanager`, and the
RTI keeps one `HLAfederation` instance for the federation execution and one `HLAfederate` instance per
joined federate, whose attributes give its name, type, logical time, counters and more. It also defines interactions to ask for reports, to change
switches of a federate, and to invoke services on a federate's behalf. Any federate can subscribe to
them, so a monitoring or control tool can be an ordinary federate, written against the standard
services. The `HLAfederation` object also carries the current FDD as an XML document (attribute
`HLAcurrentFDD`, 4.1.4.2).

`microrti-cli` does not use the MOM: it reads the server's administration API, which is not a federate
and does not appear in the MOM. It does list the MOM instances, which the RTI registers itself. On the
chat room, with bob alone in it:

```sh
microrti-cli federation objects Chat --registered-by rti
```

```text
HANDLE               NAME                   CLASS                                       REGISTERED_BY
9223372036854775808  HLAmanager-federation  HLAobjectRoot.HLAmanager.HLAfederation (3)  rti
9223372036854775809  HLAmanager-federate-1  HLAobjectRoot.HLAmanager.HLAfederate (2)    rti
```

There is one `HLAfederation` instance and one `HLAfederate` instance, for bob. MicroRTI numbers the
instances of the MOM from 2^63 up, apart from those of the federates. The MOM lives in
[`src/mom`](https://github.com/microrti/microrti/tree/main/crates/microrti-engine/src/mom) of the engine;
the choices made where clause 11 leaves room are listed in the
[engine README](https://github.com/microrti/microrti/blob/main/crates/microrti-engine/README.md).

## The Federate Protocol

Up to HLA Evolved (2010), federates were written against the programming interfaces of the standard,
mostly in Java and C++. Each RTI product shipped its own library implementing them, linked into every
federate, and that library spoke the product's own protocol to its RTI. A federate was built for one RTI
product, and in practice every federate of a federation used the same product.

HLA 4 defines a standard protocol for that link, the Federate Protocol (12.13). The service calls and
callbacks are protobuf messages (Annex D), carried by a session layer with heartbeats and resume after a
network fault, over TCP, TLS, WebSocket or secure WebSocket. Any program that speaks it can be a
federate, in any language that has a client library, and the RTI and the client library can come from
different sources. [The HLA Federate Protocol](/docs/learn/federate-protocol/) explains its layers, sessions
and security; [Why HLA 4](/docs/learn/why-hla-4/) says what else the 2025 edition changes.

Between processes, MicroRTI's server and its Rust, Python and Java clients speak only this protocol. The
protocol layer is
[`microrti-fedpro`](https://github.com/microrti/microrti/tree/main/crates/microrti-fedpro). The `microrti`
server uses the standard's default ports unless told otherwise (12.13.5): 15164 for TCP and, when it
has a TLS certificate, 15165 for TLS. The C++ client, the open-source Pitch FedProClient library, runs
against the `microrti` server too, and a C++ federate built on it has shared the chat room with Rust,
Python and Java federates ([several languages in one federation](/docs/clients/#several-languages-in-one-federation)).

## Next steps

* [Logical time, explained](/docs/learn/time/), with a worked example
* [Why HLA 4](/docs/learn/why-hla-4/), if you know HLA Evolved and want what the 2025 edition changes
* [Your first federate in Rust](/docs/start/first-federate-rust/) or [in Python](/docs/start/first-federate-python/)
* [Watch and operate a federation](/docs/server/operate/) with `microrti-cli` and the administration API
* [Glossary](/docs/learn/glossary/)
