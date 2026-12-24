---
title: "Java client"
linkTitle: "Java"
seoTitle: "HLA 4 Java client: hla.rti1516_2025 on Maven Central | MicroRTI"
weight: 30
description: "The MicroRTI Java client: the standard HLA 4 API hla.rti1516_2025 in one jar from Maven Central, with an RTI inside your process, for Java 11 or later."
---

# Java client

`org.microrti:microrti` is the Java client of MicroRTI for HLA 4 federates. It implements the standard
Java API of IEEE 1516.1-2025, package `hla.rti1516_2025`, on top of the MicroRTI Rust client, which it
calls through the Java Native Interface. A federate written against the standard API needs no change
other than its library. The client talks the Federate Protocol to any HLA 4 RTI and also contains
[an RTI inside your process](#an-rti-inside-your-process). The source, the issue tracker and the examples
are at [github.com/microrti/microrti-java](https://github.com/microrti/microrti-java), under the Apache
License 2.0.

## What the jar covers

| Part | Content |
| --- | --- |
| `RTIambassador` | every service of clauses 4 to 10, each with exactly the exceptions of its signature |
| `FederateAmbassador` | every callback, in the callback models `HLA_EVOKED` and `HLA_IMMEDIATE` |
| Logical time | `HLAinteger64Time` and `HLAfloat64Time`, found by `LogicalTimeFactoryFactory`, and [a federation's own implementation](#logical-times) through a factory of the federate |
| Encoding | the encoding helpers of `hla.rti1516_2025.encoding`, from `RtiFactory.getEncoderFactory()` |
| Transports | TCP, TLS 1.3, WebSocket and secure WebSocket to an RTI server, or `org.microrti.EmbeddedRti` |
| Dependencies | none at run time: the jar holds the standard API, the client and its native libraries |

`RtiFactoryFactory` finds the client under the name `MicroRTI`. The jar needs Java 11 or later.
MicroRTI, this client included, is not certified and has not been through a formal conformance test.

## Installation

The client is on [Maven Central](https://central.sonatype.com/artifact/org.microrti/microrti). With
Maven:

```xml
<dependency>
  <groupId>org.microrti</groupId>
  <artifactId>microrti</artifactId>
  <version>0.1.2</version>
</dependency>
```

With Gradle, `implementation("org.microrti:microrti:0.1.2")` in the Kotlin DSL, or
`implementation 'org.microrti:microrti:0.1.2'` in Groovy, with `mavenCentral()` among the repositories.

The same jar runs on eight platforms, with nothing to compile and no Rust:

| System | Processors | Needs |
| --- | --- | --- |
| Linux with glibc | x86-64, ARM64 | glibc 2.28 or later |
| Linux with musl (Alpine) | x86-64, ARM64 | musl 1.2 or later, and `libgcc` |
| macOS | Apple Silicon, Intel | macOS 11 (Apple Silicon), 10.12 (Intel) |
| Windows | x86-64, ARM64 | Windows 10 or later |

At the first use, the client copies the native library of the platform out of the jar into the
directory of temporary files and loads it. `-Dorg.microrti.native.directory=DIR` chooses another
directory, and `-Dorg.microrti.native.path=FILE` loads that library file instead of the one in the jar.
On Alpine Linux, install `libgcc` first (`apk add libgcc`); without it the error says which package is
missing.

## A first federation

`examples/hello/Hello.java` in the repository puts two federates in one federation execution, on an RTI
inside the process. One sends an interaction and the other receives it. Java 11 and later run a single
source file directly, so the jar and the file are all you need:

```sh
curl -fsSLO https://repo1.maven.org/maven2/org/microrti/microrti/0.1.2/microrti-0.1.2.jar
curl -fsSLO https://raw.githubusercontent.com/microrti/microrti-java/v0.1.2/examples/hello/Hello.java
java -cp microrti-0.1.2.jar Hello.java
```

```text
received: hello, federation
```

The program uses the standard API alone. Its main part:

```java
RtiFactory factory = RtiFactoryFactory.getRtiFactory("MicroRTI");
RtiConfiguration embedded = RtiConfiguration.createConfiguration().withRtiAddress("embedded:");
RTIambassador speaker = factory.getRtiAmbassador();
RTIambassador listener = factory.getRtiAmbassador();
Listener heard = new Listener();
speaker.connect(new NullFederateAmbassador(), CallbackModel.HLA_EVOKED, embedded);
listener.connect(heard, CallbackModel.HLA_EVOKED, embedded);

speaker.createFederationExecution("Hello", fom.toString());
speaker.joinFederationExecution("speaker", "example", "Hello");
listener.joinFederationExecution("listener", "example", "Hello");

InteractionClassHandle greeting = speaker.getInteractionClassHandle("Greeting");
ParameterHandle text = speaker.getParameterHandle(greeting, "Text");
heard.text = text;
speaker.publishInteractionClass(greeting);
listener.subscribeInteractionClass(greeting);

ParameterHandleValueMap values = speaker.getParameterHandleValueMapFactory().create(1);
values.put(text, "hello, federation".getBytes(StandardCharsets.UTF_8));
speaker.sendInteraction(greeting, values, new byte[0]);

// With the callback model HLA_EVOKED, callbacks are delivered here, on this thread.
while (!heard.greeted) {
   listener.evokeCallback(1.0);
}
```

`fom` is the path of a FOM module that the program writes to a temporary file first, and `Listener` is
a `NullFederateAmbassador` whose `receiveInteraction` prints the text. At the end, both federates resign,
the listener destroys the federation execution, and both disconnect. The RTI address `embedded:` names
an RTI inside the process; give a server's address instead and nothing else changes.

## Connect to an RTI server

The RTI address of the `RtiConfiguration` given to Connect selects the RTI:

| RTI address | RTI |
| --- | --- |
| `tcp://host[:port]`, or a bare `host[:port]` | an RTI server over TCP, port 15164 by default |
| `tls://host[:port]` | the same over TLS 1.3, port 15165 by default |
| `ws://host[:port][/path]`, `wss://host[:port][/path]` | the same over WebSocket and secure WebSocket |
| `embedded:` | the RTI inside this process, created the first time it is named |
| a scheme given to `EmbeddedRti.register` | that RTI inside the process |

Connect without a configuration reaches `tcp://localhost:15164`. The repository's chat example,
`examples/chat/Chat.java`, uses the FOM module of the other MicroRTI chat examples and shares a room with
them. Here it joined a room over WebSocket, where Rust, Python and C++ federates already were (the whole
run is in [Federate clients](/docs/clients/#several-languages-in-one-federation)):

```sh
curl -fsSLO https://raw.githubusercontent.com/microrti/microrti-java/v0.1.2/examples/chat/Chat.java
curl -fsSLO https://raw.githubusercontent.com/microrti/microrti-java/v0.1.2/examples/chat/Chat.xml
java -cp microrti-0.1.2.jar Chat.java --name java --rti ws://127.0.0.1:53005 --fom Chat.xml
```

```text
* java joined Chat at ws://127.0.0.1:53005; type a line to say it, end the input to leave
* rust joined
* python joined
<cpp> hello from C++
<python> hello from Python
<rust> hello from Rust
* python left
* left Chat
```

### Settings, TLS and passwords

The additional settings of the configuration take one `KEY=VALUE` per line, with the keys of the Rust
client: `FED_INT_HEART`, `FED_TIMEOUT_HEART`, `FED_TIMEOUT_RECONNECT`, `FED_INT_RECONNECT`,
`FED_TIMEOUT_CONNECT`, `TLS_TRUST_ANCHORS` and `TLS_SERVER_NAME`
([what they mean](/docs/clients/python/#settings-and-credentials)). The password of an RTI started with
`--authorization true` goes in `HLAplainTextPassword` credentials:

```java
RtiConfiguration configuration = RtiConfiguration.createConfiguration()
      .withRtiAddress("tls://rti.example.org:15165")
      .withAdditionalSettings("TLS_TRUST_ANCHORS=ca.pem");
ConfigurationResult result = rti.connect(federate, CallbackModel.HLA_EVOKED, configuration,
      new HLAplainTextPassword("lunch is ready"));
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

Each of these was provoked against a local `microrti`. The exception comes out of `connect`:

| Exception | Cause |
| --- | --- |
| `ConnectionFailed: cannot reach the RTI: tcp://127.0.0.1:1: transport error: cannot connect to tcp://127.0.0.1:1: Connection refused (os error 61)` | Nothing listens at that address. The end of the message comes from the operating system (macOS here). |
| `ConnectionFailed: cannot reach the RTI: tcp://127.0.0.1:52275: transport error: connection closed by the RTI during session start` | The transport does not match the listener: here a `tcp://` address on a `ws://` port. |
| `ConnectionFailed: ... TLS handshake with tls://localhost:52274 failed: invalid peer certificate: UnknownIssuer` | The certificate of the RTI does not chain to the trust anchors given. |
| `ConnectionFailed: cannot reach the RTI: additional settings, line 1: TLS_TRUST_ANCHOR: unknown setting ...` | A `TLS_` setting the client cannot use, over `tls://` or `wss://` without trust anchors. |
| `Unauthorized: wrong password` | The RTI requires another password. `this RTI requires credentials` when none was given. |

## Callbacks

With `HLA_EVOKED`, callbacks run on the thread that calls `evokeCallback` or `evokeMultipleCallbacks`
(10.57, 10.58), and only then. With `HLA_IMMEDIATE`, they run as they arrive, on a daemon thread of the
ambassador, one for each connection. In both models:

* The callbacks of one federate never run concurrently. Since version 0.1.2, those of several connections
  given the same federate ambassador take turns too; do not wait in one of them for another.
* A callback may call any service except the six of 12.8 (Connect, Disconnect, Join and Resign
  Federation Execution, and the two Evoke services), which throw `CallNotAllowedFromWithinCallback`.
* An exception thrown by a callback does not stop the delivery. The client reports it to the RTI as
  `FederateInternalError` and logs it through the `System.Logger` named `org.microrti`.

## Logical times

`HLAinteger64Time` and `HLAfloat64Time` come with the client, with their intervals and factories, and
`LogicalTimeFactoryFactory` finds them by name. A federation execution of one of these two always gets the
client's factory, whatever else the class path registers under that name. The `microrti` server creates
federation executions of these two only.

The standard also lets a federation bring a logical time implementation of its own (4.1.5), and another
RTI may create a federation execution with one. Since version 0.1.1 the client joins it when the class path has a
`LogicalTimeFactory` of that name, registered as a service in
`META-INF/services/hla.rti1516_2025.time.LogicalTimeFactory` of the federate's jar. Join looks it up with
the context class loader of the thread that joins, once per name and ambassador. The times the federate
gives are sent as that factory encodes them, and the times of the callbacks are decoded with it. A value of
`HLAinteger64Time` or `HLAfloat64Time` is not a time of such a federation execution: it is sent as no
time, and the RTI refuses it. Without a factory of that name, Join resigns at once and throws
`CouldNotCreateLogicalTimeFactory`, with the failure of the lookup, if there was one, as its cause.

This rests on `join_raw` of the [Rust client](/docs/clients/rust/#other-logical-time-implementations). The
tests play the RTI that uses such an implementation; no RTI of another origin has been tried.

## An RTI inside your process

`org.microrti.EmbeddedRti` is an RTI inside the Java process. A federate written against the standard API
alone reaches the shared one with the RTI address `embedded:`, as `Hello.java` does. To choose its
settings, make one yourself:

```java
try (EmbeddedRti rti = EmbeddedRti.builder().password("open sesame").build()) {
   RTIambassador ambassador = rti.ambassador();
   ambassador.connect(federateAmbassador, CallbackModel.HLA_IMMEDIATE,
         new HLAplainTextPassword("open sesame"));
   // ...
}
```

The builder also takes `tickPeriod`, the period of the RTI's work driven by the wall clock.
`register("lab")` makes the RTI reachable at the address `lab:` for the ambassadors of the `MicroRTI`
factory, until `unregister("lab")`. `setFomUrlPolicy` with `FomUrlPolicy.refused()` or
`FomUrlPolicy.directory(path)` restricts the FOM modules it reads by URL, as `fom_urls` and
`fom_url_directory` do for the server ([FOM modules named by URL](/docs/server/fom-urls/)), and
`setFomUrlTimeout` limits the time they take.
The RTI ends once it is closed and no ambassador and no scheme uses it any more.
[An RTI inside your process](/docs/clients/embedded/) says what differs from a server.

## FOM modules

Create and Join Federation Execution take the FOM modules as strings. A file path, a `file:` URI or a
`jar:` URL (a resource of the class path) names a file of the federate: the client reads it and sends its
content, which every RTI accepts, and a ZIP archive goes as a compressed module. A missing file throws
`CouldNotOpenFOM: Chat.xml: java.nio.file.NoSuchFileException: Chat.xml`. An `http:` or `https:` URL goes
to the RTI as it is, for the RTI to read.

## When the virtual machine stops

When the virtual machine stops, at the end of `main` or with `System.exit` or Ctrl-C, the client closes
the connections still open. The RTI then resigns each federate still joined with its Automatic Resign
Directive (4.1.6) at once, where it would otherwise keep the session for a reconnection. Before it
closes them, the client waits up to 2 seconds for the connections to end, so a shutdown hook of your own
can still resign with the action it chooses and disconnect. A program that ends with a connection still
open therefore takes 2 seconds longer to exit: 2.6 s instead of 0.6 s with `exit.grace` set to 0, in a
test.

| Property | Effect |
| --- | --- |
| `-Dorg.microrti.exit.grace=MILLISECONDS` | how long to wait for the connections to end; 2000 by default |
| `-Dorg.microrti.exit.close=false` | no shutdown hook at all, read when the first ambassador is made |

A process that is killed runs no hook: the RTI keeps its sessions until they time out. Every ambassador is
also an `org.microrti.MicroRtiAmbassador`, with two methods outside the standard: `close()` ends the
connection without Disconnect, whatever the state of the federate, and `isConnected()` tells whether
there is one. An ambassador that is no longer reachable is closed, except while it is connected in
`HLA_IMMEDIATE`: keep a reference to it for as long as its federate must stay joined.

## What has been tested

* The test suite of the repository, more than 600 tests, covers the services of clauses 4 to 10 and the
  Management Object Model on the RTI inside the process, and connects to a `microrti` server over the
  four transports.
* On every push and pull request, continuous integration runs it on Linux, macOS and Windows, each on
  x86-64 and ARM64, with Java 11 and Java 25, against the `microrti` server of a MicroRTI release. On
  Linux, the jar it has just built also runs the interoperability scenario below.
* A release builds each native library on its own platform. Before the jar is sent, the test suite passes
  on each of the eight libraries taken out of it, on its own platform (the two for musl in Alpine Linux
  containers), all but the 13 tests that need a `microrti` server, which continuous integration runs.
  `Hello.java` then runs with the jar and a JDK alone on each system, on AlmaLinux 8 (glibc 2.28) and on
  Alpine Linux.
* The interoperability scenario of the MicroRTI repository, a federate written against the standard Java
  API, passes with this client: 99 steps with one federate and 247 with two, over TCP, TLS, WebSocket and
  secure WebSocket, and with the certificate of the server checked against a trust anchor. A weekly
  workflow of the MicroRTI repository runs it with the latest release of the client
  ([interop/pitch-fedpro](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro/README.md#microrti-for-java)).
* A Java federate shared a chat room with Rust, Python and C++ federates
  ([several languages in one federation](/docs/clients/#several-languages-in-one-federation)).
* No run of this client against another RTI is recorded.

## Limits

* A federation execution whose logical time implementation is neither `HLAinteger64Time` nor
  `HLAfloat64Time` needs a factory of that implementation on the class path
  ([logical times](#logical-times)); without one, Join throws `CouldNotCreateLogicalTimeFactory`.
* A thread waiting in Evoke Callback is not woken by `Thread.interrupt()`: give the wait a bound. Two
  threads that evoke the callbacks of one ambassador take turns, but in version 0.1.2 one that evokes in a
  loop can keep the other waiting: evoke each ambassador from one thread.
* A service waits for the answer of the RTI without a time limit of its own.
* Authorisation is the RTI's: the client presents credentials and has no `Authorizer` of its own.
* The project follows Semantic Versioning: until 1.0, a minor release may break the classes of
  `org.microrti`, which are not part of the standard API. The
  [changelog](https://github.com/microrti/microrti-java/blob/main/CHANGELOG.md) lists every change.

The [README of the repository](https://github.com/microrti/microrti-java#what-the-standard-leaves-to-the-library)
says how the client settles what the standard leaves to the library: null arguments, conveyed regions,
logical time arithmetic and the encoding helpers.

## Other Java clients

The `microrti` server speaks only the standard Federate Protocol, so other Java clients of that protocol
can join too. The open-source [Pitch FedProClient](https://github.com/Pitch-Technologies/FedProClient)
(Apache License 2.0), a client that MicroRTI did not write, implements the same `hla.rti1516_2025` API.
Version 2.1.0 is on Maven Central as `se.pitch.oss.fedpro:fedpro-client`. The repository's
[Java interoperability harness](https://github.com/microrti/microrti/blob/main/interop/pitch-fedpro/README.md)
runs scripted scenarios with its v2.1.1 against `microrti` over the four transports, in a GitHub workflow.
It takes the RTI address as `host:port` and chooses the transport with a setting of its own; see its
documentation. [Coming from HLA Evolved](/docs/start/from-hla-evolved/) uses its HLA Evolved variant.

## Next steps

* [Federate clients](/docs/clients/): how the other clients compare.
* [An RTI inside your process](/docs/clients/embedded/): tests and simulations without a server.
* [Install and run the RTI](/docs/start/install/): the server your federates connect to.
* [Logical time, explained](/docs/learn/time/): for federates that advance a simulation clock together.
