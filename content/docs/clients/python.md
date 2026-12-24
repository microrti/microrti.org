---
title: "Python client"
linkTitle: "Python"
seoTitle: "HLA 4 Python client: pip install microrti | MicroRTI"
weight: 20
description: "Reference for microrti, the Python package for HLA 4 federates (pip install microrti): connecting to an RTI, callbacks, data encoding, exceptions, examples."
---

# Python client

`microrti` is the Python client for HLA 4 federates: the federate interface of IEEE 1516.1-2025 and the
data encoding of IEEE 1516.2-2025, in a package on PyPI. It is a thin layer, built with PyO3, over the
MicroRTI Rust client. It talks the Federate Protocol to any HLA 4 RTI and also contains
[an RTI inside your process](/docs/clients/embedded/). The source, the issue tracker and the examples are at
[github.com/microrti/microrti-python](https://github.com/microrti/microrti-python), under the Apache
License 2.0.

If you have not used it yet, [Your first federate in Python](/docs/start/first-federate-python/) walks
through installation and two working federates. This page is the reference that follows it;
[The concepts of HLA, one by one](/docs/learn/concepts/) explains the terms it uses.

## What the package covers

| Part | Content |
| --- | --- |
| `RtiAmbassador` | every federate-initiated service of clauses 4 to 10 as a blocking method: the 178 Federate Protocol request messages, plus Evoke Callback, Evoke Multiple Callbacks, Enable Callbacks and Disable Callbacks |
| `FederateAmbassador` | one method per callback, 62 in all, each doing nothing until you override it |
| `microrti.callbacks` | the same 62 callbacks as frozen dataclasses, for code that prefers `match` |
| Transports | TCP, TLS 1.3, WebSocket and secure WebSocket to an RTI server, or `EmbeddedRti`, an RTI inside your process |
| Callback models | `EVOKED` and `IMMEDIATE`, with the interpreter lock released while a service waits |
| Logical time | `HLAinteger64Time` and `HLAfloat64Time` with their intervals, the two representations the standard defines; the times of any other one as `bytes`, with `join_raw` |
| `microrti.encoding` | encoding and decoding of the data types of the standard MIM and of your FOM modules |
| Errors | one Python class per exception of the standard (100 of them), all under `microrti.RtiError` |
| Typing | type stubs for the whole API and a `py.typed` marker |

MicroRTI, this package included, is not certified and has not been through a formal conformance test.

## Installation

Install [`microrti` from PyPI](https://pypi.org/project/microrti/).

```sh
python -m pip install microrti
```

The package requires CPython 3.11 or later. pip selects a wheel on Linux (x86-64 and ARM64, glibc 2.28
or later or musl 1.2 or later), macOS (Apple Silicon and Intel) and Windows (x86-64 and ARM64). The wheels use the stable ABI of CPython 3.11
and include the network client and `EmbeddedRti`. Installing a wheel requires no Rust toolchain, and
`EmbeddedRti` runs without a separate RTI server.

Each wheel is built on a machine of its platform; the Linux wheels are built inside the PyPA image of
theirs. Every wheel then runs the examples `two_federates.py` and `time_management.py` and the test
suite, with CPython 3.11 and the newest CPython at hand. On Linux every test runs, the network tests
against the `microrti` server of the MicroRTI release the package is built on. On macOS and Windows the
16 tests that need that server, the `chat` federate or the sources of MicroRTI are skipped, and on Windows
2 more that need POSIX signals; continuous integration runs the tests with a server
([What has been tested](#what-has-been-tested)).

On other systems, pip builds the native extension from the source distribution and requires
[Rust](https://rustup.rs/) 1.88 or later.

The [v0.7.1 release on GitHub](https://github.com/microrti/microrti-python/releases/tag/v0.7.1)
provides the same files and their [SHA-256 checksums](https://github.com/microrti/microrti-python/releases/download/v0.7.1/SHA256SUMS).
Version 0.7.1 is built on MicroRTI 0.8.1: its `EmbeddedRti` is the RTI of that version, and its network
client the Rust client of that version. Version 0.6.0 added `is_joined()`, `is_within_callback()`,
`EmbeddedRti.unregister()` and `EmbeddedRti.registered_schemes()` to the API of 0.5.0.

| System | GitHub download |
| --- | --- |
| Linux, glibc 2.28 or later, x86-64 | [`microrti-0.7.1-cp311-abi3-manylinux_2_28_x86_64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-manylinux_2_28_x86_64.whl) |
| Linux, glibc 2.28 or later, ARM64 | [`microrti-0.7.1-cp311-abi3-manylinux_2_28_aarch64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-manylinux_2_28_aarch64.whl) |
| Linux, musl 1.2 or later (Alpine), x86-64 | [`microrti-0.7.1-cp311-abi3-musllinux_1_2_x86_64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-musllinux_1_2_x86_64.whl) |
| Linux, musl 1.2 or later (Alpine), ARM64 | [`microrti-0.7.1-cp311-abi3-musllinux_1_2_aarch64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-musllinux_1_2_aarch64.whl) |
| macOS 11 or later, Apple Silicon | [`microrti-0.7.1-cp311-abi3-macosx_11_0_arm64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-macosx_11_0_arm64.whl) |
| macOS 10.12 or later, Intel | [`microrti-0.7.1-cp311-abi3-macosx_10_12_x86_64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-macosx_10_12_x86_64.whl) |
| Windows, x86-64 | [`microrti-0.7.1-cp311-abi3-win_amd64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-win_amd64.whl) |
| Windows, ARM64 | [`microrti-0.7.1-cp311-abi3-win_arm64.whl`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1-cp311-abi3-win_arm64.whl) |
| Source distribution, with Rust 1.88 or later | [`microrti-0.7.1.tar.gz`](https://github.com/microrti/microrti-python/releases/download/v0.7.1/microrti-0.7.1.tar.gz) |

Pass a downloaded file to `python -m pip install` to install it directly. To reuse a source build,
run `python -m pip wheel <archive or URL> -w dist` and install the resulting wheel on compatible
machines.

## Connect to an RTI

`RtiAmbassador()` reaches an RTI over the Federate Protocol (12.13). The RTI address you give to
Connect picks the transport:

| Address | Transport | Default port |
| --- | --- | --- |
| `tcp://host[:port]`, or a bare `host[:port]` | TCP | 15164 |
| `tls://host[:port]` | TLS 1.3 | 15165 |
| `ws://host[:port][/path]` | WebSocket | 80 |
| `wss://host[:port][/path]` | secure WebSocket | 443 |

The simplest form passes the address as a string:

```python
from microrti import CallbackModel, RtiAmbassador

rti = RtiAmbassador()
rti.connect_with_configuration(my_federate_ambassador, CallbackModel.EVOKED, "tcp://rti.example.org:15164")
```

The `listener.py` and `talker.py` federates of the tutorial ran unchanged over TCP and then over the
three other transports of one `microrti` server (`--listen tls://127.0.0.1:0 --listen ws://127.0.0.1:0
--listen wss://127.0.0.1:0 --tls-self-signed`); only the address changed.

### Settings and credentials

`RtiConfiguration` carries the address and the additional settings, one `KEY=VALUE` per line.
`Credentials.plain_text_password` gives the `HLAplainTextPassword` credentials of 12.6, for an RTI
started with `--authorization true`:

```python
from microrti import CallbackModel, Credentials, RtiAmbassador, RtiConfiguration

configuration = RtiConfiguration(
    "tls://rti.example.org",
    additional_settings="TLS_TRUST_ANCHORS=ca.pem\nFED_TIMEOUT_RECONNECT=30",
)
rti = RtiAmbassador()
rti.connect(my_federate_ambassador, CallbackModel.IMMEDIATE, configuration,
            Credentials.plain_text_password("sesame"))
```

The client reads the keys that start with `FED_` or `TLS_`. They are the keys of the Rust client;
times are in seconds. The first three are the federate settings of Table 32 in IEEE 1516.1-2025;
`FED_INT_RECONNECT` and `FED_TIMEOUT_CONNECT` are settings of MicroRTI, not of the standard.

| Key | Meaning | Default |
| --- | --- | --- |
| `FED_INT_HEART` | idle time after which the client sends a heartbeat | 60 |
| `FED_TIMEOUT_HEART` | silence of the RTI after which the connection is given up and resumed | 180 |
| `FED_TIMEOUT_RECONNECT` | time after which resuming stops and the connection is lost | 600 |
| `FED_INT_RECONNECT` | pause between two reconnection attempts (MicroRTI setting, not in the standard) | 1 |
| `FED_TIMEOUT_CONNECT` | limit on one connection attempt and on the start of the session (MicroRTI setting) | 10 |
| `TLS_TRUST_ANCHORS` | PEM file with the certificates the RTI certificate must chain to | none |
| `TLS_SERVER_NAME` | name the RTI certificate must match, when it is not the host of the address | the host |

Without `TLS_TRUST_ANCHORS`, TLS encrypts the connection but does not check who the RTI is. With it,
a server whose certificate does not chain to those anchors is refused:

```text
ConnectionFailed: cannot reach the RTI: tls://localhost:52951: transport error: TLS handshake with tls://localhost:52951 failed: invalid peer certificate: UnknownIssuer
```

The whole text of the settings also travels to the RTI in the Connect request. Connect returns a
`ConfigurationResult`: the answer of the RTI, completed with what the client itself did with the
configuration (4.2). With `FED_INT_HEART=5` and `color=blue` over TCP, against a `microrti` server:

```text
ConfigurationResult(configuration_used=False, address_used=True, additional_settings_result_code=<AdditionalSettingsResultCode.SETTINGS_APPLIED: 2>, message='applied on the federate side: FED_INT_HEART; additional settings ignored by the RTI: color')
```

`address_used` is `True` because the client reached the RTI at the address given. The client applied
`FED_INT_HEART`, hence `SETTINGS_APPLIED`; the server uses none of the `FED_` and `TLS_` keys and names
the other keys it ignores.

A misspelt key, or a value the client cannot read, does not stop Connect: the connection is made without
that line, the code is `SETTINGS_FAILED_TO_PARSE`, and `message` gives the line and the reason. With
`FED_TIMEOUT_CONECT=5`:

```text
not usable on the federate side: line 1: FED_TIMEOUT_CONECT: unknown setting (known: FED_INT_HEART, FED_TIMEOUT_HEART, FED_TIMEOUT_RECONNECT, FED_INT_RECONNECT, FED_TIMEOUT_CONNECT, TLS_TRUST_ANCHORS, TLS_SERVER_NAME)
```

Check the result when you pass settings: the client raises nothing for a line it drops. Over `tls://`
and `wss://`, when no trust anchors are in effect, a `TLS_` line the client cannot use is different,
because it may be the trust anchors written wrong, and connecting without them would skip the check of the
RTI certificate. Connect fails instead, a deliberate departure of MicroRTI from 4.2; so does any other
line that names trust anchors ([the rule in full](/docs/clients/rust/#connection-settings)). With
`TLS_TRUST_ANCHOR=ca.pem`, the key misspelt:

```text
ConnectionFailed: cannot reach the RTI: additional settings, line 1: TLS_TRUST_ANCHOR: unknown setting (known: FED_INT_HEART, FED_TIMEOUT_HEART, FED_TIMEOUT_RECONNECT, FED_INT_RECONNECT, FED_TIMEOUT_CONNECT, TLS_TRUST_ANCHORS, TLS_SERVER_NAME): over TLS such a line may be the trust anchors written wrong, and the RTI certificate cannot be validated as asked; no connection is made
```

Against a server that requires a password, a wrong one raises `Unauthorized` with the detail
`wrong password`, and no credentials at all gives `this RTI requires credentials`. The password travels
in the clear inside the connection, so use `tls://` or `wss://`. Setting up the server side is in
[TLS and authorisation](/docs/server/security/).

### When the connection breaks

When the connection breaks, the session layer of the Federate Protocol reconnects and
[resumes the session](/docs/learn/federate-protocol/#resume-after-a-broken-connection) without the federate
noticing. When that has not worked within `FED_TIMEOUT_RECONNECT`, the
federate ambassador receives `connection_lost` and services raise `NotConnected`. With
`FED_TIMEOUT_RECONNECT=2` and the server killed, this is what a federate saw:

```text
connection_lost after 2.0 s: timeout: the session could not be resumed within FED_TIMEOUT_RECONNECT (2s)
is_connected False
NotConnected | not connected to an RTI
```

### Closing, and a time limit on services

`rti.close()` ends the connection without Disconnect, whatever state the federate is in: if it is still
joined, the RTI resigns it with its automatic resign directive, as it does for a lost federate (4.1.6).
`close` never fails, does nothing when the ambassador is not connected, and may be called inside a
callback, where Disconnect may not. A `with` block calls it at its end, also when an exception leaves
the block:

```python
with RtiAmbassador() as alice:
    alice.connect_with_configuration(None, CallbackModel.EVOKED, address)
    alice.create_federation_execution("Greetings", FOM)
    alice.join_federation_execution_with_name("alice", "greeter", "Greetings")
print("connected after the block:", alice.is_connected())
```

```text
connected after the block: False
```

The server logged `federate lost ... federate=alice` for it. A federate that resigns and disconnects
itself needs none of this.

By default a service waits for the RTI as long as the connection lasts. `rti.with_call_timeout(seconds)`
returns another handle to the same ambassador whose services give up after that long, with an
`RTIinternalError` that `microrti.is_call_timeout(error)` recognises; `call_timeout()` reads the limit
(`None` for none). Here the module of Create Federation Execution was named by an `http:` URL whose
server never answered:

```python
bounded = rti.with_call_timeout(1.0)
try:
    bounded.create_federation_execution("Slow", FomModule.url(slow_url))
except microrti.RTIinternalError as error:
    print(microrti.is_call_timeout(error), "|", error)
```

```text
True | no response from the RTI within the call timeout of 1s to CreateFederationExecutionRequest; the RTI may still carry it out, its response will be ignored
```

The RTI may still carry out a service that was given up, so do not simply call it again.
`evoke_callback_counted(seconds)` and `evoke_multiple_callbacks_counted(minimum, maximum)` are Evoke
Callback and Evoke Multiple Callbacks returning an `EvokeOutcome`, with the number of callbacks
delivered: `EvokeOutcome(delivered=0, pending=False)` for an idle federate. `is_joined()` tells whether the
federate is joined to a federation execution: from a successful Join Federation Execution until it resigns,
the RTI resigns it, or the connection ends. `close`, the time limit, the counted evocations, `is_joined()`
and `is_within_callback()` (see [callbacks](#callback-models-and-the-interpreter-lock)) are extensions of
MicroRTI, not services of the standard.

### An RTI inside your process

`EmbeddedRti()` is an RTI in your Python process, and `embedded.ambassador()` gives an RTI ambassador
connected to it by function calls. Any number of ambassadors can share it, from one thread or
many. The constructor takes two keyword arguments: `password`, to require
`Credentials.plain_text_password(password)` at Connect, and `tick_period`, the period in seconds of the
RTI's work driven by the wall clock.

`embedded.register("embedded")` makes it reachable by a plain `RtiAmbassador()` at the address
`embedded:`, so a federate that takes its RTI address from the command line runs against it in a test
and against a server otherwise. `embedded.unregister("embedded")` removes that registration, and
`embedded.registered_schemes()` lists the schemes that still lead to the RTI.
`embedded.set_fom_url_policy()` and `embedded.set_fom_url_reader()` restrict the FOM modules it reads by
URL.
[An RTI inside your process](/docs/clients/embedded/) covers these for every client.

## Callbacks

Connect takes the receiver of the callbacks as its first argument, in one of three forms:

* an instance of a `FederateAmbassador` subclass, whose methods are called;
* any callable taking one argument, which receives each callback as a value from `microrti.callbacks`;
* `None`, for a federate that ignores callbacks.

A callable fits well with a queue and `match`. This runs as it is:

```python
import queue

from microrti import CallbackModel, EmbeddedRti, callbacks

events = queue.Queue()
rti = EmbeddedRti().ambassador()
rti.connect(events.put, CallbackModel.IMMEDIATE)  # callbacks arrive on a thread of the ambassador
rti.list_federation_executions()

match events.get(timeout=10):
    case callbacks.ReportFederationExecutions(report=report):
        print(f"{len(report)} federation executions")
    case other:
        print(f"unexpected: {other}")
rti.disconnect()
```

```text
0 federation executions
```

### Callback models and the interpreter lock

| Model | Where callbacks run |
| --- | --- |
| `CallbackModel.EVOKED` | on the thread that calls `evoke_callback(seconds)` (10.57) or `evoke_multiple_callbacks(minimum, maximum)` (10.58), and only then |
| `CallbackModel.IMMEDIATE` | as they arrive, on a thread owned by the RTI ambassador, alongside your own code: protect what they share |

In both models:

* The callbacks of one federate never run concurrently, and they arrive in the order the RTI sent them.
* Every service releases the interpreter lock while it waits for the RTI, so other Python threads keep
  running, and several threads may use one RTI ambassador.
* A callback may call any service except Connect, Disconnect, Join Federation Execution, Resign
  Federation Execution, Evoke Callback and Evoke Multiple Callbacks, which raise
  `CallNotAllowedFromWithinCallback` (see 12.8). For example:
  `CallNotAllowedFromWithinCallback: Resign Federation Execution cannot be invoked from within a callback`.
  `rti.is_within_callback()` is true on a thread that is running a callback of `rti`, `connection_lost`
  included, and false anywhere else.
* An exception raised in a callback does not stop delivery and does not come out of `evoke_callback`.
  It is logged with its traceback on the logger `microrti` (for example `the callback
  ReceiveInteraction failed`) and reported to the RTI as a failed callback (`FederateInternalError`).
  `KeyboardInterrupt` and `SystemExit` are logged the same way but, in the `EVOKED` model, the evoke
  call raises them again, so `sys.exit()` in a callback does end the program.
* Ctrl-C interrupts a waiting `evoke_callback` or `evoke_multiple_callbacks`. In nine tries on a busy
  machine, `evoke_callback(30.0)` raised `KeyboardInterrupt` at most 0.21 s after the signal, and within
  0.08 s in seven of them.

## The FederateAmbassador class

Subclass `FederateAmbassador` and override the callbacks you need; the others do nothing. Method and
argument names are those of the Rust client, which are the names of the standard in snake case:
`discover_object_instance`, `reflect_attribute_values`, `receive_interaction`,
`time_advance_grant`, `connection_lost` and so on. Each docstring names the callback and its clause
(`Receive Interaction callback (6.13)`).

```python
import microrti
from microrti import FederateAmbassador
from microrti.encoding import decode


class Listener(FederateAmbassador):
    def __init__(self) -> None:
        self.names: dict[microrti.ObjectInstanceHandle, str] = {}

    def discover_object_instance(self, object_instance, object_class, object_instance_name,
                                 producing_federate) -> None:
        print(f"listener: discovered the object instance {object_instance_name}")

    def reflect_attribute_values(self, object_instance, attribute_values, user_supplied_tag,
                                 transportation_type, producing_federate, sent_regions) -> None:
        for value in attribute_values.values():
            self.names[object_instance] = decode("HLAunicodeString", value)
```

All callbacks go through one method, `handle_callback(callback)`, which by default calls the method
for that callback. Override `handle_callback` instead if you want the values of `microrti.callbacks`
inside a subclass.

## Services, arguments and results

A service is a method of `RtiAmbassador` named after its Federate Protocol message, in snake case:
`update_attribute_values_with_time`, `query_galt`, `join_federation_execution_with_name`. The
docstring names the service and its clause: the one of `time_advance_request` begins
`Time Advance Request service (8.8)`. Values cross the boundary as plain Python:

| HLA | Python |
| --- | --- |
| handles | `ObjectClassHandle`, `AttributeHandle` and the others: immutable, hashable and ordered; `bytes(handle)` is the encoded form |
| sets of handles | any iterable going in, a `set` coming out |
| attribute and parameter values | a `dict` from handle to `bytes` |
| user-supplied tag | `bytes`, which you may leave out when it is the last argument |
| logical time | `HLAinteger64Time`, `HLAfloat64Time` and their intervals; a plain `int` or `float` argument takes the representation of the joined federation execution; `bytes` after `join_raw`, when the federation execution uses another representation |
| enumerations | `enum.Enum` classes such as `ResignAction.DELETE_OBJECTS` or `OrderType.TIMESTAMP` |
| FOM modules | `FomModule.file(path)`, `.content(name, text)`, `.compressed(zip)`, `.url(url)`; a path alone means a file, read on the federate's machine and sent with its content. With `.url`, the RTI reads the module: the `microrti` server and `EmbeddedRti` read `file:`, `http:` and `https:` URLs by default and refuse a name without a scheme, such as `FomModule.url("Chat.xml")`, with `CouldNotOpenFOM` ([FOM modules named by URL](/docs/server/fom-urls/)) |
| results the RTI may not have | `None`, as from `query_galt` when there is no GALT |
| small records | named tuples, such as `JoinResult(federate_handle, logical_time_implementation_name, time_kind)` |

A federation execution created without a time representation uses `HLAfloat64Time`.
`create_federation_execution_with_time(name, fom, "HLAinteger64Time")` picks the other one; any other
name raises `CouldNotCreateLogicalTimeFactory` (`the RTI provides HLAfloat64Time and HLAinteger64Time`).

## Data encoding

The RTI carries attribute and parameter values as bytes. `microrti.encoding` converts them by the name
of the data type: `encode` and `decode` know the data types of the standard MIM, and `FomCodec` adds
those of your FOM modules.

```python
from microrti.encoding import decode, encode

print(encode("HLAinteger32BE", 42))
print(encode("HLAunicodeString", "hi"))
print(decode("HLAunicodeString", encode("HLAunicodeString", "été")))
print(decode("HLAboolean", b"\x00\x00\x00\x01"))
print(encode("HLAfloat64BE", 1.5))
```

```text
b'\x00\x00\x00*'
b'\x00\x00\x00\x02\x00h\x00i'
été
True
b'?\xf8\x00\x00\x00\x00\x00\x00'
```

For the data types of a FOM, build a codec from its modules (paths or `FomModule` values). Records
become `dict`s, arrays become `list`s, and enumerators carry a name and a number:

```python
from microrti import FomModule
from microrti.encoding import FomCodec

codec = FomCodec([FomModule.content("Types.xml", """<?xml version="1.0"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <dataTypes>
    <enumeratedDataTypes><enumeratedData><name>Color</name><representation>HLAinteger32BE</representation>
      <enumerator><name>Red</name><value>1</value></enumerator>
      <enumerator><name>Green</name><value>2</value></enumerator>
    </enumeratedData></enumeratedDataTypes>
    <fixedRecordDataTypes><fixedRecordData><name>Pixel</name><encoding>HLAfixedRecord</encoding>
      <field><name>X</name><dataType>HLAinteger16BE</dataType></field>
      <field><name>Y</name><dataType>HLAinteger16BE</dataType></field>
      <field><name>Color</name><dataType>Color</dataType></field>
    </fixedRecordData></fixedRecordDataTypes>
  </dataTypes>
</objectModel>""")])
encoded = codec.encode("Pixel", {"X": 3, "Y": 4, "Color": "Green"})
print(encoded)
print(codec.decode("Pixel", encoded))
```

```text
b'\x00\x03\x00\x04\x00\x00\x00\x02'
{'X': 3, 'Y': 4, 'Color': Enumerator(name='Green', value=2)}
```

`codec.attribute_data_type("Participant", "Name")` and `codec.parameter_data_type("Communication",
"Message")` return the data type the FOM declares (`HLAunicodeString` for the chat FOM of the
examples), so a generic federate can decode values it did not know in advance. The docstring of
`microrti.encoding` lists how each kind of data type maps to Python.

Errors are specific. A value that does not fit raises `CouldNotEncode` (`70000 is outside the range
-32768..=32767 of HLAinteger16BE`). Malformed bytes raise `CouldNotDecode` (`truncated input: 4
octet(s) needed at offset 0, 1 remaining`), and an unknown data type name raises `KeyError`.

## Errors and exceptions

Each exception of the standard is a class in the `microrti` module, a subclass of `microrti.RtiError`.
`str(error)` is the detail message, and the class attribute `exception_name` is the name in the
standard. Some you will meet early:

| Exception | Example detail |
| --- | --- |
| `ConnectionFailed` | `cannot reach the RTI: tcp://127.0.0.1:52956: transport error: cannot connect to tcp://127.0.0.1:52956: Connection refused (os error 61)` |
| `FederationExecutionAlreadyExists` | `a federation execution named 'Greetings' exists already` |
| `FederationExecutionDoesNotExist` | `there is no federation execution named 'NoSuchFederation'` |
| `FederateNameAlreadyInUse` | `the federate name 'alice' is in use by federate 1` |
| `NameNotFound` | `there is no interaction class named 'Greting'` |
| `InteractionClassNotPublished` | `the federate does not publish the interaction class HLAinteractionRoot.Greeting` |
| `FederatesCurrentlyJoined` | `federation execution 'Greetings' has joined federates: alice` |
| `CouldNotOpenFOM` | `nosuchfile.xml: No such file or directory (os error 2)` |

An argument of the wrong Python type is a `TypeError` that names the argument:
`argument 'interaction_class': expected InteractionClassHandle, got str`.

## Type stubs

The package ships stubs for the whole API (`_native.pyi`, generated with the service layer) and a
`py.typed` marker, so mypy and editors know every method, argument and return type. After
`pip install mypy` in the same environment, `mypy typed.py` on this file:

```python
import microrti
from microrti import CallbackModel, EmbeddedRti

rti = EmbeddedRti().ambassador()
rti.connect(None, CallbackModel.EVOKED)
result = rti.join_federation_execution_with_name("alice", "greeter", "Greetings")
reveal_type(result)
reveal_type(rti.get_interaction_class_handle("Greeting"))
rti.get_parameter_handle("Greeting", "Text")
```

gives:

```text
typed.py:7: note: Revealed type is "tuple[microrti._native.FederateHandle, str, microrti._types.TimeKind, fallback=microrti._types.JoinResult]"
typed.py:8: note: Revealed type is "microrti._native.InteractionClassHandle"
typed.py:9: error: Argument 1 to "get_parameter_handle" of "RtiAmbassador" has incompatible type "str"; expected "InteractionClassHandle"  [arg-type]
Found 1 error in 1 file (checked 1 source file)
```

## Examples in the repository

The `examples/` directory of the repository has three federates. All three use the FOM module
`examples/fom/Chat.xml`: an object class `Participant` with the attribute `Name`, and an interaction
class `Communication` with the parameters `Sender` and `Message`. Run them from a clone of the
repository (`git clone https://github.com/microrti/microrti-python.git`), with the package installed.

### two_federates.py

Two federates in one script, on an RTI inside your process. A publisher registers an object instance and updates
its `Name` attribute; a subscriber written as a `FederateAmbassador` subclass discovers the instance and
reflects the update.

```sh
python examples/two_federates.py
```

```text
listener: discovered the object instance HLAobject-1
listener: its name is Alice
done
```

### time_management.py

Time management (clause 8) with two federates on two threads, `IMMEDIATE` callbacks and an RTI inside your
process.
The time-regulating `clock` sends one timestamped interaction per step and advances its logical time by
one each time. The time-constrained `follower` asks for time 5 at once; the RTI delivers each `tick` in
timestamp order and grants the follower time 5 only when the clock's progress allows it.

```sh
python examples/time_management.py
```

```text
clock: granted 1
follower: at 1 received tick 1 (TIMESTAMP)
follower: at 2 received tick 2 (TIMESTAMP)
clock: granted 2
follower: at 3 received tick 3 (TIMESTAMP)
clock: granted 3
follower: at 4 received tick 4 (TIMESTAMP)
clock: granted 4
follower: at 5 received tick 5 (TIMESTAMP)
follower: granted 5
clock: granted 5
done
```

The lines of the two threads interleave differently from one run to the next; the follower's own lines
always come in this order. [Logical time, explained](/docs/learn/time/) covers the ideas behind it.

### chat.py

A chat room over the network: each line you type is sent as a `Communication` interaction, and each
participant registers a `Participant` object so that the others see who comes and goes. It needs a
server (`microrti --listen tcp://127.0.0.1:0`, then use the address it prints) and takes `--rti`,
`--name`, `--federation` (the room, `Chat` by default) and `--callback-model` (`immediate` by default,
or `evoked`). Ctrl-D leaves.

```sh
python examples/chat.py --name alice --rti tcp://127.0.0.1:52976
python examples/chat.py --name bob --rti tcp://127.0.0.1:52976     # in another terminal
```

Alice typed `hi bob`, bob answered, then bob pressed Ctrl-D. Alice's terminal:

```text
* alice joined Chat at tcp://127.0.0.1:52976; type a line to say it, end the input (Ctrl-D) to leave
* bob joined
<bob> hello alice, bob here
* bob left
* left Chat; the room is closed
```

Bob's terminal:

```text
* bob joined Chat at tcp://127.0.0.1:52976; type a line to say it, end the input (Ctrl-D) to leave
* alice joined
<alice> hi bob
* left Chat
```

`chat.py` uses the FOM and the conventions of the Rust `chat` example of the MicroRTI repository, so the
two share a room. With the Rust program as bob (in a clone of the MicroRTI repository,
`cargo run -p microrti-examples --bin chat -- --name bob --rti tcp://127.0.0.1:52976`), both
transcripts were the same as above, apart from the port of the server. They were the same again with two
Python participants started with `--callback-model evoked`.

## Relation to the Rust client

The package wraps the Rust crate `microrti-client` and lets it do the work: the Federate Protocol
session, reconnection, `EmbeddedRti` and the HLA encoding are Rust code shared with Rust federates.
The Python layer converts values, carries callbacks into Python and keeps the interpreter lock out of the
way. Names follow the Rust client on purpose, so the [Rust client](/docs/clients/rust/) documentation
and the docstrings describe the same services.

The network demonstrations on this page ran with version 0.7.0 of the package, installed from PyPI,
against the `microrti` server 0.8.0 of the GitHub release, over the standard Federate Protocol. They
include the connection settings and the errors above, the lost connection, the time limit on services,
the chat in which a Python and a Rust federate shared a room, the scripts of
[your first federate in Python](/docs/start/first-federate-python/) over all four transports, and the
TLS connection with a password of [TLS and authorisation](/docs/server/security/#python).

## What has been tested

* On every push to the main branch and every pull request, continuous integration runs the test suite
  on Ubuntu 24.04 with CPython 3.11, 3.12, 3.13, 3.14 and 3.15. It also runs ruff, and mypy on the
  package, the examples and the tests against the stubs.
* Those tests include network tests against the `microrti` server of MicroRTI 0.8.1, built from its
  repository. Python federates connect over every transport, with a password, and are told when the
  server goes away. A Python federate also shares a room with the Rust `chat` example.
* Each wheel of a release runs two examples and the test suite before it is published
  ([Installation](#installation)).
* No run of the Python client against another RTI is recorded.

## Limits

* Services block. There is no `asyncio` interface; call them from a worker thread, for example with
  `asyncio.to_thread`, if your program is built on asyncio.
* Ctrl-C interrupts the evoke calls, but not a service waiting for an RTI that has gone silent: that call
  ends when the connection is declared lost (see `FED_TIMEOUT_RECONNECT`).
* The package has classes for `HLAinteger64Time` and `HLAfloat64Time` only. A federation execution of another
  RTI may use a logical time of its own (4.1.5): since version 0.7.0, `join_raw` joins it, and its times are
  `bytes` that your code encodes and decodes
  ([README](https://github.com/microrti/microrti-python/blob/v0.7.1/README.md#other-logical-time-implementations)).
  This was tried against a test RTI only.
* Until version 1.0, a minor release may break the API. The
  [changelog](https://github.com/microrti/microrti-python/blob/main/CHANGELOG.md) marks such changes
  "Incompatible".
* The regions conveyed with a callback arrive as a `list` of `dict`, because a `dict` cannot be a member
  of a `set`.
* An ambassador still connected when the interpreter exits is not disconnected for you, and the RTI sees
  the connection drop. Call `resign_federation_execution` and `disconnect` before you exit, or use the
  ambassador in a `with` block, which closes it.

## Next steps

* [Your first federate in Python](/docs/start/first-federate-python/), if you have not written one yet.
* [An RTI inside your process](/docs/clients/embedded/): tests, scripts and notebooks in one process.
* [Logical time, explained](/docs/learn/time/), then `examples/time_management.py` of the repository.
* [TLS and authorisation](/docs/server/security/): the server side of the connection settings.
* [Federate clients](/docs/clients/): the clients for Rust, Java and C++.
