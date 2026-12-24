---
title: "Glossary"
seoTitle: "HLA simulation glossary: federate, FOM, RTI, GALT | MicroRTI"
weight: 30
description: "Short definitions of the HLA 4 terms (federate, FOM, GALT, lookahead, MOM...) and of MicroRTI's own names (RID, EmbeddedRti, microrti-cli, administration API)."
---

# Glossary

Short definitions of the terms of HLA 4 (IEEE 1516-2025) and of the names MicroRTI, an HLA 4 RTI, gives
to its own parts, in alphabetical order, under one heading per letter. Entries marked "MicroRTI" are specific to this project; the
others come from the standard. Most entries link to the page that explains more.

## A

Acquisition
: Taking over the ownership of instance attributes. A federate asks for it with Attribute Ownership
  Acquisition (7.8), which may wait for the owner to let go, or Attribute Ownership Acquisition If
  Available (7.9), which takes only attributes that have no owner or that their owner is divesting. See [ownership](/docs/learn/concepts/#ownership).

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

Advisories Use Known Class
: A switch of the federation execution, set by the FOM at creation (10.54). When it is enabled,
  attribute relevance advisories take into account the known class of each instance at the other
  federates; when it is disabled, they follow the subscriptions only (6.1.5). See
  [Why HLA 4](/docs/learn/why-hla-4/#switches-fixed-at-creation).

Advisory
: A callback with which the RTI tells a federate something about the use of its data. Relevance
  advisories say whether what it produces is wanted, so that it can stop sending data nobody reads:
  Start and Stop Registration For Object Class, Turn Interactions On and Off, Turn Updates On and Off For
  Object Instance. Scope advisories say when instance attributes it subscribes to come into or go out of
  scope: Attributes In Scope † and Attributes Out Of Scope † (6.19, 6.20). Each kind has its own switch.
  See [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Allow Relaxed DDM
: A switch of the federation execution, set by the FOM at creation, that lets an RTI treat more regions
  as overlapping than the exact test does (9.1.8, 10.55). MicroRTI compares ranges exactly whatever its
  value. See [Why HLA 4](/docs/learn/why-hla-4/#switches-fixed-at-creation).

Asynchronous delivery
: A setting of a time-constrained federate (Enable Asynchronous Delivery, 8.15): receive-order messages
  then reach it at any time, not only while it is asking to advance. See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Attribute
: A named part of the state of an object class, such as `Name` of `Participant` in the chat FOM. An
  instance attribute is that part for one object instance, and it has at most one owner. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

Auto Provide
: A switch of the federation execution (6.1.9). When it is enabled, the RTI asks the owner of an instance
  attribute for its current value, with Provide Attribute Value Update †, whenever the attribute comes
  into scope at another federate. Its initial value comes from the FOM; federates read it with Get Auto
  Provide Switch (10.52) and change it through the MOM interaction `HLAsetSwitches`.

Automatic resign directive
: The switch that holds the resign action the RTI uses for a federate that is lost (4.1.6). Its initial
  value comes from the switches table of the FOM, and it can be changed per federate (10.45). When the FOM
  modules leave it unspecified, the standard's default applies: `CancelThenDeleteThenDivest`
  (IEEE 1516.2-2025, 4.13.3). See
  [federate](/docs/learn/concepts/#federate).

## C

Callback
: A service that the RTI invokes on a federate, marked † in the standard: Discover Object Instance †,
  Time Advance Grant † and so on. The federate receives it through its federate ambassador. See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

Callback model
: When callbacks run, chosen at Connect: evoked (when the federate calls Evoke Callback or Evoke Multiple
  Callbacks) or immediate (as they arrive, on a thread of the client library). See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

`Callback`, `CallbackFn` (MicroRTI)
: In the Rust client, the enum with one variant per callback, and the wrapper that turns a closure taking
  `Callback` values into a federate ambassador. See the [Rust client](/docs/clients/rust/).

`check-config` (MicroRTI)
: `microrti check-config FILE` checks a RID file and prints the settings that would apply, without
  starting the RTI. See [configure the RTI](/docs/server/configure/).

Connect, Disconnect
: The services (4.2, 4.3) that open and close a federate's connection to an RTI, before joining and after
  resigning. Over the Federate Protocol, Connect opens a session. See
  [federate](/docs/learn/concepts/#federate).

Connection Lost †
: The callback (4.4) that tells a federate it was disconnected by a fault and is no longer joined. The
  RTI sends it on a best-effort basis, since the link may already be gone.

Credentials
: What a federate gives to Connect so that the RTI's authorisation service can decide what it may do: a
  credential type and bytes (4.1.7, 12.5). See `HLAauthorizer` and
  [TLS and authorisation](/docs/server/security/).

Current FOM
: The union of the FOM modules given so far to a federation execution, at creation and at join, and of
  its MIM (IEEE 1516.1-2025, 3.1). The FDD is what the RTI extracts from it. See
  [FOM modules](/docs/learn/concepts/#fom-modules-and-the-mim).

## D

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
: An interaction addressed to one object instance (Send Directed Interaction, 6.14), new in HLA 4. A
  federate receives it if it subscribed by ownership and owns an attribute of that instance, or if it
  subscribed universally and knows the instance (5.12, 6.1.8). See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

DIS
: Distributed Interactive Simulation (IEEE 1278.1), the protocol of networked training simulators that
  came before HLA: each simulator sends fixed-format packets (PDUs) to the others over UDP, without an
  RTI. See the [DIS gateway](/docs/gateways/dis/).

Discover
: Discover Object Instance † (6.9) tells a federate that an object instance of a class it subscribes to
  exists. See [object management](/docs/learn/concepts/#object-management).

Divest
: To give up ownership of instance attributes, at once or when another federate takes them (7.2, 7.3).
  Unconditionally divested attributes have no owner until a federate acquires them. See
  [ownership](/docs/learn/concepts/#ownership).

## E

`EmbeddedRti` (MicroRTI)
: The type that gives an RTI inside your process: the RTI engine run in your own program, offered by the
  Rust client (cargo feature `embedded`), by the Python client and, as `org.microrti.EmbeddedRti`, by the
  Java client. The federates of that process share it without a server; `restaurant demo` uses one. See [an RTI inside your process](/docs/clients/embedded/).

Engine (MicroRTI)
: The crate `microrti-engine`, the RTI itself: a deterministic state machine without input or output of
  its own, hosted by the `microrti` server or by `EmbeddedRti`. See
  [the RTI](/docs/learn/concepts/#the-rti) and the [architecture](/docs/reference/architecture/).

Evoke Callback, Evoke Multiple Callbacks
: The services (10.57, 10.58) with which a federate in the evoked callback model lets its waiting
  callbacks run. See [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

## F

FDD (FOM Document Data)
: The data the RTI extracts from the current FOM and works with: class trees, attributes and
  parameters with their transportation and order, dimensions, switches and a few more tables (4.1.4). It is
  not the whole FOM: descriptions, for example, are left out. MicroRTI can write it back as XML, the value
  of the MOM attribute `HLAcurrentFDD`. See
  [FOM modules](/docs/learn/concepts/#fom-modules-and-the-mim).

Federate
: One member of a federation execution, usually a program of its own: a simulator, a recorder, a bridge
  to real equipment, a monitoring tool. The standard calls the program a federate application and its
  membership of one federation execution a joined federate. See [federate](/docs/learn/concepts/#federate).

Federate ambassador
: The object a federate supplies to receive callbacks. In MicroRTI's Rust client, an implementation of
  the `FederateAmbassador` trait or a `CallbackFn`; in Python, a subclass of `FederateAmbassador`. See
  [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

Federate application
: A program that can join a federation execution through an RTI (IEEE 1516-2025, 3.1). Each join makes
  a new joined federate, so one application can be several federates. See
  [federate](/docs/learn/concepts/#federate).

Federate handle
: The handle the RTI gives a federate when it joins, which identifies it in service calls and callbacks.
  MicroRTI hands them out in order of arrival. See [federate](/docs/learn/concepts/#federate).

Federate Protocol
: The network protocol of HLA 4 between federates and the RTI (12.13): protobuf messages in a session
  with heartbeats and resume, over TCP, TLS, WebSocket or secure WebSocket. The standard's default ports
  are 15164 for TCP and 15165 for TLS (12.13.5), and the `microrti` server uses them. See
  [the Federate Protocol](/docs/learn/concepts/#the-federate-protocol) and
  [the HLA Federate Protocol explained](/docs/learn/federate-protocol/).

Federate Resigned †
: The callback (4.13), new in HLA 4, that tells a federate it was resigned by something other than its
  own call, for example a MOM request, while it stays connected.

Federate type
: A label a federate gives when it joins (4.11), such as `chat`. Several federates may share it; the MOM
  and the authorisation service can use it. See [federate](/docs/learn/concepts/#federate).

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
  answered by Flush Queue Grant † (8.13) with the time reached and an optimistic logical time. See [asking to advance](/docs/learn/time/#asking-to-advance).

FOM, FOM module
: The Federation Object Model: the object classes, interaction classes and data types a federation
  exchanges, written in the XML format of IEEE 1516.2. A FOM module is one file of it; the RTI merges the
  modules. See [FOM modules](/docs/learn/concepts/#fom-modules-and-the-mim) and
  [a FOM module in XML, step by step](/docs/learn/fom/).

## G

GALT
: Greatest available logical time: the time up to which the RTI can promise a federate that no more
  timestamp-order messages will arrive. Every joined federate has one, but only a time-constrained
  federate is held back by it (8.1.6). Query GALT (8.17) returns it. See
  [GALT and LITS](/docs/learn/time/#galt-and-lits-in-plain-words).

## H

Handle
: A short opaque value the RTI gives for a class, attribute, interaction class, parameter, object
  instance, federate, region or dimension; services take handles, the FOM has names. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

Heartbeat
: A control message of the Federate Protocol that a federate sends on its session at a set interval, and
  that the RTI answers (12.13.4.5.3, 12.13.4.5.4). A session that stays silent too long is treated as
  broken. See `RTI_TIMEOUT_HEART`.

HLA, HLA Evolved, HLA 4
: The High Level Architecture, IEEE Std 1516. HLA Evolved is the 2010 edition; HLA 4 is the 2025 edition,
  the one MicroRTI implements. See [HLA in plain words](/docs/learn/) and
  [what HLA 4 changes](/docs/learn/why-hla-4/).

`HLAauthorizer`
: The authorisation service every HLA 4 RTI provides (12.6). It accepts credentials of type
  `HLAplainTextPassword` that match one password set for the RTI. See
  [TLS and authorisation](/docs/server/security/).

`HLAfloat64Time`, `HLAinteger64Time`
: The two standard representations of logical time: a 64-bit floating-point number (the default) and a
  64-bit integer. MicroRTI provides these two only. See
  [the two time representations](/docs/learn/time/#the-two-time-representations).

`HLAreliable`, `HLAbestEffort`
: The transportation types defined by the MIM: reliable delivery, or best effort, where the RTI may lose
  messages in exchange for speed. See [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim).

## I

Interaction, interaction class, parameter
: An interaction is an event sent once and kept nowhere; its interaction class, defined in the FOM, lists
  the parameters that carry its details. See
  [interaction classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

## J

Join, resign
: Join Federation Execution (4.11) makes a connected federate a member of a federation execution;
  Resign Federation Execution (4.12) ends that membership, with a resign action for what it still
  holds. See [federate](/docs/learn/concepts/#federate).

Joined federate
: A member of a federation execution, created when a federate application calls Join Federation
  Execution (IEEE 1516-2025, 3.1). It ends when it resigns or is lost. See
  [federate](/docs/learn/concepts/#federate).

## K

Known class
: For a federate, the class of an object instance as it knows it: the class it registered it with, or
  the class it discovered it as (IEEE 1516.1-2025, 3.1). See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

## L

LITS
: Least incoming timestamp: the smallest timestamp of a timestamp-order message that could still reach a
  federate, queued or yet to be sent (8.19). See
  [GALT and LITS](/docs/learn/time/#galt-and-lits-in-plain-words).

Logical time
: The simulated time of a federation, shared by its federates and independent of the wall clock. See
  [HLA time management](/docs/learn/time/).

Logical time representation
: The type of every logical time, timestamp and lookahead of a federation execution, chosen at creation;
  see `HLAfloat64Time`, `HLAinteger64Time`. See
  [the two time representations](/docs/learn/time/#the-two-time-representations).

Lookahead
: The promise of a time-regulating federate never to send a message stamped earlier than its logical time
  plus this interval. See [lookahead](/docs/learn/time/#lookahead).

Lost federate
: A joined federate that a fault keeps from going on, such as a crash or a network gone for good. The
  RTI resigns it with its automatic resign directive (4.1.6). See
  [federate](/docs/learn/concepts/#federate).

## M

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

## N

Next Message Request
: A request to advance (8.10) up to the timestamp of the next timestamp-order message, or to the
  requested time if no message comes before. See [asking to advance](/docs/learn/time/#asking-to-advance).

Non-Regulated Grant
: A switch of the federation execution, disabled by default and fixed at creation, that decides whether a
  time-constrained federate may advance when no other federate is time-regulating (8.1.6;
  IEEE 1516.2-2025, 4.13). See
  [when no other federate is regulating](/docs/learn/time/#when-no-other-federate-is-regulating).

## O

Object class, object instance
: An object class is a kind of thing with a state, defined in the FOM with its attributes; an object
  instance is one such thing during a run, registered by one federate and discovered by the others. See
  [object classes](/docs/learn/concepts/#object-classes-and-interaction-classes).

OMT
: The Object Model Template, IEEE 1516.2: the format of FOMs and SOMs. Its XML form is the OMT DIF (data
  interchange format). MicroRTI reads the 2025 version and the 2010 version. See
  [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim).

Optimistic logical time
: The second time that Flush Queue Grant † gives (8.13): the time the federate would have been granted
  had no earlier message been able to arrive. See [asking to advance](/docs/learn/time/#asking-to-advance).

Order type
: Timestamp order or receive order, for each message. See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Ownership
: The right to update an instance attribute, held by at most one federate (or by the RTI) and
  transferable with the services of clause 7. See [ownership](/docs/learn/concepts/#ownership).

## P

Preferred order type
: The order, timestamp or receive, in which a message is to travel when the conditions allow it (8.1.4).
  The FOM gives it for each class attribute and interaction class. A federate changes it for instance
  attributes it owns (Change Attribute Order Type, 8.24) and for interaction classes (Change Interaction
  Order Type, 8.26). See [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

Producing federate
: The federate that registered an instance, sent an update or sent an interaction. HLA 4 callbacks such
  as Discover Object Instance †, Reflect Attribute Values † and Receive Interaction † always carry it
  (6.9, 6.11, 6.13). See [Why HLA 4](/docs/learn/why-hla-4/#new-services).

Protobuf
: Protocol Buffers, a language-neutral format for structured messages with code generators for most
  languages. The messages of the Federate Protocol are written in it (Annex D of 1516.1). See
  [the Federate Protocol](/docs/learn/concepts/#the-federate-protocol).

Publish, subscribe
: Declarations a federate makes before producing data of a class (publish) and to receive data of a
  class (subscribe). See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

## R

Receive order (RO)
: Delivery with no ordering guarantee: the standard lets receive-order messages arrive in any order,
  and a timestamp they carry plays no part (8.1.4). MicroRTI delivers them in the order it accepted them,
  a choice of its own. See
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

Reserve Object Instance Name
: The service (6.2) with which a federate reserves a name before it registers an object instance under
  it; Object Instance Name Reserved † (6.3) answers. A name is unique in the federation execution. The
  chat names each participant's object that way. See [object management](/docs/learn/concepts/#object-management).

Resign action
: What a federate asks the RTI to do with what it still holds when it resigns (4.12): divest its
  attributes, delete its object instances, cancel its pending ownership acquisitions, one of the two
  combinations the standard lists (4.12.1), or nothing. See [federate](/docs/learn/concepts/#federate).

Retract
: Retract (8.22) withdraws a timestamp-order message the federate sent, using the retraction handle that
  the send returned. See [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

RID
: RTI initialization data, the standard's name for the settings of an RTI. In MicroRTI, the TOML file
  that `microrti` reads with `--config`. Command line options take precedence over it, and
  `microrti.example.toml` in the repository documents every key. See
  [configure the RTI](/docs/server/configure/).

RPR FOM
: The Real-time Platform Reference FOM (SISO), a FOM that carries the concepts of DIS in HLA:
  entities, weapons fire and detonations, radios. Gateways between DIS and HLA translate to and from it.
  See the [DIS gateway](/docs/gateways/dis/).

RTI
: The Run-Time Infrastructure, the software every federate talks to. It keeps the federation executions
  and routes the data between federates. See [the RTI](/docs/learn/concepts/#the-rti).

RTI ambassador
: The object through which a federate calls the services of the RTI; `RtiAmbassador` in MicroRTI's Rust
  and Python clients. See [ambassadors and callbacks](/docs/learn/concepts/#ambassadors-and-callbacks).

`RTI_TIMEOUT_HEART`, `RTI_TIMEOUT_PURGE`
: Federate Protocol settings of the RTI. The first is how long a session may stay silent before it
  becomes inactive (180 seconds by default in MicroRTI). The second is how long an inactive session waits
  to be resumed before it is purged and its federate lost (600 seconds). In the RID: `rti_timeout_heart` and `rti_timeout_purge`. See
  [configure the RTI](/docs/server/configure/).

## S

Save, restore
: A federation save records the state of the RTI and of every federate under a label; a restore returns
  to it. See [save and restore](/docs/learn/concepts/#save-and-restore).

Session
: The Federate Protocol link between one federate and the RTI (12.13.4). It survives a broken network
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
  resign directive. Initial values come from the switches table of the FOM. A federate reads every switch
  and sets its own per-federate switches with the support services (10.34 to 10.56). See
  [federate](/docs/learn/concepts/#federate) and [Why HLA 4](/docs/learn/why-hla-4/#switches-fixed-at-creation).

Synchronization point
: A label that a set of federates must all reach before they go on. See
  [synchronization points](/docs/learn/concepts/#synchronization-points).

## T

Tick (MicroRTI)
: The work the engine does on the wall clock (MOM periodic reports, update rate reduction), run every
  `tick_period_ms` milliseconds, 100 by default. See [tick period](/docs/server/configure/#tick-period).

Time Advance Request, Time Advance Grant
: The request (8.8) by which a federate asks to advance its logical time to a given value, and the
  callback (8.14) that grants it. See [asking to advance](/docs/learn/time/#asking-to-advance).

Time Advancing state
: The state of a federate between its request to advance and the grant (8.1.2). See
  [asking to advance](/docs/learn/time/#asking-to-advance).

Time-constrained, time-regulating
: A time-constrained federate receives timestamp-order messages in order and cannot advance past the
  regulating federates; a time-regulating federate sends timestamp-order messages and holds the
  constrained ones back. See
  [regulating and constrained federates](/docs/learn/time/#regulating-and-constrained-federates).

Timestamp order (TSO)
: Delivery sorted by timestamp, with the guarantee that nothing older arrives afterwards. The order of
  messages with the same timestamp is left undefined (8.1.4). See
  [timestamp order and receive order](/docs/learn/time/#timestamp-order-and-receive-order).

TLS
: Transport Layer Security, which encrypts a connection and lets the client check the identity of the
  server. The Federate Protocol uses TLS 1.3 (12.13.5.1); the `microrti` server serves it when it has a
  certificate. See [TLS and authorisation](/docs/server/security/).

Transportation type
: How a message travels, reliable or best effort; see `HLAreliable`, `HLAbestEffort`.

## U

Universal subscription
: A way of subscribing to directed interactions (5.12): the federate receives those aimed at any object
  instance it knows, not only at those it owns an attribute of. See
  [declaration management](/docs/learn/concepts/#declaration-management-publish-and-subscribe).

Update rate reduction
: A subscription with a maximum update rate taken from the FOM (5.1.7). For best-effort attributes the
  RTI drops updates above that rate for that subscriber (6.1.13). MicroRTI runs it on the tick.

User-supplied tag
: Bytes a federate attaches to an update, an interaction or another service, passed along by the RTI
  without being read. See [object management](/docs/learn/concepts/#object-management).

## W

WebSocket
: A protocol that carries messages over an HTTP connection, through the ports and proxies of the web,
  and that web browsers can open. The Federate Protocol may run over WebSocket or secure WebSocket
  (12.13.5.2). See [why HLA 4](/docs/learn/why-hla-4/#federates-reach-the-rti-over-todays-networks).

## Next steps

* [The concepts of HLA, one by one](/docs/learn/concepts/), where most of these terms first appear
* [Logical time, explained](/docs/learn/time/)
* [Why HLA 4](/docs/learn/why-hla-4/), for readers who know HLA Evolved
* [Compliance matrix](/docs/reference/compliance/): every service and its state in MicroRTI
