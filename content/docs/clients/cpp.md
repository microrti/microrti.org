---
title: "C++ client"
linkTitle: "C++"
seoTitle: "HLA 4 C++ client: rti1516_2025 for Linux, macOS, Windows | MicroRTI"
weight: 40
description: "The MicroRTI C++ client: the standard HLA 4 API rti1516_2025 in ready-made libraries for Linux, macOS and Windows, with an RTI inside your process, for C++14."
---

# C++ client

`microrti-cpp` is the C++ client of MicroRTI for HLA 4 federates. It implements the standard C++ API of
IEEE 1516.1-2025, headers `RTI/...` and namespace `rti1516_2025`, on top of the MicroRTI Rust client. A
federate written against the standard API needs no change other than its library. The client talks the
Federate Protocol to any HLA 4 RTI and also contains [an RTI inside your process](#an-rti-inside-your-process).
The source, the issue tracker and the examples are at
[github.com/microrti/microrti-cpp](https://github.com/microrti/microrti-cpp), under the Apache License 2.0.

## What the libraries cover

| Part | Content |
| --- | --- |
| `RTIambassador` | every service of clauses 4 to 10, each with exactly the exceptions its declaration documents |
| `FederateAmbassador` | every callback, in the callback models `HLA_EVOKED` and `HLA_IMMEDIATE` |
| Logical time | `HLAinteger64Time` and `HLAfloat64Time`, and [a federation's own implementation](#logical-times) in a library of its own |
| Encoding | the encoding helpers of `RTI/encoding/` |
| Transports | TCP, TLS 1.3, WebSocket and secure WebSocket to an RTI server, or `microrti::EmbeddedRti` |
| Dependencies | none but the C++ library: no protobuf, no OpenSSL and, with the archives below, no Rust |

The three libraries of the standard (12.12.1.1), `rti`, `fedtime` and `authorizer`, export what the
standard headers declare. MicroRTI, this client included, is not certified and has not been through a
formal conformance test. What the client claims, and each choice it makes where the standard leaves room,
is in its [conformance page](https://github.com/microrti/microrti-cpp/blob/main/docs/CONFORMANCE.md).

## Installation

Each [release](https://github.com/microrti/microrti-cpp/releases) has one archive per platform, with the
headers, the libraries and a CMake package. Its name is `microrti-cpp-0.2.0-` followed by:

| Archive | Needs |
| --- | --- |
| `linux-x86_64.tar.gz`, `linux-aarch64.tar.gz` | glibc 2.28 or later, GCC 8 or later, or Clang with the C++ library of GCC |
| `linux-musl-x86_64.tar.gz`, `linux-musl-aarch64.tar.gz` | Alpine Linux, or another system with musl 1.2 or later |
| `macos-aarch64.tar.gz`, `macos-x86_64.tar.gz` | macOS 11 (Apple Silicon) or 10.13 (Intel), Xcode 16.4 or later |
| `windows-x86_64.zip`, `windows-aarch64.zip` | Windows 10 or later, Visual Studio 2022 or later; Release and Debug libraries |

Your federate needs a C++14 compiler. Take the archive of your platform and unpack it, here on a Mac
with Apple Silicon:

```sh
curl -fsSLO https://github.com/microrti/microrti-cpp/releases/download/v0.2.0/microrti-cpp-0.2.0-macos-aarch64.tar.gz
tar xzf microrti-cpp-0.2.0-macos-aarch64.tar.gz
```

The `sha256.sum` of the release gives the checksum of each archive. In your `CMakeLists.txt`:

```cmake
find_package(MicroRTI 0.2 REQUIRED)
add_executable(federate federate.cpp)
target_link_libraries(federate PRIVATE MicroRTI::rti MicroRTI::fedtime MicroRTI::authorizer)
```

and `-DCMAKE_PREFIX_PATH=<the unpacked directory>` when you run CMake. There is no package for vcpkg or
Conan.

On Windows, a program finds its DLLs in its own directory. This copies them there after each build, with
CMake 3.21 or later:

```cmake
add_custom_command(TARGET federate POST_BUILD
   COMMAND ${CMAKE_COMMAND} -E copy_if_different $<TARGET_RUNTIME_DLLS:federate> $<TARGET_FILE_DIR:federate>
   COMMAND_EXPAND_LISTS)
```

To build the client from its sources instead, you need CMake 3.19 or later and
[Rust](https://rustup.rs/) 1.88 or later:

```cmake
include(FetchContent)
FetchContent_Declare(MicroRTI GIT_REPOSITORY https://github.com/microrti/microrti-cpp GIT_TAG v0.2.0)
FetchContent_MakeAvailable(MicroRTI)
```

`-DBUILD_SHARED_LIBS=OFF` then makes static libraries.

## A first federation

`examples/hello/hello.cpp` in the repository puts two federates in one federation execution, on an RTI
inside the process. One sends an interaction and the other receives it. In the directory where you
unpacked the archive:

```sh
mkdir hello && cd hello
curl -fsSLO https://raw.githubusercontent.com/microrti/microrti-cpp/v0.2.0/examples/hello/hello.cpp
cat > CMakeLists.txt <<'CMAKE'
cmake_minimum_required(VERSION 3.19)
project(hello LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 14)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
find_package(MicroRTI 0.2 REQUIRED)
add_executable(hello hello.cpp)
target_link_libraries(hello PRIVATE MicroRTI::rti MicroRTI::fedtime MicroRTI::authorizer)
CMAKE
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DCMAKE_PREFIX_PATH="$PWD/../microrti-cpp-0.2.0-macos-aarch64"
cmake --build build
build/hello
```

```text
received: hello, federation
```

The program uses the standard API alone. Its main part:

```cpp
RtiConfiguration const embedded = RtiConfiguration::createConfiguration().withRtiAddress(L"embedded:");
// A federate ambassador must live longer than the RTI ambassador it is given to.
NullFederateAmbassador deaf;
Listener heard;
std::unique_ptr<RTIambassador> const speaker = RTIambassadorFactory().createRTIambassador();
std::unique_ptr<RTIambassador> const listener = RTIambassadorFactory().createRTIambassador();
speaker->connect(deaf, HLA_EVOKED, embedded);
listener->connect(heard, HLA_EVOKED, embedded);

speaker->createFederationExecution(L"Hello", L"Hello.xml");
speaker->joinFederationExecution(L"speaker", L"example", L"Hello");
listener->joinFederationExecution(L"listener", L"example", L"Hello");

InteractionClassHandle const greeting = speaker->getInteractionClassHandle(L"Greeting");
ParameterHandle const text = speaker->getParameterHandle(greeting, L"Text");
heard.text = text;
speaker->publishInteractionClass(greeting);
listener->subscribeInteractionClass(greeting);

std::string const said = "hello, federation";
ParameterHandleValueMap values;
values[text] = VariableLengthData(said.data(), said.size());
speaker->sendInteraction(greeting, values, VariableLengthData());

// With the callback model HLA_EVOKED, callbacks are delivered here, on this thread.
while (!heard.greeted) {
   listener->evokeCallback(1.0);
}
```

`Hello.xml` is a FOM module that the program writes first, and `Listener` is a `NullFederateAmbassador`
whose `receiveInteraction` prints the text. At the end, both federates resign, the listener destroys the
federation execution, and both disconnect. The RTI address `embedded:` names an RTI inside the process;
give a server's address instead and nothing else changes.

## Connect to an RTI server

The RTI address of the `RtiConfiguration` given to Connect selects the RTI:

| RTI address | RTI |
| --- | --- |
| `tcp://host[:port]`, or a bare `host[:port]` | an RTI server over TCP, port 15164 by default |
| `tls://host[:port]` | the same over TLS 1.3, port 15165 by default |
| `ws://host[:port][/path]`, `wss://host[:port][/path]` | the same over WebSocket and secure WebSocket |
| `embedded:` | the RTI inside this process, created the first time it is named |
| a scheme given to `EmbeddedRti::registerScheme` | that RTI inside the process |

Connect without a configuration reaches `tcp://localhost:15164`. The repository's chat example,
`examples/chat/chat.cpp`, uses the FOM module of the other MicroRTI chat examples and shares a room with
them: [several languages in one federation](/docs/clients/#several-languages-in-one-federation) shows it
with Rust, Python and Java federates.

### Settings, TLS and passwords

The additional settings of the configuration take one `KEY=VALUE` per line, with the keys of the Rust
client: `FED_INT_HEART`, `FED_TIMEOUT_HEART`, `FED_TIMEOUT_RECONNECT`, `FED_INT_RECONNECT`,
`FED_TIMEOUT_CONNECT`, `TLS_TRUST_ANCHORS` and `TLS_SERVER_NAME`
([what they mean](/docs/clients/python/#settings-and-credentials)). The password of an RTI started with
`--authorization true` goes in `HLAplainTextPassword` credentials, of `RTI/auth/HLAplainTextPassword.h`:

```cpp
RtiConfiguration const configuration = RtiConfiguration::createConfiguration()
      .withRtiAddress(L"tls://rti.example.org:15165")
      .withAdditionalSettings(L"TLS_TRUST_ANCHORS=ca.pem");
ConfigurationResult const result =
      rti->connect(federate, HLA_EVOKED, configuration, HLAplainTextPassword(L"lunch is ready"));
```

Without `TLS_TRUST_ANCHORS`, TLS encrypts the connection but does not check who the RTI is. The
`ConfigurationResult` says what was done with the settings. Against a `microrti` server, with
`FED_INT_HEART=5` and `color=blue` on two lines, its `message` was
`applied on the federate side: FED_INT_HEART; additional settings ignored by the RTI: color`, with the code
`SETTINGS_APPLIED`. A key the client does not know gives `SETTINGS_FAILED_TO_PARSE` and a message that
names the line, and the connection is made without it, except over `tls://` and `wss://` when no trust
anchors are in effect: a `TLS_` line the client cannot use, or another line that names trust anchors,
then makes Connect fail, since it may be the trust anchors written wrong
([the rule in full](/docs/clients/rust/#connection-settings)).

### When it does not connect

Each of these was provoked against a local `microrti`. The exception comes out of `connect`; the text is
its `name()` and its `what()`:

| Exception | Cause |
| --- | --- |
| `ConnectionFailed: cannot reach the RTI: tcp://127.0.0.1:1: transport error: cannot connect to tcp://127.0.0.1:1: Connection refused (os error 61)` | Nothing listens at that address. The end of the message comes from the operating system (macOS here). |
| `ConnectionFailed: cannot reach the RTI: tcp://127.0.0.1:50450: transport error: connection closed by the RTI during session start` | The transport does not match the listener: here a `tcp://` address on a `ws://` port. |
| `ConnectionFailed: ... TLS handshake with tls://127.0.0.1:50449 failed: tls handshake eof` | The reverse: a `tls://` address on a `tcp://` port. |
| `ConnectionFailed: cannot reach the RTI: additional settings, line 1: TLS_TRUST_ANCHOR: unknown setting ...` | A `TLS_` setting the client cannot use, over `tls://` or `wss://` without trust anchors. |
| `Unauthorized: this RTI requires credentials` | The RTI has a password and none was given; `wrong password` when it is another one. |

## Callbacks

With `HLA_EVOKED`, callbacks run on the thread that calls `evokeCallback` or `evokeMultipleCallbacks`
(10.57, 10.58), and only then. With `HLA_IMMEDIATE`, they run as they arrive, on a thread of the
ambassador, one for each connection. In both models:

* The callbacks of one federate never run concurrently, and a federate ambassador given to several RTI
  ambassadors is called by one of them at a time.
* A callback may call any service except the six of 12.8 (Connect, Disconnect, Join and Resign
  Federation Execution, and the two Evoke services), which throw `CallNotAllowedFromWithinCallback`.
* An exception thrown by a callback, of any type, does not stop the delivery. The client reports it to the
  RTI as `FederateInternalError` and writes a line on the standard error stream:

```text
MicroRTI: the callback objectInstanceNameReservationSucceeded failed: std::exception: the callback failed
```

`microrti::setCallbackFailureHandler`, of `MicroRTI/Ambassador.h`, sends these failures to a function of
yours instead.

### The end of an ambassador

The federate ambassador must live until the connection has ended. `disconnect`, the destructor of the RTI
ambassador and `microrti::closeConnection` wait for the callback in progress, so that you may destroy the
federate ambassador next, except when callbacks end [each other's connection](#limits). Declare it before
the RTI ambassador, as `hello.cpp` does. The destructor ends the connection whatever the state of the
federate: the RTI resigns a federate still joined with its Automatic Resign Directive (4.1.6).

## Logical times

`HLAinteger64Time` and `HLAfloat64Time` come with the client, in its `fedtime` library, with their
intervals and factories. The `microrti` server creates federation executions of these two only.

The standard also lets a federation bring a logical time implementation of its own (4.1.5), in a logical
time library that takes the place of the client's (12.12.1.1); another RTI may create a federation
execution with one. Join asks the `LogicalTimeFactoryFactory` of the library it finds for the factory of
that federation execution. Without one, Join resigns at once and throws
`CouldNotCreateLogicalTimeFactory`. A time of another implementation is not a time of the federation
execution: a service that takes it throws `InvalidLogicalTime` or `InvalidLookahead`.

In CMake, `microrti_name_library(my_time fedtime)` gives your library the file name that a federate looks
for. The tests play the RTI that uses such an implementation; no RTI of another origin has been tried.

## An RTI inside your process

`microrti::EmbeddedRti`, of `MicroRTI/EmbeddedRti.h`, is an RTI inside the C++ process. A federate written
against the standard API alone reaches the shared one with the RTI address `embedded:`, as `hello.cpp`
does. To choose its settings, make one yourself:

```cpp
microrti::EmbeddedRti rti(microrti::EmbeddedRti::Settings().withPassword(L"open sesame"));
std::unique_ptr<RTIambassador> const ambassador = rti.createRTIambassador();
ambassador->connect(federateAmbassador, HLA_IMMEDIATE, HLAplainTextPassword(L"open sesame"));
```

The settings also take `withTickPeriod`, the period of the RTI's work driven by the wall clock.
`registerScheme(L"lab")` makes the RTI reachable at the address `lab:` for every ambassador of the process,
until `unregisterScheme(L"lab")`. `setFomUrlPolicy` with `FomUrlPolicy::refused()` or
`FomUrlPolicy::directory(path)` restricts the FOM modules it reads by URL, as `fom_urls` and
`fom_url_directory` do for the server ([FOM modules named by URL](/docs/server/fom-urls/)), and
`setFomUrlTimeout` limits the time they take. The RTI ends once the object is destroyed and no ambassador
and no scheme uses it any more. [An RTI inside your process](/docs/clients/embedded/) says what differs from
a server.

## FOM modules

Create and Join Federation Execution take the FOM modules as strings. A file path or a `file:` URI names a
file of the federate: the client reads it and sends its content, which every RTI accepts, and a ZIP archive
goes as a compressed module. A missing file throws
`CouldNotOpenFOM: Nowhere.xml: No such file or directory`. An `http:` or `https:` URL goes to the RTI as it
is, for the RTI to read.

## Change the RTI of a federate without compiling it

The standard headers are the same with every HLA 4 RTI, and SISO-REF-080 gives the libraries their file
names, such as `librti1516_2025gcc8.so`. The end of the name is the oldest compiler the library serves. A
federate already linked to the libraries of another HLA 4 RTI, with a compatible compiler, therefore runs
with these once it finds them under the names it was linked to: through `LD_LIBRARY_PATH` on Linux or
`DYLD_LIBRARY_PATH` on macOS, next to the program on Windows. When the names differ, build the client from
its sources with the names you need
([File names](https://github.com/microrti/microrti-cpp/blob/main/docs/RELEASING.md#file-names)).

## What has been tested

Version 0.2.0 was tested with the server of MicroRTI 0.8.4 and the other clients built on it, as released:

* **four languages in one federation**: federates in Rust, Python, Java and C++ exchange objects, interactions,
  ownership, synchronization points and logical time, over `tcp`, `tls`, `ws` and `wss`, between macOS, Linux and
  Windows. All 258 checks passed;
* **another RTI**: the four-language scenario also runs with pRTI Free. pRTI is a trademark of Pitch Technologies;
  MicroRTI is not affiliated with Pitch;
* **endurance**: four hours on macOS, Windows and Ubuntu under WSL. One federation with federates in the four
  languages took 141,900 time steps, and all agreed on what they had received. Other federates lost their
  connection 1,639 times and resumed every time, and 864,040 short connections came and went. Memory stayed
  level;
* **every archive**: each of the eight is built and tried on its own platform before it is published.

## Limits

* **End of the process.** Disconnect before you leave `main`. A process that returns from `main`, or calls
  `std::exit`, with an ambassador still connected ends its connections by itself, in two seconds at most, and
  the RTI resigns the federate. A signal, `abort`, `_Exit` or `quick_exit` tells the RTI nothing: the federate
  can stay joined until its session times out.
* **Callbacks that end each other's connection.** When callbacks in progress on several threads disconnect
  each other's ambassador, or disable each other's callbacks, waiting would never end. The last to call
  therefore returns while the callback of the other ambassador is still in progress: keep the federate
  ambassador of that one until its callback has returned.
* **One thread at a time evokes.** Two threads that evoke the callbacks of one ambassador take turns. The
  second waits for the first to return, even with a minimum time of zero.
* **No time limit on a service.** A service waits for the answer of the RTI for as long as it takes.
* **Range bounds.** Where `unsigned long` has 64 bits, as on Linux and macOS, `RangeBounds` above 4294967295
  do not fit the Federate Protocol: Set Range Bounds refuses them with `InvalidRangeBound`.
* **Loading the library yourself.** The library stays loaded until the end of the process, also after a
  `dlclose` or, on Windows, a `FreeLibrary`.
* **Static libraries on macOS.** An object at namespace scope whose constructor made no RTI ambassador is
  destroyed after the connections have ended: too late for it to resign its federate.
* **One embedded RTI for each part with the static libraries.** On Linux and macOS, the program and each shared
  object linked to the static libraries have an RTI of their own at `embedded:`. Link them to the shared
  libraries when their federates are to meet in the RTI inside the process.
* **DLLs on Windows.** Windows ends the other threads of a process before it destroys the static objects of a
  DLL: a service called from there fails with `RTIinternalError`, so resign and disconnect before the end of
  `main`. You can unload a DLL of the federate that still has connected ambassadors in static
  objects: the RTI is told at once that the federate leaves. The safest is still to destroy the ambassadors
  before `FreeLibrary`. Connect to an RTI of the network fails in the constructor of a static object of a DLL.
  The [README](https://github.com/microrti/microrti-cpp#limits) lists the cases that are not covered.
* **Speed with the RTI inside the process.** Over the network a C++ federate is as fast as a Rust one. With the
  embedded RTI, its round trips and time steps take up to 1.27 times those of a Rust federate that also makes a
  new value for each message, and in the worst case it delivers 0.73 times as many messages per second. Version 0.2.0
  is faster there than 0.1.0, except with values of 1 MB. Rust stays well ahead with large values, which it can
  send again without a copy. The [README](https://github.com/microrti/microrti-cpp#speed) gives the figures.

## Other C++ clients

The `microrti` server speaks only the standard Federate Protocol, so other C++ clients of that protocol can
join too. The open-source [Pitch FedProClient](https://github.com/Pitch-Technologies/FedProClient) (Apache
License 2.0), a client that MicroRTI did not write, implements the same `rti1516_2025` API. Its C++ library
is built from source with protobuf 3.21, and in v2.1.1 it implements plain TCP only. The repository's
[C++ interoperability harness](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro-cpp/README.md)
builds it and runs scripted scenarios with it against `microrti`, in a GitHub workflow. It takes the RTI
address as `host:port`, without `tcp://`. [Coming from HLA Evolved](/docs/start/from-hla-evolved/) uses its
HLA Evolved variant.

## Next steps

* [Federate clients](/docs/clients/): how the other clients compare.
* [An RTI inside your process](/docs/clients/embedded/): tests and simulations without a server.
* [Install and run the RTI](/docs/start/install/): the server your federates connect to.
* [The concepts of HLA, one by one](/docs/learn/concepts/): what federations, interactions and callbacks are.
* [Logical time, explained](/docs/learn/time/): for federates that advance a simulation clock together.
