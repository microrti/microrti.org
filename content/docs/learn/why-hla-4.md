---
title: "Why HLA 4"
seoTitle: "HLA 4 vs HLA Evolved: what IEEE 1516-2025 changes | MicroRTI"
weight: 27
description: "What HLA 4 (IEEE 1516-2025) offers a reader who knows HLA Evolved: the Federate Protocol, TLS, WebSocket, session resume, authorisation, new services."
---

# Why HLA 4

This page is for readers who know HLA Evolved, the 2010 edition. If HLA is new to you, start with
[the concepts of HLA, one by one](/docs/learn/concepts/) and come back here later.

HLA 4 is the 2025 edition of the High Level Architecture: IEEE Std 1516-2025, 1516.1-2025 and
1516.2-2025. It follows HLA Evolved, the 2010 edition. A federate still does what HLA users know: it
creates and joins a federation execution, publishes and subscribes, updates and reflects, advances in
time. What changes most is how a federate reaches the RTI. This page explains that change, the other
features of HLA 4 that a federate meets, what each one brings, and why MicroRTI implements HLA 4 and no
earlier edition. Where it compares with HLA Evolved, the comparison was checked against the Java
interfaces of the 2010 edition and a FOM written for it; other points describe what HLA 4 has.

## Before HLA 4: each RTI came with its own library

Up to HLA Evolved, the standard defined the programming interfaces of a federate in Java and in C++, but
not what travels on the network behind them. Each RTI product filled that gap itself. It shipped a
library that implemented the interfaces and was linked into every federate, and that library spoke the
product's own protocol to the rest of the RTI.

In HLA 4, the federate interface comes in three forms: the Java and C++ interfaces and the Federate
Protocol (IEEE 1516.1-2025, clause 12 and Annexes B to D).

```text
     federate                federate
        |                       |
  library of product A    library of product A
        |                       |
        +--- protocol of product A, known only to product A
                    |
             RTI of product A
```

Three things followed from it:

* A federate was built for one RTI product, and in practice every federate of a federation used the same
  product.
* A federate depended on the libraries its product shipped: the languages they served, and for C++ the
  platforms and compilers they were built for.
* What crossed the network, on which ports and how it was protected was up to the product, not the
  standard.

## The Federate Protocol: the link becomes a standard

HLA 4 defines that link: the HLA Federate Protocol (IEEE 1516.1-2025, 12.13). It has three layers.

| Layer | What it does | Clause |
| --- | --- | --- |
| HLA service layer | Each service call and each callback is a request message and a response message, written in protobuf (Annex D). Every service of clauses 4 to 10 is there, except the four that control when callbacks are delivered, which the client library handles locally (12.13.3.2). | 12.13.3 |
| Session layer | A session between the federate and the RTI, with sequence numbers, heartbeats, and resume after a broken connection. | 12.13.4 |
| Transport layer | TCP, TLS 1.3, WebSocket or secure WebSocket. | 12.13.5 |

```text
  federate (Rust)   federate (Python)   federate (Java)   federate (C++)
        |                  |                  |                 |
  client libraries of the Federate Protocol, from any source
        |                  |                  |                 |
        +------------ HLA Federate Protocol (12.13) ------------+
                                   |
                  any HLA 4 RTI that serves the protocol
```

## What the protocol brings

Four things follow from a standard link between federate and RTI.

### The RTI and the federate's library can come from different sources

A client library of the Federate Protocol has one job: turn service calls into messages, and messages
into callbacks. The rules of HLA, such as who receives what, when time may advance and who owns an
attribute, are applied by the RTI alone. So a client library works with any RTI that speaks the
protocol, and the federates of one federation can use different libraries.

With MicroRTI, the Java and C++ clients are Pitch FedProClient, an open-source library that MicroRTI did
not write, used against the `microrti` server ([Java client](/docs/clients/java/),
[C++ client](/docs/clients/cpp/)). In the other direction, the Rust and Python clients of MicroRTI
can join another RTI that serves the protocol
([questions and answers](/docs/evaluate/faq/#can-microrti-federates-join-another-rti)).

### A federate can be written in any language

The messages are protobuf messages (Annex D), and protobuf has code generators for most programming
languages. A client for a new language is an implementation of a protocol, not a port of an RTI.
MicroRTI has clients for Rust and Python, and the RTI cannot tell which language a federate is written
in, so one federation can mix them:
[several languages in one federation](/docs/clients/#several-languages-in-one-federation).

### Federates reach the RTI over today's networks

TLS 1.3 encrypts the link and lets a federate check which RTI it is talking to (12.13.5.1). WebSocket
carries the protocol over the ports and proxies of the web (12.13.5.2), and web browsers can open
WebSocket connections, so a web page can in principle be a federate. The `microrti` server serves all four
transports ([listeners](/docs/server/configure/#listeners), [TLS and authorisation](/docs/server/security/)).
MicroRTI has no browser client yet.

### A broken connection does not take the federate out of the federation

The session outlives the connection under it. Both sides keep the messages they sent. When the connection breaks, or stays silent past a heartbeat timeout, the federate may reconnect and ask
to resume its session. The RTI resends what the federate did not receive, the federate does the same, and
the federate carries on in its federation execution (12.13.4.4). The federate is lost only if it does not
come back in time (4.1.6). The two timeouts of MicroRTI are described in
[Federate Protocol timeouts](/docs/server/configure/#federate-protocol-timeouts).

## Authorisation

An HLA 4 RTI can be set up to require credentials, which a federate gives to the Connect service. The
RTI then asks its authorisation service whether the federate may connect, and whether it may create,
join or destroy a given federation execution, under a given federate name and type (4.1.7, 12.5). The
standard predefines one such service, `HLAauthorizer`, which checks a plain-text password (12.6). An RTI
uses one authorisation service, chosen in its RID (12.5). How a service of your own is registered is
defined for the Java API (12.11.3) and for the C++ API (12.12.1.1). In the Java interfaces of HLA
Evolved, Connect takes no credentials.

MicroRTI has `HLAauthorizer` with one global password. A federation execution may also have a password
of its own, accepted in addition to the global one: that is an extension of 12.6. Use them with TLS so
that passwords are not sent in clear: see [TLS and authorisation](/docs/server/security/).

## New services

Except where the table says otherwise, none of these services is in the Java interfaces of HLA Evolved.

| Service | Clause | What it gives |
| --- | --- | --- |
| Send Directed Interaction, Receive Directed Interaction † | 6.14, 6.15 | An interaction addressed to one object instance, such as an order to one vehicle. It reaches a federate that subscribed to it by ownership and owns an attribute of that instance, or one that subscribed to it universally and knows the instance (5.12, 6.1.8). The others do not receive it, so they have nothing to throw away. The FOM says which interactions may be directed at which object classes (IEEE 1516.2-2025, 4.4), and federates publish and subscribe them per object class (5.6, 5.7, 5.12, 5.13). |
| List Federation Execution Members, Report Federation Execution Members † | 4.9, 4.10 | The federates joined to a federation execution, for any connected federate, joined or not. |
| Federate Resigned † | 4.13 | Tells a federate that something other than its own call resigned it, for example a request of the Management Object Model, while it stays connected. |
| Flush Queue Grant † | 8.13 | A grant of its own for Flush Queue Request. Besides the time reached, it gives an optimistic time: the one the federate would have been granted if no earlier message could still arrive. |
| Get services for every switch, Set services for the per-federate ones | 10.34 to 10.56 | A federate can read every switch through the federate interface. HLA Evolved turned the advisory switches on and off with Enable and Disable services; HLA 4 has Set services for them and for the other per-federate switches (Convey Region Designator Sets, Service Reporting, Exception Reporting, Send Service Reports To File). The automatic resign directive already had Get and Set services. The federation-wide switches (10.52 to 10.56) have Get services only. Auto Provide can still be changed through the MOM (6.1.9); the other four stay as the FOM set them. |

The callbacks that deliver objects and messages also name their producer in every case: Discover Object
Instance, Reflect Attribute Values and Receive Interaction carry the federate that registered the
instance, sent the update or sent the interaction (6.9, 6.11, 6.13). In HLA Evolved that depended on a
switch of the FOM, Convey Producing Federate, which the switches table of HLA 4 does not have
(IEEE 1516.2-2025, 4.13).

## Switches fixed at creation

The switches table of an HLA 4 FOM has four switches that apply to the whole federation execution, are
set by the FOM modules given at creation, and cannot change afterwards (IEEE 1516.2-2025, 4.13.1).
Delay Subscription Evaluation is one of them. The three below are absent from the switches table of a FOM
written for HLA Evolved, so check them when you migrate.

| Switch | What it decides | Get service |
| --- | --- | --- |
| Non-Regulated Grant | Whether a time-constrained federate may advance when no other federate is time-regulating (8.1.6). | 10.56 |
| Advisories Use Known Class | Whether attribute relevance advisories take the known class of discovered instances into account, or the subscriptions only. | 10.54 |
| Allow Relaxed DDM | Whether the RTI may use a looser overlap test for regions, so that a federate may receive more than the exact overlaps. | 10.55 |

Non-Regulated Grant matters most when you migrate. It is disabled unless a FOM module enables it. While
it is disabled, a time-constrained federate with no other regulating federate waits: it stays at its
current logical time, with no error. See
[when no other federate is regulating](/docs/learn/time/#when-no-other-federate-is-regulating).

The table also lists Send Service Reports To File, a per-federate switch that sends the MOM's service
reports to a file instead of to the subscribers, with its own Get and Set services (10.50, 10.51).

## FOM modules that can grow

In an HLA 4 FOM, the dimensions used to filter updates are attached to an object class and apply to all
its attributes, the inherited ones included (IEEE 1516.2-2025, 4.5).

HLA 4 has the `HLAextendableVariantRecord` encoding: a later FOM module can add alternatives to such a
variant record without breaking the federates that do not know them. The fixed variant record encoding
is still there (4.14.8, 4.14.10).

## Data types

The basic data representations of the HLA 4 OMT include unsigned integers: `HLAunsignedInteger8`, and
16, 32 and 64 bits in big-endian and little-endian forms (IEEE 1516.2-2025, 4.14.3). The encoding
package of the HLA Evolved Java interfaces has no unsigned type.

MicroRTI reads, merges and encodes all of these: see [FOM modules and the MIM](/docs/learn/concepts/#fom-modules-and-the-mim)
and the [compliance matrix](/docs/reference/compliance/).

## Why MicroRTI implements HLA 4 only

An RTI for HLA Evolved is more than a server. It needs a library of its own for each language, linked
into every federate, and for C++ one for each platform and compiler. Only federates built against those
libraries can use it.

An RTI for HLA 4 is a server that speaks a published protocol. The client libraries that exist already
work with it, so MicroRTI takes its Java and C++ clients from a library it did not write, and spends
its effort on the RTI itself.

One edition also means one set of rules. The engine of MicroRTI is one deterministic state machine,
checked clause by clause against one text. Serving two editions would put two behaviours behind many
services (the producing federate always or on request, for example), each to be specified, tested and
kept consistent. MicroRTI puts that effort into implementing all of HLA 4
instead: every service of clauses 4 to 10 and the Management Object Model of clause 11, with the
deviations listed in [status and limits](/docs/evaluate/status-and-limits/).

Last, HLA 4 is the current edition of IEEE 1516, and it is the one that has what this page describes: a
standard protocol between federate and RTI, TLS and WebSocket, session resume, authorisation, directed
interactions.

Logical time is older than HLA 4, and MicroRTI keeps its cost low
([speed and footprint](/docs/evaluate/performance/#logical-time)). A federation that runs as fast as possible, with the same results every run, can be run hundreds or
thousands of times for a Monte-Carlo campaign or a design of experiments. Version 3 of the RPR FOM and
the HLA 4 tutorial of I/ITSEC 2024 point to that use: see [Monte-Carlo runs and designs of experiments](/docs/learn/monte-carlo/).

## Next steps

* [The Federate Protocol](/docs/learn/concepts/#the-federate-protocol), among the concepts of HLA
* [Federate clients](/docs/clients/): which library to use, in which language
* [TLS and authorisation](/docs/server/security/)
* [Compliance matrix](/docs/reference/compliance/): every service and its state in MicroRTI
