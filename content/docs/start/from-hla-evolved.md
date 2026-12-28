---
title: "Coming from HLA Evolved"
seoTitle: "Port HLA Evolved federates to HLA 4 (1516-2025) | MicroRTI"
weight: 40
description: "Run HLA Evolved federates unchanged on MicroRTI, read 2010 FOM modules, and port Java code from hla.rti1516e to hla.rti1516_2025, and C++ code to HLA 4."
---

# Coming from HLA Evolved

This page is for developers who have federates written for HLA Evolved (IEEE 1516-2010) and want to run
them on MicroRTI, an HLA 4 RTI. It shows how to build and run 2010 federates unchanged, what changes
when a federate connects, how FOM modules in the 2010 format are read, and which differences in
behaviour to look for. Its last part lists what changes in Java or C++ code ported to the HLA 4 APIs.
[Why HLA 4](/docs/learn/why-hla-4/) explains what the 2025 edition changes and why.

## What runs as it is

MicroRTI serves only the HLA 4 Federate Protocol (IEEE 1516.1-2025, 12.13) and ships no library for the
2010 APIs. A 1516-2010 federate therefore needs a library that implements the 2010 API over that
protocol. The open-source [Pitch FedProClient](https://github.com/Pitch-Technologies/FedProClient)
(Apache License 2.0) has one, next to its HLA 4 variant: `hla.rti1516e` in Java, and the C++ API of
IEEE 1516-2010 (namespace `rti1516e`, library target `fedpro_librti1516e`). Your federate links with it
in place of the library of its former RTI.

The two HLA Evolved chat samples of FedProClient v2.1.1 (`java/sample_evolved` and `cpp/sample_evolved`)
were built unchanged and run against `microrti` 0.7.0 over TCP, on macOS. The steps below are the ones
used. Work in an empty directory; it will hold FedProClient and, for C++, protobuf and the build of the
C++ sample, side by side.

### Start an RTI

In a terminal of its own:

```sh
microrti --listen tcp://127.0.0.1:15164
```

The samples take the RTI address as their only argument, as `HOST:PORT` without the `tcp://` prefix:
here `127.0.0.1:15164`.

### Build and run the Java sample

This needs JDK 11 or later; JDK 11 was used. The Java library of the Evolved variant is built with plain
`javac` from its sources, which needs only JDK 11 (the project's own Gradle build needs JDK 17). The last
command compiles the sample:

```sh
git clone --depth 1 --branch v2.1.1 https://github.com/Pitch-Technologies/FedProClient.git
cd FedProClient/java
mkdir -p build/evolved
find api/HLA1516-2025/src protobuf/src/java session/src client_common/src client_evolved/src \
  -name '*.java' > build/evolved-sources.txt
javac --release 11 -nowarn -proc:none -encoding UTF-8 -cp "lib/*" -d build/evolved @build/evolved-sources.txt
cp -R client_evolved/resources/META-INF build/evolved/
jar cf build/fedpro-client-evolved.jar -C build/evolved .
javac --release 11 -cp "build/fedpro-client-evolved.jar:lib/*" -d build/sample-evolved \
  sample_evolved/src/se/pitch/oss/chat1516e/Chat.java
```

The library took about 30 seconds to compile on a laptop. `javac` prints a note about unchecked
operations; it is harmless. The sample opens its FOM module `Chat-evolved.xml` in the current directory,
so run it from `sample_evolved`:

```sh
cd sample_evolved
java -cp "../build/fedpro-client-evolved.jar:../build/sample-evolved:../lib/*" se.pitch.oss.chat1516e.Chat 127.0.0.1:15164
```

On Windows, the class path separator is `;` instead of `:`. The sample creates the federation execution
`ChatRoom` unless it exists, joins it, and asks for your name. Each line you type is then sent to the
room; a line with a single `.` leaves.

### Build and run the C++ sample

This needs CMake 3.19 or later, a C++14 compiler and protobuf 3.21. The generated protobuf sources of
FedProClient were made for protobuf 3.21 and refuse other runtime versions. Its CMake file looks for 3.21.x
and, when it finds none, builds nothing without failing. So build protobuf 3.21.12 once, as a static library
in `protobuf-install`, in the directory that holds `FedProClient`:

```sh
curl -LO https://github.com/protocolbuffers/protobuf/releases/download/v21.12/protobuf-cpp-3.21.12.tar.gz
tar xzf protobuf-cpp-3.21.12.tar.gz
cmake -S protobuf-3.21.12 -B protobuf-build -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_POSITION_INDEPENDENT_CODE=ON -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -Dprotobuf_BUILD_TESTS=OFF -Dprotobuf_BUILD_PROTOC_BINARIES=OFF -Dprotobuf_WITH_ZLIB=OFF \
  -DCMAKE_INSTALL_PREFIX="$PWD/protobuf-install"
cmake --build protobuf-build --parallel
cmake --install protobuf-build
```

The SHA-256 of the archive is `4eab9b524aa5913c6fffb20b2a8abf5ef7f95a80bc0701f3a6dbb4c607f73460`.
`-DCMAKE_POLICY_VERSION_MINIMUM=3.5` is there for CMake 4, which refuses the minimum version that
protobuf 3.21 declares. Then build the sample, from the same directory, with a CMake file of your own that
builds the library from its source list:

```sh
mkdir chat-evolved && cd chat-evolved
```

`CMakeLists.txt`:

```cmake
cmake_minimum_required(VERSION 3.19)
project(chat_evolved LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

set(FEDPRO_CPP "" CACHE PATH "The cpp directory of a FedProClient checkout")
find_package(Protobuf 3.21.0...<3.22.0 CONFIG REQUIRED)
find_package(Threads REQUIRED)

# What the library's source list expects from FedProClient's own build: the include paths come from its
# top-level CMakeLists.txt, the FEDPRO_CXX_FLAGS_* from its toolchain files.
set(HLA_1516_2010_FEDPRO_INCLUDE "${FEDPRO_CPP}/api/HLA_1516-2010")
set(HLA_1516_2025_FEDPRO_INCLUDE "${FEDPRO_CPP}/api/HLA_1516-2025")
set(FEDPRO_CXX_FLAGS_EVOLVED -Wno-deprecated-declarations)
set(FEDPRO_CXX_FLAGS_HLA4 "")
# GCC 13 and later: some files of the library use <cstdint> types without including it.
if (CMAKE_CXX_COMPILER_ID STREQUAL "GNU")
   set(FEDPRO_CXX_FLAGS_HLA4 "SHELL:-include cstdint")
endif ()
add_subdirectory("${FEDPRO_CPP}/src" fedpro EXCLUDE_FROM_ALL)

add_executable(chat-evolved "${FEDPRO_CPP}/sample_evolved/src/Chat.cpp")
target_compile_options(chat-evolved PRIVATE ${FEDPRO_CXX_FLAGS_EVOLVED})
target_link_libraries(chat-evolved PRIVATE fedpro_librti1516e Threads::Threads)
```

`fedpro_librti1516e` is the library target of the 2010 API; `fedpro_librti1516_4` is the one of the HLA 4
API.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release \
  -DFEDPRO_CPP="$PWD/../FedProClient/cpp" -DCMAKE_PREFIX_PATH="$PWD/../protobuf-install"
cmake --build build --parallel
```

With Apple clang 21, this took about 35 seconds. Run the sample from the directory that holds its FOM
module:

```sh
cd ../FedProClient/cpp/sample_evolved
../../../chat-evolved/build/chat-evolved 127.0.0.1:15164
```

It asks for your name and reads lines like the Java sample. After `.`, it waits for one more Enter
before it exits.

### What they printed

The Java sample joined as `eva`, the C++ sample as `cleo`, and the Rust `chat` example of MicroRTI joined
the same room with `chat --rti tcp://127.0.0.1:15164 --name rusty --federation ChatRoom`. All three
exchanged lines. In this run a script typed the input, so the typed lines do not appear. The Rust
federate printed:

```text
* rusty joined ChatRoom at tcp://127.0.0.1:15164; type a line to say it, end the input (Ctrl-D) to leave
* eva joined
* cleo joined
<eva> hello from Java Evolved
<cleo> hello from C++ Evolved
* cleo left
* eva left
* left ChatRoom; the room is closed
```

The Java sample:

```text
Enter your name: Type messages you want to send. To exit, type . <ENTER>
> [rusty has joined]
> [cleo has joined]
> > cleo: hello from C++ Evolved
> [cleo has left]
```

The C++ sample:

```text
Enter your name: [ rusty has joined the chat ]
> Type messages you want to send. To exit, type . <ENTER>
> eva: hello from Java Evolved
> 
Press <ENTER> to shutdown
```

The two samples announce a participant when they receive its `Name` attribute, and they never ask for
it. So `cleo`, which joined after `eva` had sent her name, did not announce her; the lines still
arrived.

That covers connect, create, join, publication and subscription, name reservation, object registration
and discovery, attribute updates, interactions, resign and destroy. Nothing else of the 2010 API has
been tried through these libraries: no time management, ownership, data distribution management, save
and restore or Management Object Model. Only TCP, macOS and the two samples were tried.

The other way is to port the federate to an HLA 4 client of MicroRTI: the [Java](/docs/clients/java/) and
[C++](/docs/clients/cpp/) clients for the standard HLA 4 APIs, both tested much further, or the
[Rust](/docs/clients/rust/) and [Python](/docs/clients/python/) clients.
[Port the code to HLA 4](#port-the-code-to-hla-4) lists what changes in Java and C++. Federates of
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
| `CouldNotOpenFOM` | `CouldNotOpenFDD` | `RTIinternalError`: `Unexpected exception 'CouldNotOpenFOM'` |
| `InconsistentFOM` | `RTIinternalError`: `Unexpected exception 'InconsistentFOM'` | `RTIinternalError`: `Unexpected exception 'InconsistentFOM'` |

A federate that catches the 2010 exception may get `RTIinternalError` instead. The first row is what
the samples report when they are started outside the directory of `Chat-evolved.xml`. The Java one
sends the module as a `file:` URL, and the RTI cannot open it (the start of the path is shortened
here):

```text
hla.rti1516e.exceptions.CouldNotOpenFDD: could not open FOM module 'file:/.../FedProClient/java/Chat-evolved.xml': No such file or directory (os error 2)
```

The C++ one sends the bare name, which the RTI refuses because it is not a URL:

```text
Unexpected exception 'CouldNotOpenFOM': could not open FOM module 'Chat-evolved.xml': not a URL: write a file:, http: or https: URL, or send the content of the module
```

## Port the code to HLA 4

To use the HLA 4 APIs, a federate changes its package or namespace, its Connect call, some argument
types and some callbacks. The tables below come from comparing the 2010 API that FedProClient v2.1.1
ships with the HLA 4 API of IEEE 1516.1-2025 (12.11 for Java, 12.12 for C++), method by method. They are
not exhaustive: arguments are compared only for the methods the chat samples use, and the encoding and
time classes were not compared.

As a check, the two Evolved chat samples were ported this way. They compiled against the HLA 4
libraries of FedProClient v2.1.1 (`fedpro-client-hla4.jar`, built like the Evolved library above from
`client/src`, `client/gensrc` and `client/resources` in place of the `client_evolved` directories, and
`fedpro_librti1516_4`). They then chatted with the
Rust `chat` on `microrti` 0.7.0, still with their 2010 FOM module. The Java sample needed changes to
its imports, its Connect call, the two FOM module arguments and three callbacks:

```java
// HLA Evolved
_rtiAmbassador.connect(this, CallbackModel.HLA_IMMEDIATE, "crcAddress=" + rtiHost);
_rtiAmbassador.joinFederationExecution("Chat", FEDERATION_NAME, new URL[] {fddFile.toURI().toURL()});

// HLA 4
_rtiAmbassador.connect(this, CallbackModel.HLA_IMMEDIATE,
      RtiConfiguration.createConfiguration().withRtiAddress(rtiHost));
_rtiAmbassador.joinFederationExecution("Chat", FEDERATION_NAME, new String[] {fddFile.getPath()});
```

### Java

| | HLA Evolved (`hla.rti1516e`) | HLA 4 (`hla.rti1516_2025`) |
| --- | --- | --- |
| Packages | `hla.rti1516e` and its `encoding`, `exceptions` and `time` packages | `hla.rti1516_2025`, the same three, and `auth` for credentials |
| Connect (4.2) | a local settings designator, a `String` | an `RtiConfiguration`, credentials such as `HLAplainTextPassword`, or both; returns a `ConfigurationResult` |
| FOM modules at Create and Join (4.5, 4.11) | `URL` or `URL[]` | `String` or `String[]` designators |
| A MIM at Create (4.5) | an extra `URL` argument of `createFederationExecution` | `createFederationExecutionWithMIM` |
| Reflect Attribute Values, Receive Interaction, Remove Object Instance (6.11, 6.13, 6.17) | sent order type and a `Supplemental…Info` object | producing federate, and sent regions for the first two, as arguments; no sent order type without a timestamp (12.10) |
| Discover Object Instance (6.9) | with or without the producing federate | always with it |
| Relevance and scope advisory switches (10.34–10.41) | `enable…Switch()` and `disable…Switch()` | `set…Switch(boolean)` and `get…Switch()` |
| Reserve and Release Multiple Object Instance Names (6.5, 6.7) | `reserveMultipleObjectInstanceName` | `reserveMultipleObjectInstanceNames`, and likewise for release |
| Dimensions (10.21) | `getAvailableDimensionsForClassAttribute` | `getAvailableDimensionsForObjectClass` |

### C++

| | HLA Evolved (`rti1516e`) | HLA 4 (`rti1516_2025`) |
| --- | --- | --- |
| Namespace | `rti1516e` | `rti1516_2025` |
| Headers | `RTI/`; `LogicalTime.h`, `LogicalTimeFactory.h` and `LogicalTimeInterval.h` directly in it | `RTI/`; the logical time headers in `RTI/time/`, plus `RTI/RtiConfiguration.h`, `RTI/auth/`, `RTI/libauth/` and `RTI/libfedtime/` (12.12.1.1) |
| Ownership | `std::auto_ptr`, from `createRTIambassador` for example | `std::unique_ptr` |
| Exception specifications | `RTI_THROW (...)` on the declarations | none |
| Connect (4.2) | a `std::wstring` local settings designator | `RtiConfiguration::createConfiguration().withRtiAddress(...)`, credentials, or both; returns a `ConfigurationResult` |
| Reflect Attribute Values, Receive Interaction (6.11, 6.13) | handles by value, `OrderType`, `TransportationType` and a `Supplemental…Info` | handles by `const &`, a `TransportationTypeHandle`, the producing federate and a `RegionHandleSet const *` of sent regions |
| Library | FedProClient, target `fedpro_librti1516e` | the [C++ client](/docs/clients/cpp/) of MicroRTI, targets `MicroRTI::rti`, `MicroRTI::fedtime` and `MicroRTI::authorizer`; or FedProClient, target `fedpro_librti1516_4` |

The Java and C++ method changes for the advisory switches, the multiple name reservation and the
dimensions are the same, with the C++ spelling. C++ also renames `getTransportationType` to
`getTransportationTypeHandle` and `getTransportationName` to `getTransportationTypeName` (10.19, 10.20);
Java already had the new names.

### Exceptions

In both languages, `CouldNotOpenFDD`, `ErrorReadingFDD` and `InconsistentFDD` become `CouldNotOpenFOM`,
`ErrorReadingFOM` and `InconsistentFOM`. Both gain `InvalidCredentials`, `InvalidFOM`, `InvalidMIM`,
`InvalidObjectInstanceHandle`, `InvalidTransportationTypeHandle`, `ReportServiceInvocationsAreSubscribed`
and `Unauthorized`. Others are gone, such as `InvalidLocalSettingsDesignator`, `UnknownName` and the
`…AdvisorySwitchIsOn` and `…AdvisorySwitchIsOff` family. The list of removed exceptions is longer in
C++ than in Java; compare the `exceptions` package or `RTI/Exception.h` of the two APIs.

### Services the 2010 APIs do not have

No service of the 2010 Java `RTIambassador` is missing from HLA 4 except through the renames above.
HLA 4 adds:

* List Federation Execution Members (4.9), with its callbacks (4.10), and Federate Resigned (4.13);
* directed interactions: publication and subscription by object class (5.6, 5.7, 5.12, 5.13), Send and
  Receive Directed Interaction (6.14, 6.15);
* Change Default Attribute Transportation Type (6.27) and Change Default Attribute Order Type (8.25);
* Flush Queue Grant (8.13), the callback that answers Flush Queue Request (8.12);
* Normalize Object Class Handle, Normalize Interaction Class Handle and Normalize Object Instance
  Handle (10.31–10.33);
* get and set services for the Convey Region Designator Sets, Service Reporting, Exception Reporting
  and Send Service Reports To File switches (10.42, 10.43, 10.46–10.51), and get services for the
  switches set in the FOM (10.52–10.56).

[Why HLA 4](/docs/learn/why-hla-4/) explains several of them.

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
* If you port the code to the HLA 4 APIs, go through [Port the code to HLA 4](#port-the-code-to-hla-4).
* Test the services your federates use, and your transport, platform and compiler: the list in
  [What runs as it is](#what-runs-as-it-is) is all that was tried. The
  [compliance matrix](/docs/reference/compliance/) gives what MicroRTI implements, service by service.

## Next steps

* [Install and run the RTI](/docs/start/install/), then try your federates against it.
* [Why HLA 4](/docs/learn/why-hla-4/): the Federate Protocol, TLS, session resume and the new services.
* [Federate clients](/docs/clients/): the HLA 4 clients in Rust, Python, Java and C++.
* [Questions and answers](/docs/evaluate/faq/): versions, platforms, licence.
