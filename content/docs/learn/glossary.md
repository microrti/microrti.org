---
title: "Glossary"
seoTitle: "HLA simulation glossary: federate, FOM, RTI, GALT | MicroRTI"
weight: 30
description: "Short definitions of the HLA 4 terms (federate, FOM, GALT, lookahead, MOM...) and of MicroRTI's own names (RID, EmbeddedRti, microrti-cli, administration API)."
---

# Glossary

Short definitions of the terms of HLA 4 (IEEE 1516-2025) and of the names MicroRTI, an HLA 4 RTI, gives
to its own parts, in alphabetical order. Entries marked "MicroRTI" are specific to this project; the
others come from the standard. Most entries link to the page that explains more.

Administration API (MicroRTI)
: The HTTP interface of the `microrti` server for operators and their tools, off unless the RID or
  `--admin-listen` turns it on. It shows the federation executions, federates, object instances with
  their last values, logical time, sessions and an event log, streams the traffic decoded, and resigns
  federates or destroys federation executions on request. It is not a federate. See
  [watch and operate a federation](/docs/server/operate/) and the
  [reference of the API](/docs/reference/admin-api/).

Administration page (MicroRTI)
: The page of the `microrti` server for a browser, which `microrti-cli page` opens: what the
  administration API shows and does, for people. See
  [the administration page](/docs/server/admin-page/).

Advisory
: A callback with which the RTI tells a federate whether what it produces is wanted, so that it can stop
  sending data nobody reads: Start and Stop Registration For Object Class, Turn Interactions On and Off,
  Turn Updates On and Off For Object Instance. See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Attribute
: A named part of the state of an object class, such as `Name` of `Participant` in the chat FOM. An
  instance attribute is that part for one object instance, and it has at most one owner. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

Automatic resign directive
: What the RTI does with the object instances of a federate that is lost: delete them, divest them, both,
  or nothing. It comes from the switches table of the FOM, and a federate can change it (10.45). MicroRTI
  uses `CancelThenDeleteThenDivest` when the FOM modules leave it unspecified. See
  [federate](/docs/learn/concepts/#federate).

Callback
: A service that the RTI invokes on a federate, marked † in the standard: Discover Object Instance †,
  Time Advance Grant † and so on. The federate receives it through its federate ambassador. See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

`Callback`, `CallbackFn` (MicroRTI)
: In the Rust client, the enum with one variant per callback, and the wrapper that turns a closure taking
  `Callback` values into a federate ambassador. See the [Rust client](/docs/clients/rust/).

Callback model
: When callbacks run, chosen at Connect: evoked (when the federate calls Evoke Callback or Evoke Multiple
  Callbacks) or immediate (as they arrive, on a thread of the client library). See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

`check-config` (MicroRTI)
: `microrti check-config FILE` checks a RID file and prints the settings that would apply, without
  starting the RTI. See [configure the RTI](/docs/server/configure/).

Connect, Disconnect
: The services (4.2, 4.3) that open and close a federate's connection to an RTI, before joining and after
  resigning. Over the Federate Protocol, Connect opens a session. See
  [federate](/docs/learn/concepts/#federate).

Data distribution management (DDM)
: The services of clause 9, which narrow the delivery of updates and interactions with regions. See
  [data distribution management](/docs/learn/concepts/#data-distribution-management).

Declaration management
: The services of clause 5, with which federates publish and subscribe. See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Dimension
: A named axis of the FOM, with integer values from 0 to an upper bound, on which regions set ranges. See
  [data distribution management](/docs/learn/concepts/#data-distribution-management).

Directed interaction
: An interaction addressed to one object instance (Send Directed Interaction, 6.14), new in HLA 4. See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Discover
: Discover Object Instance † (6.9) tells a federate that an object instance of a class it subscribes to
  exists. See [object management](/docs/learn/concepts/#object-management).

`EmbeddedRti` (MicroRTI)
: The RTI engine running inside your own process, offered by the Rust client (cargo feature `embedded`)
  and by the Python client. The federates of that process share it without a server; `restaurant demo`
  uses one. See [an RTI inside your process](/docs/clients/embedded/).

Engine (MicroRTI)
: The crate `microrti-engine`, the RTI itself: a deterministic state machine without input or output of
  its own, hosted by the `microrti` server or by `EmbeddedRti`. See
  [the RTI](/docs/learn/concepts/#the-rti) and the [architecture](/docs/reference/architecture/).

Evoke Callback, Evoke Multiple Callbacks
: The services (10.57, 10.58) with which a federate in the evoked callback model lets its waiting
  callbacks run. See [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

FDD (FOM Document Data)
: The merged FOM of a federation execution: the MIM plus every module given at creation and at join
  (4.1.4). MicroRTI can write it back as XML, the value of the MOM attribute `HLAcurrentFDD`. See
  [FOM modules](/docs/learn/concepts/#fom-modules-and-the-mim).

Federate
: One member of a federation execution, usually a program of its own: a simulator, a recorder, a bridge
  to real equipment, a monitoring tool. See [federate](/docs/learn/concepts/#federate).

Federate ambassador
: The object a federate supplies to receive callbacks. In MicroRTI's Rust client, an implementation of
  the `FederateAmbassador` trait or a `CallbackFn`; in Python, a subclass of `FederateAmbassador`. See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

Federate handle
: The handle the RTI gives a federate when it joins. MicroRTI hands them out in order of arrival.

Federate Protocol
: The network protocol of HLA 4 between federates and the RTI (12.13): protobuf messages in a session
  with heartbeats and resume, over TCP (port 15164), TLS (port 15165), WebSocket or secure WebSocket. See
  [the Federate Protocol](/docs/learn/concepts/#the-federate-protocol).

Federation, federation execution
: A federation is a set of federates and a FOM meant to run together; a federation execution is one run
  of it on an RTI, under a name. See
  [federation execution](/docs/learn/concepts/#federation-execution).

`FedProLink` (MicroRTI)
: The link of the Rust client that carries service calls over one Federate Protocol session.
  `RtiAmbassador::new()` uses it for `tcp://`, `tls://`, `ws://` and `wss://` addresses. See the
  [architecture](/docs/reference/architecture/).

Flush Queue Request
: A request to advance (8.12) that delivers every queued message at once, whatever its timestamp, and is
  answered by Flush Queue Grant † (8.13). See [asking to advance](/docs/learn/time/#asking-to-advance).

FOM, FOM module
: The Federation Object Model: the object classes, interaction classes and data types a federation
  exchanges, written in the XML format of IEEE 1516.2. A FOM module is one file of it; the RTI merges the
  modules. See [FOM modules](/docs/learn/concepts/#fom-modules-and-the-mim).

GALT
: Greatest available logical time: for a time-constrained federate, the time up to which the RTI can
  promise that no more timestamp-order messages will arrive. Query GALT (8.17) returns it. See
  [GALT and LITS](/docs/learn/time/#galt-and-lits-in-plain-words).

Handle
: A short opaque value the RTI gives for a class, attribute, interaction class, parameter, object
  instance, federate, region or dimension; services take handles, the FOM has names. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

HLA, HLA Evolved, HLA 4
: The High Level Architecture, IEEE Std 1516. HLA Evolved is the 2010 edition; HLA 4 is the 2025 edition,
  the one MicroRTI implements. See [HLA in plain words](/docs/learn/) and
  [what HLA 4 changes](/docs/learn/why-hla-4/).

`HLAfloat64Time`, `HLAinteger64Time`
: The two standard representations of logical time: a 64-bit floating-point number (the default) and a
  64-bit integer. MicroRTI provides these two only. See
  [the two time representations](/docs/learn/time/#the-two-time-representations).

`HLAreliable`, `HLAbestEffort`
: The transportation types defined by the MIM: reliable delivery, or best effort, where the RTI may lose
  messages in exchange for speed. See [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim).

Interaction, interaction class, parameter
: An interaction is an event sent once and kept nowhere; its interaction class, defined in the FOM, lists
  the parameters that carry its details. See
  [interaction classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

Join, resign
: Join Federation Execution (4.11) makes a connected federate a member of a federation execution;
  Resign Federation Execution (4.12) ends that membership, with a resign action for the instances it
  still owns. See [federate](/docs/learn/concepts/#federate).

LITS
: Least incoming timestamp: the smallest timestamp of a timestamp-order message that could still reach a
  federate, queued or yet to be sent (8.19). See
  [GALT and LITS](/docs/learn/time/#galt-and-lits-in-plain-words).

Logical time
: The simulated time of a federation, shared by its federates and independent of the wall clock. See
  [logical time, explained](/docs/learn/time/).

Lookahead
: The promise of a time-regulating federate never to send a message stamped earlier than its logical time
  plus this interval. See [lookahead](/docs/learn/time/#lookahead).

`microrti` (MicroRTI)
: The server program: the engine behind Federate Protocol listeners, configured by a RID file and command
  line options, with an administration API when you turn it on. See
  [install and run the RTI](/docs/start/install/).

`microrti-cli` (MicroRTI)
: The operator tool, a client of the administration API for people and AI agents: `server`, `health`,
  `events`, `sessions`, `federations`, `federation` (with `watch` for the live traffic), `federates`,
  `federate`, `trace-rules`, `page`, `ping`, `api` and `describe`. It never joins a federation execution. It is in the release
  archives and on crates.io (`cargo install microrti-cli`). See
  [watch and operate a federation](/docs/server/operate/).

`microrti-client` (MicroRTI)
: The Rust crate for writing federates, with `RtiAmbassador` and `FederateAmbassador`. See the
  [Rust client](/docs/clients/rust/).

MIM
: The MOM and Initialization Module (Annex G of 1516.1): the FOM module the RTI loads before all others,
  with the root classes, the MOM classes, the standard data types and the transportation types. See
  [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim).

MOM
: The Management Object Model (clause 11): the object instances and interactions through which the RTI
  describes the federation and accepts requests from federates. See
  [the Management Object Model](/docs/learn/concepts/#the-management-object-model).

Next Message Request
: A request to advance (8.10) up to the timestamp of the next timestamp-order message, or to the
  requested time if no message comes before. See [asking to advance](/docs/learn/time/#asking-to-advance).

Object class, object instance
: An object class is a kind of thing with a state, defined in the FOM with its attributes; an object
  instance is one such thing during a run, registered by one federate and discovered by the others. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

OMT
: The Object Model Template, IEEE 1516.2: the format of FOMs and SOMs. Its XML form is the OMT DIF (data
  interchange format). MicroRTI reads the 2025 version and the 2010 version. See
  [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim).

Order type
: Timestamp order or receive order, for each message. See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Ownership
: The right to update an instance attribute, held by at most one federate (or by the RTI) and
  transferable with the services of clause 7. See [ownership](/docs/learn/concepts/#ownership).

Publish, subscribe
: Declarations a federate makes before producing data of a class (publish) and to receive data of a
  class (subscribe). See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Receive order (RO)
: Delivery in the order messages reach the RTI, without regard to timestamps. See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Reflect, update
: Update Attribute Values (6.10) sends new values of instance attributes; the subscribers receive them
  with Reflect Attribute Values † (6.11). See [object management](/docs/learn/concepts/#object-management).

Region
: A set of ranges on dimensions, attached to subscriptions, updates and interactions to narrow delivery.
  See [data distribution management](/docs/learn/concepts/#data-distribution-management).

Register
: Register Object Instance (6.8) creates an object instance; the subscribers discover it. See
  [object management](/docs/learn/concepts/#object-management).

Retract
: Retract (8.22) withdraws a timestamp-order message the federate sent, using the retraction handle that
  the send returned. See [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

RID
: RTI initialization data, the standard's name for the settings of an RTI. In MicroRTI, the TOML file
  that `microrti` reads with `--config`. Command line options take precedence over it, and
  `microrti.example.toml` in the repository documents every key. See
  [configure the RTI](/docs/server/configure/).

RTI
: The Run-Time Infrastructure, the software every federate talks to. It keeps the federation executions
  and routes the data between federates. See [the RTI](/docs/learn/concepts/#the-rti).

RTI ambassador
: The object through which a federate calls the services of the RTI; `RtiAmbassador` in MicroRTI's Rust
  and Python clients. See [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

`RTI_TIMEOUT_HEART`, `RTI_TIMEOUT_PURGE`
: Federate Protocol settings of the RTI: how long a session may stay silent before it becomes inactive
  (180 seconds by default in MicroRTI), and how long an inactive session waits to be resumed before it is
  purged and its federate lost (600 seconds). In the RID: `rti_timeout_heart` and `rti_timeout_purge`. See
  [configure the RTI](/docs/server/configure/).

Save, restore
: A federation save records the state of the RTI and of every federate under a label; a restore returns
  to it. See [save and restore](/docs/learn/concepts/#save-and-restore).

Session
: The Federate Protocol connection between one federate and the RTI. It survives a broken network
  connection: the federate reconnects and resumes it, and no call is lost or executed twice. See
  [the Federate Protocol](/docs/learn/concepts/#the-federate-protocol).

SOM
: A Simulation Object Model: what one federate can produce and consume, written in the same format as a
  FOM. The RTI does not use it.

Support services
: The services of clause 10: translating names to handles and back, reading and setting switches, region
  bounds, and the evoke services. See [handles](/docs/learn/concepts/#object-classes-and-interaction-classes).

Switch
: A setting of the federation execution or of one federate, such as an advisory switch or the automatic
  resign directive. Initial values come from the switches table of the FOM; a federate changes its own
  with the support services. See [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Synchronization point
: A label that a set of federates must all reach before they go on. See
  [synchronization points](/docs/learn/concepts/#synchronization-points).

Tick (MicroRTI)
: The work the engine does on the wall clock (MOM periodic reports, update rate reduction), run every
  `tick_period_ms` milliseconds, 100 by default. See [tick period](/docs/server/configure/#tick-period).

Time Advance Request, Time Advance Grant
: The request (8.8) by which a federate asks to advance its logical time to a given value, and the
  callback (8.14) that grants it. See [asking to advance](/docs/learn/time/#asking-to-advance).

Time-constrained, time-regulating
: A time-constrained federate receives timestamp-order messages in order and cannot advance past the
  regulating federates; a time-regulating federate sends timestamp-order messages and holds the
  constrained ones back. See
  [regulating and constrained federates](/docs/learn/time/#regulating-and-constrained-federates).

Timestamp order (TSO)
: Delivery sorted by timestamp, with the guarantee that nothing older arrives afterwards. See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Transportation type
: How a message travels, reliable or best effort; see `HLAreliable`, `HLAbestEffort`.

User-supplied tag
: Bytes a federate attaches to an update, an interaction or another service, passed along by the RTI
  without being read. See [object management](/docs/learn/concepts/#object-management).
