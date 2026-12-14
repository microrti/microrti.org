---
title: "Coming from HLA Evolved"
seoTitle: "From HLA Evolved (1516-2010) to MicroRTI and HLA 4"
weight: 40
description: "For developers of HLA Evolved federates: what runs unchanged on MicroRTI, how a 1516-2010 federate connects, how 2010 FOM modules are read, and what to check."
---

# Coming from HLA Evolved

This page is for developers who have federates written for HLA Evolved (IEEE 1516-2010) and want to run
them on MicroRTI, an HLA 4 RTI. It says what was seen to work, what changes when a federate connects,
how FOM modules in the 2010 format are read, and which differences in behaviour to look for.
[Why HLA 4](/docs/learn/why-hla-4/) explains what the 2025 edition changes and why.

## What runs as it is

MicroRTI serves only the HLA 4 Federate Protocol (IEEE 1516.1-2025, 12.13) and ships no library for the
2010 APIs. A 1516-2010 federate therefore needs a library that implements the 2010 API over that
protocol. The open-source [Pitch FedProClient](https://github.com/Pitch-Technologies/FedProClient)
(Apache License 2.0) has one, next to its HLA 4 variant: `hla.rti1516e` in Java, and the C++ API of
IEEE 1516-2010 (namespace `rti1516e`, library target `fedpro_librti1516e`). Your federate links with it
in place of the library of its former RTI.

This is what was run, with FedProClient v2.1.1 against `microrti` 0.7.0 over TCP, on macOS:

* The HLA Evolved chat samples of FedProClient (`java/sample_evolved` and `cpp/sample_evolved`), built
  unchanged, with their own FOM module `Chat-evolved.xml` in the 2010 format. The Java one was built
  with `javac` and JDK 11, the C++ one with CMake, Apple clang and protobuf 3.21, the way
  [C++ client](/docs/clients/cpp/) builds the HLA 4 library.
* The Java sample created the federation execution, the C++ sample and the Rust `chat` example
  (`chat --federation ChatRoom`) joined it, and all three exchanged lines. The Rust federate printed:

```text
* rusty joined ChatRoom at tcp://127.0.0.1:49465; type a line to say it, end the input (Ctrl-D) to leave
* eva joined
* cleo joined
<eva> hello from Java Evolved
<cleo> hello from C++ Evolved
* cleo left
* left ChatRoom
```

The Java library of the Evolved variant was built like the HLA 4 one of
[Java client](/docs/clients/java/#from-source), from the Evolved sources:

```sh
git clone --depth 1 --branch v2.1.1 https://github.com/Pitch-Technologies/FedProClient.git
cd FedProClient/java
mkdir -p build/evolved
find api/HLA1516-2025/src protobuf/src/java session/src client_common/src client_evolved/src \
  -name '*.java' > build/evolved-sources.txt
javac --release 11 -nowarn -proc:none -encoding UTF-8 -cp "lib/*" -d build/evolved @build/evolved-sources.txt
cp -R client_evolved/resources/META-INF build/evolved/
jar cf build/fedpro-client-evolved.jar -C build/evolved .
```

The federate then runs with `build/fedpro-client-evolved.jar` and the jars of `lib` on its class path.
For C++, the `CMakeLists.txt` of [C++ client](/docs/clients/cpp/#a-federate-and-its-cmake-file) works
with `fedpro_librti1516e` in place of `fedpro_librti1516_4`.

That covers connect, create, join, publication and subscription, name reservation, object registration
and discovery, attribute updates, interactions, resign and destroy. Nothing else of the 2010 API has
been tried through these libraries: no time management, ownership, data distribution management, save
and restore or Management Object Model. Only TCP, macOS and the two samples were tried.

The other way is to port the federate to an HLA 4 client: FedProClient for the standard HLA 4
[Java](/docs/clients/java/) and [C++](/docs/clients/cpp/) APIs, tested much further against MicroRTI, or
the [Rust](/docs/clients/rust/) and [Python](/docs/clients/python/) clients of MicroRTI. Federates of
IEEE 1516-2000 or HLA 1.3 must be ported.

## What changes at Connect

* **Where the RTI is.** In HLA Evolved, Connect takes a local settings designator, a string whose
  meaning was up to each RTI. The FedProClient samples pass `crcAddress=HOST:PORT` in it, and that is
  how they reached `microrti`, at the address it printed (without `tcp://`). In HLA 4, Connect takes an
  RTI configuration with an RTI address, and may take credentials (4.2).
* **Settings.** The Evolved variant of FedProClient adds a setting of its own to the Connect request.
  The MicroRTI server ignores settings it does not know, so it has no effect there.
* **Transports.** The `microrti` server listens on TCP, TLS, WebSocket and secure WebSocket
  ([listeners](/docs/server/configure/#listeners)). Only TCP was tried with the Evolved variant. The
  HLA 4 C++ library of FedProClient v2.1.1 implements TCP only; the C++ Evolved library was not checked
  on other transports.
* **Credentials.** An RTI started with authorisation refuses a Connect without credentials. The Connect
  of the 2010 API has no credentials argument, and sending them through the Evolved variant was not
  tried: leave authorisation off on an RTI that Evolved federates use.
* **Federate names.** The samples join without a federate name; the RTI then gives one, and its log
  showed `HLAfederate-1` and `HLAfederate-2`.

## FOM modules in the 2010 format

MicroRTI reads FOM modules in the namespace `http://standards.ieee.org/IEEE1516-2010` as well as in the
2025 one, and maps them onto the HLA 4 model
([`crates/microrti-fom`](https://github.com/microrti/microrti/tree/main/crates/microrti-fom)):

* the dimensions listed per attribute become dimensions of the class that declares the attribute, as
  HLA 4 attaches dimensions to classes (IEEE 1516.2-2025, 4.5);
* the `timeStamp` and `lookahead` entries become the logical time and logical time interval types;
* a dimension's single `dataType` becomes its list of input data types;
* the `conveyProducingFederate` switch is dropped: HLA 4 always gives the producing federate to
  Discover Object Instance, Reflect Attribute Values and Receive Interaction (6.9, 6.11, 6.13).

1516.2-2025 says nothing about 2010 documents, so this mapping is a choice of MicroRTI. A module in
another namespace is refused, also one that follows the 2010 schema:

```text
InvalidFOM: invalid FOM module 'Chat-siso.xml': document root: the namespace 'http://www.sisostds.org/schemas/IEEE1516-2010' is not an HLA object model namespace (expected 'http://standards.ieee.org/IEEE1516-2025' or 'http://standards.ieee.org/IEEE1516-2010')
```

FED files of HLA 1.3 and object models of IEEE 1516-2000 are refused too. The repository has one model
in both formats,
[`Interop.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Interop.xml)
and
[`Interop-2010.xml`](https://github.com/microrti/microrti/blob/main/crates/microrti-examples/fom/Interop-2010.xml),
and the 24 steps of its interoperability scenario pass with either.

Modules in the two formats can be mixed in one federation execution, but they must agree like any
modules. Here the Rust `chat` created the federation execution with its 2025 module, where
`Communication` is `PublishSubscribe`. The Java Evolved sample then joined with its 2010 module, where
it is `Publish`, and was refused:

```text
hla.rti1516e.exceptions.RTIinternalError: Unexpected exception 'InconsistentFOM': FOM module 'Chat-evolved.xml' is inconsistent with the current FDD: interactionClass HLAinteractionRoot.Communication: sharing is 'Publish' but the current FDD defines 'PublishSubscribe'
```

## Differences in behaviour

### A constrained federate alone does not advance

When no other federate is regulating, the Non-Regulated Grant switch of HLA 4 decides whether a
time-constrained federate may advance (8.1.6). The switch is disabled by default, and the 2010 switches
table has no such entry. So in a federation execution created from 2010 modules only, a constrained
federate with no regulating federate waits at its logical time with no error. In a test with the
Python client and the 2010 chat module, a federate alone asked to advance to 10 and was still at 0
three seconds later.
[Logical time, explained](/docs/learn/time/#when-no-other-federate-is-regulating) has the details.

To grant such advances, enable the switch at Create Federation Execution. Adding this 2025 module to the
2010 ones did it in the same test:

```xml
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <switches><nonRegulatedGrant isEnabled="true"/></switches>
</objectModel>
```

MicroRTI also reads `<nonRegulatedGrant isEnabled="true"/>` inside the `switches` of a 2010 document,
although the 2010 schema does not have it.

### Only the two standard time representations

MicroRTI provides `HLAfloat64Time` and `HLAinteger64Time` and nothing else; a federation execution
created without a time representation uses `HLAfloat64Time`. A federation that brings a logical time
type of its own cannot run on MicroRTI. With the Python client, another name is refused with
`CouldNotCreateLogicalTimeFactory`; what an Evolved library reports for it was not tried.

### Exceptions renamed in HLA 4

Some exceptions have new names in HLA 4, such as `InconsistentFOM` and `CouldNotOpenFOM` for the 2010
`InconsistentFDD` and `CouldNotOpenFDD`. The Evolved variant of FedProClient v2.1.1 does not translate
all of them. Seen in the tests:

| Exception from the RTI | Java Evolved variant | C++ Evolved variant |
| --- | --- | --- |
| `CouldNotOpenFOM` | `CouldNotOpenFDD` | `Unexpected exception 'CouldNotOpenFOM'`, as `RTIinternalError` |
| `InconsistentFOM` | `RTIinternalError: Unexpected exception 'InconsistentFOM'` | not tried |

A federate that catches the 2010 exception may get `RTIinternalError` instead.

## Check before you migrate

* Your federates use Java or C++, and their API calls go through a library that implements the 2010
  API over the Federate Protocol, such as the Evolved variant of FedProClient.
* Your FOM modules are in the namespace `http://standards.ieee.org/IEEE1516-2010` or the 2025 one, and
  agree with the modules of any HLA 4 federate in the same federation execution.
* Your federation uses `HLAfloat64Time` or `HLAinteger64Time`.
* A federate that must advance in time while no other federate is regulating has Non-Regulated Grant
  enabled.
* Your exception handling does not depend on `InconsistentFDD`, `CouldNotOpenFDD` or other 2010
  exceptions that HLA 4 renamed.
* The RTI runs without authorisation, unless you have checked how your library sends credentials.
* Test the services your federates use, and your transport, platform and compiler: the list in
  [What runs as it is](#what-runs-as-it-is) is all that was tried. The
  [compliance matrix](/docs/reference/compliance/) gives what MicroRTI implements, service by service.

## Next steps

* [Install and run the RTI](/docs/start/install/), then try your federates against it.
* [Why HLA 4](/docs/learn/why-hla-4/): the Federate Protocol, TLS, session resume and the new services.
* [Federate clients](/docs/clients/): the HLA 4 clients in Rust, Python, Java and C++.
* [Questions and answers](/docs/evaluate/faq/): versions, platforms, licence.
