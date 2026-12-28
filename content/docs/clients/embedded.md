---
aliases: ["/docs/guides/embedded/"]
title: "An RTI inside your process"
seoTitle: "Embedded HLA RTI for Rust, Python, Java and C++ | MicroRTI"
weight: 50
description: "Run the MicroRTI HLA 4 RTI inside a Rust, Python, Java or C++ program, with no server and no network: for tests, notebooks, single-process simulations and demos."
---

# An RTI inside your process

An RTI inside your process is the MicroRTI engine, the HLA 4 RTI itself, run in your own program. The
Rust client `microrti-client` carries it with the cargo feature `embedded`, the Python package has it as
`EmbeddedRti`, the Java client as `org.microrti.EmbeddedRti` and the C++ client as
`microrti::EmbeddedRti`. Your program creates the RTI in its own
memory, and its federates connect to it with plain function calls. There is no `microrti` server to start
and no port to choose, and the Federate Protocol is not used. This page shows the four clients, and what
changes compared with a server.

## When to use it

An RTI inside your process fits when every federate runs in that process:

* tests, where each test can have an RTI of its own, with nothing to start or stop around it and no
  port to pick;
* notebooks and short Python scripts;
* simulations whose federates are threads or objects of one program, for instance run many times in a
  [Monte-Carlo campaign](/docs/learn/monte-carlo/);
* demos that must run from one binary. The repository's `restaurant demo` does this: it runs a waiter
  and a guest federate on an RTI inside its process unless you give it an RTI address with `--rti`.

Federates in other processes or on other machines need a server they can reach over the network. That is the `microrti` binary, or the same server started from your Rust
program (see [when other processes must reach it](#when-other-processes-must-reach-it)).

## Rust

Add the client with the feature:

```toml
[dependencies]
microrti-client = { version = "0.8", features = ["embedded"] }
```

This program creates an RTI, connects two federates to it in two different ways, and has one send an
interaction to the other. It was built against `microrti-client` 0.7.2:

```rust
use std::sync::mpsc;
use std::time::Duration;

use microrti_client::embedded::{EmbeddedRti, RtiConfig};
use microrti_client::{
    Callback, CallbackFn, CallbackModel, FomModule, NullFederateAmbassador, ParameterHandleValueMap,
    ResignAction, RtiAmbassador, RtiConfiguration, RtiResult, decode_hla_unicode_string,
    encode_hla_unicode_string,
};

const FOM: &str = r#"<?xml version="1.0"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <interactions><interactionClass><name>HLAinteractionRoot</name>
    <interactionClass><name>Greeting</name><sharing>PublishSubscribe</sharing>
      <transportation>HLAreliable</transportation><order>Receive</order>
      <parameter><name>Text</name><dataType>HLAunicodeString</dataType></parameter>
    </interactionClass>
  </interactionClass></interactions>
</objectModel>"#;

fn main() -> RtiResult<()> {
    // The RTI lives in this process, as long as a handle to it does.
    let embedded = EmbeddedRti::new(RtiConfig::default());

    // First federate: an ambassador made by the RTI itself.
    let speaker = embedded.ambassador();
    speaker.connect(NullFederateAmbassador, CallbackModel::Evoked)?;
    speaker.create_federation_execution("Hello", &FomModule::content("Hello.xml", FOM))?;
    speaker.join_federation_execution("speaker", "Hello")?;

    // Second federate: ordinary code that only knows an RTI address, here "embedded:".
    embedded.register("embedded");
    let (queue, callbacks) = mpsc::channel();
    let federate_ambassador = CallbackFn::new(move |callback: Callback| queue.send(callback).or(Ok(())));
    let listener = RtiAmbassador::new();
    let configuration = RtiConfiguration::new().with_rti_address("embedded:");
    listener.connect_with_configuration(federate_ambassador, CallbackModel::Evoked, &configuration)?;
    listener.join_federation_execution("listener", "Hello")?;

    let greeting = speaker.get_interaction_class_handle("Greeting")?;
    let text = speaker.get_parameter_handle(&greeting, "Text")?;
    speaker.publish_interaction_class(&greeting)?;
    listener.subscribe_interaction_class(&greeting)?;

    let values = ParameterHandleValueMap::from([(text.clone(), encode_hla_unicode_string("hello, world"))]);
    speaker.send_interaction(&greeting, &values, b"")?;

    // EVOKED: the callback runs here, when the listener asks for it.
    listener.evoke_callback(Duration::from_secs(1))?;
    for callback in callbacks.try_iter() {
        if let Callback::ReceiveInteraction { parameter_values, .. } = callback {
            let said = parameter_values.get(&text).and_then(|value| decode_hla_unicode_string(value).ok());
            println!("listener heard: {}", said.unwrap_or_default());
        }
    }

    for rti in [&speaker, &listener] {
        rti.resign_federation_execution(ResignAction::NoAction)?;
    }
    speaker.destroy_federation_execution("Hello")?;
    for rti in [&speaker, &listener] {
        rti.disconnect()?;
    }
    Ok(())
}
```

```sh
cargo run
```

```text
listener heard: hello, world
```

The program reaches the RTI in two ways:

* `embedded.ambassador()` returns an `RtiAmbassador` whose Connect always reaches this RTI, whatever RTI
  address it is given. Use it when the code that creates the federate also creates the RTI.
* `embedded.register("embedded")` makes this RTI the process-wide connector for the address scheme
  `embedded`. From then on, any `RtiAmbassador::new()` in the process reaches it with the RTI address
  `embedded:`. Use it when the federate code reads its RTI address from a setting: point the setting at
  `embedded:` in tests and at `tcp://rti.example.org:15164` in production, and the federate code does not
  change.

Everything after Connect is the same API as with a server, callbacks and both callback models included.

> [!NOTE]
> A federate that is alone and has enabled time constrained never gets the advance it asks for: it waits,
> with no error, for another federate to become time-regulating. For a trial with a single federate, leave
> out Enable Time Constrained, or enable the Non-Regulated Grant switch in the FOM. See
> [when no other federate is regulating](/docs/learn/time/#when-no-other-federate-is-regulating).

### Settings

`RtiConfig` holds the settings of the engine, which today means the authorisation. An RTI inside your
process with a password refuses federates without it, as a server would:

```rust
use std::time::Duration;

use microrti_client::embedded::{EmbeddedRti, RtiConfig};
use microrti_client::{CallbackModel, Credentials, NullFederateAmbassador, RtiResult};

fn main() -> RtiResult<()> {
    let embedded =
        EmbeddedRti::with_tick_period(RtiConfig::with_password("open sesame"), Duration::from_millis(20));
    let rti = embedded.ambassador();
    if let Err(error) = rti.connect(NullFederateAmbassador, CallbackModel::Evoked) {
        println!("without credentials: {error}");
    }
    let credentials = Credentials::plain_text_password("open sesame");
    rti.connect_with_credentials(NullFederateAmbassador, CallbackModel::Evoked, &credentials)?;
    println!("with the password: connected = {}", rti.is_connected());
    rti.disconnect()
}
```

```text
without credentials: Unauthorized: this RTI requires credentials
with the password: connected = true
```

`EmbeddedRti::with_tick_period` sets the period of the tick thread (see below); `EmbeddedRti::new` uses
100 ms. `EmbeddedRti::from_rti` takes an engine (`microrti_client::embedded::Rti`) that you built
yourself and a tick period. Build the engine yourself, for example, to give it an authorisation service
of your own (`Rti::with_authorizer`). `with_rti` runs a closure on the engine.

If the program never talks to a server, you can leave the Federate Protocol out of the build. With
`default-features = false` the client has no network link and does not pull in Tokio; the first program
above builds and runs unchanged with:

```toml
[dependencies]
microrti-client = { version = "0.8", default-features = false, features = ["embedded"] }
```

Since version 0.5.0 such a build still has an HTTP client (ureq, with rustls), which the RTI uses to
read FOM modules named by `http:` and `https:` URLs.

### FOM modules named by URL

An RTI inside your process reads the FOM modules that its federates name by URL as the `microrti` server does by
default: every `file:` URL of an absolute path, and every `http:` and `https:` URL. A name without a
scheme is refused, here `FomModule::url("Chat.xml")`:

```text
CouldNotOpenFOM: could not open FOM module 'Chat.xml': not a URL: write a file:, http: or https: URL, or send the content of the module
```

Version 0.4 read such a name as a path relative to the working directory of the process. Write
`FomModule::file("Chat.xml")`, which reads the file in the federate and sends its content, or a `file:`
URL with an absolute path. To restrict what the RTI reads, for example when the URLs come from a user:

```rust
use std::time::Duration;

use microrti_client::embedded::{EmbeddedRti, FomUrlPolicy, FomUrlReader, RtiConfig};

let embedded = EmbeddedRti::new(RtiConfig::default());
// Only the files of the directory "foms", named by file: URLs such as file:Chat.xml.
embedded.set_fom_url_policy(FomUrlPolicy::directory("foms")?);
// Or none at all, and 5 seconds for all the modules of one call instead of 30.
embedded.set_fom_url_reader(FomUrlReader::new(FomUrlPolicy::refused()).with_timeout(Duration::from_secs(5)));
```

The setting applies to the calls that begin afterwards. With `FomUrlPolicy::refused()`, the answer is the
one the server gives with `fom_urls = "none"`
([FOM modules named by URL](/docs/server/fom-urls/)). The reading happens
outside the lock of the RTI, so the other federates of the process go on while one call waits for its
modules.

## Python

The Python package has `EmbeddedRti` built in, including in the wheels. Its constructor takes
two keyword arguments, `password` and `tick_period` (in seconds), and it has the same `ambassador()`,
`register(scheme)`, `unregister(scheme)` and `registered_schemes()` methods (the last two since 0.6.0).
See [Python client installation](/docs/clients/python/#installation). The following script ran with
version 0.7.0 of the package.

```python
import microrti
from microrti import CallbackModel, Credentials, EmbeddedRti, FomModule, ResignAction, RtiAmbassador
from microrti.encoding import decode, encode

FOM = FomModule.content(
    "Hello.xml",
    """<?xml version="1.0"?>
<objectModel xmlns="http://standards.ieee.org/IEEE1516-2025">
  <interactions><interactionClass><name>HLAinteractionRoot</name>
    <interactionClass><name>Greeting</name><sharing>PublishSubscribe</sharing>
      <transportation>HLAreliable</transportation><order>Receive</order>
      <parameter><name>Text</name><dataType>HLAunicodeString</dataType></parameter>
    </interactionClass>
  </interactionClass></interactions>
</objectModel>""",
)

embedded = EmbeddedRti()
speaker = embedded.ambassador()
speaker.connect(None, CallbackModel.EVOKED)
speaker.create_federation_execution("Hello", FOM)
speaker.join_federation_execution("speaker", "Hello")

embedded.register("embedded")
heard = []
listener = RtiAmbassador()
listener.connect(heard.append, CallbackModel.EVOKED, "embedded:")
listener.join_federation_execution("listener", "Hello")

greeting = speaker.get_interaction_class_handle("Greeting")
text = speaker.get_parameter_handle(greeting, "Text")
speaker.publish_interaction_class(greeting)
listener.subscribe_interaction_class(greeting)
speaker.send_interaction(greeting, {text: encode("HLAunicodeString", "hello, world")})

listener.evoke_callback(1.0)
for callback in heard:
    if isinstance(callback, microrti.callbacks.ReceiveInteraction):
        print("listener heard:", decode("HLAunicodeString", callback.parameter_values[text]))

for rti in (speaker, listener):
    rti.resign_federation_execution(ResignAction.NO_ACTION)
speaker.destroy_federation_execution("Hello")
for rti in (speaker, listener):
    rti.disconnect()

locked = EmbeddedRti(password="open sesame")
rti = locked.ambassador()
try:
    rti.connect(None, CallbackModel.EVOKED)
except microrti.Unauthorized as error:
    print("refused:", error)
rti.connect(None, CallbackModel.EVOKED, credentials=Credentials.plain_text_password("open sesame"))
print("connected:", rti.is_connected())
rti.disconnect()
```

```text
listener heard: hello, world
refused: this RTI requires credentials
connected: True
```

Here the listener passes `heard.append` as its federate ambassador: any function works, and receives each
callback as a value of `microrti.callbacks`. A subclass of `FederateAmbassador` works as well.

The FOM modules named by URL follow the same rules as in Rust, with the same names:
`embedded.set_fom_url_policy(FomUrlPolicy.directory("foms"))` or `FomUrlPolicy.refused()`, and
`embedded.set_fom_url_reader(FomUrlReader(FomUrlPolicy.refused()).with_timeout(5))` for a time limit in
seconds. A reader carries its own policy, so set the reader first and the policy after it, or give the
reader the policy you want.

## Java

The Java client has the same RTI as `org.microrti.EmbeddedRti`, and a federate written against the
standard API alone reaches it by RTI address. `embedded:` names an RTI of the process that the client
creates the first time it is named; `EmbeddedRti.builder()` makes one with a password or a tick period of
your choice, and `register(scheme)` gives it an address of its own until `unregister(scheme)`:

```java
try (EmbeddedRti rti = EmbeddedRti.builder().password("open sesame").build()) {
   rti.register("lab");
   // Standard API only from here: the RTI address "lab:" leads to the RTI above.
   RTIambassador federate = RtiFactoryFactory.getRtiFactory("MicroRTI").getRtiAmbassador();
   RtiConfiguration lab = RtiConfiguration.createConfiguration().withRtiAddress("lab:");
   federate.connect(new NullFederateAmbassador(), CallbackModel.HLA_EVOKED, lab,
         new HLAplainTextPassword("open sesame"));
   System.out.println("connected to lab:");
   federate.disconnect();
   System.out.println("unregistered: " + rti.unregister("lab"));
}
```

```text
connected to lab:
unregistered: true
```

`setFomUrlPolicy` and `setFomUrlTimeout` restrict the FOM modules it reads by URL. The
[Java client](/docs/clients/java/#an-rti-inside-your-process) page has the rest.

## C++

The C++ client has the same RTI as `microrti::EmbeddedRti`, in the header `MicroRTI/EmbeddedRti.h`.
`embedded:` names an RTI of the process that the client creates the first time it is named. An object of
your own takes a password or a tick period, and `registerScheme` gives it an address until
`unregisterScheme`:

```cpp
microrti::EmbeddedRti rti(microrti::EmbeddedRti::Settings().withPassword(L"open sesame"));
rti.registerScheme(L"lab");
// Standard API only from here: the RTI address "lab:" leads to the RTI above.
NullFederateAmbassador federateAmbassador;
std::unique_ptr<RTIambassador> const federate = RTIambassadorFactory().createRTIambassador();
RtiConfiguration const configuration = RtiConfiguration::createConfiguration().withRtiAddress(L"lab:");
try {
   federate->connect(federateAmbassador, HLA_EVOKED, configuration);
} catch (Unauthorized const& refused) {
   std::wcout << L"refused: " << refused.what() << std::endl;
}
federate->connect(federateAmbassador, HLA_EVOKED, configuration, HLAplainTextPassword(L"open sesame"));
std::wcout << L"connected to lab:" << std::endl;
federate->disconnect();
std::wcout << L"unregistered: " << std::boolalpha << rti.unregisterScheme(L"lab") << std::endl;
```

```text
refused: this RTI requires credentials
connected to lab:
unregistered: true
```

`setFomUrlPolicy` and `setFomUrlTimeout` restrict the FOM modules it reads by URL. The
[C++ client](/docs/clients/cpp/#an-rti-inside-your-process) page has the rest.

## What differs from a server

The engine is the same one the `microrti` server runs, so the services behave the same. What surrounds
the engine differs:

| | `microrti` server | RTI inside your process |
| --- | --- | --- |
| How federates reach it | Federate Protocol over TCP, TLS, WebSocket or secure WebSocket | a function call under one lock; no network |
| Who can join | any federate that can reach a listener, in any language | federates of this process only |
| Sessions | heartbeats, timeouts, resume after a broken connection | none: there is no connection to break |
| Settings | RID file and command line | `RtiConfig` (authorisation), the tick period and the FOM URL policy, in code |
| TLS, message size limit | yes | not applicable |
| Log | `info` lines for sessions, joins and resigns | no session lines; only the failure of the tick thread, through `tracing` |
| MOM service report logs (11.5.2) | files in `service_report_directory` | kept in memory |
| MOM attribute `HLAfederateHost` | the IP address of the federate's peer | the host name of the computer (an empty string before 0.7.2) |
| Federation saves | in memory, or files in `save_directory` | in memory, unless you give the engine a store of your own (`Rti::set_snapshot_store`) |
| FOM modules named by URL | `file:`, `http:` and `https:` URLs read by default; `fom_urls` or `fom_url_directory` restrict them | the same by default; `set_fom_url_policy` restricts them |
| Lifetime | until the process is stopped | until the last handle and the last connection are dropped |

[Section 7 of the architecture page](/docs/reference/architecture/#7-client-microrti-client) draws the
RTI inside your process next to the network link.

### The tick thread

A background thread named `microrti-embedded-tick` calls the engine every 100 ms (or the period you
chose) for the work that depends on the wall clock: the periodic reports of the MOM and update rate
reduction (6.1.13). Logical time does not depend on it. If the thread cannot be started, the RTI works
without that wall-clock work, and the failure is logged through `tracing`.

### Lifetime

`EmbeddedRti` is a handle: cloning it gives another handle to the same RTI. The tick thread stops when
the last handle is dropped. Ambassadors still connected at that moment keep working, but nothing drives
the wall-clock work any more; when they disconnect too, the RTI is gone, and its federation executions
with it. `register` keeps a handle in the process-wide connectors, so a registered RTI lives until the
process ends, another connector takes its scheme, or, since 0.7.1, `embedded.unregister("embedded")`
removes the registration. `registered_schemes()` lists the schemes that still lead to it.

## When other processes must reach it

If your program should start the RTI itself but federates outside the process must join, start the
real server from Rust instead. The `microrti` crate is the server as a library:

```toml
[dependencies]
microrti = "0.8"
microrti-client = "0.8"
```

```rust
use microrti::{RtiServer, ServerSettings, TransportKind};
use microrti_client::{CallbackModel, NullFederateAmbassador, RtiAmbassador, RtiConfiguration};

fn main() -> Result<(), Box<dyn std::error::Error>> {
    // A real Federate Protocol server on the loopback interface, port chosen by the system.
    let server = RtiServer::start(ServerSettings::loopback(&[TransportKind::Tcp]))?;
    let address = server.local_endpoint(TransportKind::Tcp).ok_or("no TCP listener")?;
    println!("RTI listening on {address}");

    let rti = RtiAmbassador::new();
    let configuration = RtiConfiguration::new().with_rti_address(address.as_str());
    rti.connect_with_configuration(NullFederateAmbassador, CallbackModel::Evoked, &configuration)?;
    println!("connected federates: {}", server.status().connected_count());
    rti.disconnect()?;
    server.shutdown();
    Ok(())
}
```

```text
RTI listening on tcp://127.0.0.1:59111
connected federates: 1
```

Any Federate Protocol client on the same machine, such as a Python federate or a Java federate, can
connect to the printed address while the server runs. `ServerSettings` has the same settings as the RID file of
[Configure the RTI](/docs/server/configure/), `save_directory` and the FOM URL settings included. Its
field `admin` is the `[admin]` table: with a `listen` address, the server also serves the administration
API, and `RunningServer::admin_endpoint` gives its URL for `microrti-cli`. When the settings have no token
for the API, `listen` must be a loopback address, and the server generates one: `microrti-cli` finds it,
and `RunningServer::admin_token_file` gives the path of its file for any other client
([the token the RTI generates](/docs/server/security/#the-token-the-rti-generates)). An `EmbeddedRti` has
no administration API.

The MOM attribute `HLAfederateHost` of each federate is the IP address of its peer, as with the `microrti`
binary: every federate can read it, and a host name would tell them what the operator has not chosen to
show. The setting `federate_host_names` chooses names instead. A program that hosts the server can also do so for
the sessions opened after a call, with `RunningServer::set_federate_host_names`: `FederateHostNames::local()` names this computer for the
federates that connect from the loopback interface, without a look-up; `FederateHostNames::dns()` also asks
the DNS for the names of the other computers, and keeps a name only when it leads back to the address;
`FederateHostNames::from_source` takes a source of names of your own (the trait `HostNames`) and a time
limit. Only the session that starts the look-up of an address waits for it, one second at most with
`dns()`, and keeps the address when no name comes in time.

Version 0.5.0 replaced its field `fom_url_directory` by `fom_urls`, of type `FomUrls` (`All`, the
default, `None` or `Directory(path)`), and added `fom_url_timeout` and `fom_url_root_certificates` to
`ServerSettings` and to `Rid`. Version 0.8.0 added `federate_host_names` and `tls_handshakes_per_address`
to both. Code that builds either with a struct literal, without
`..ServerSettings::default()` or `..Rid::default()`, must set them.

```rust
let settings = ServerSettings {
    fom_urls: FomUrls::None,
    fom_url_timeout: Duration::from_secs(10),
    ..ServerSettings::loopback(&[TransportKind::Tcp])
};
```

`RtiServer::start_with_rti`, which takes an engine you built yourself, does not apply `save_directory`;
give that engine the store behind the setting instead, with
`rti.set_snapshot_store(Box::new(FileSnapshotStore::open("saves")?))`. The engine reads no URL itself:
the server reads the modules named by URL, as its `ServerSettings` say, whatever engine it was given.

## Next steps

* [Your first federate in Rust](/docs/start/first-federate-rust/) and
  [your first federate in Python](/docs/start/first-federate-python/).
* [Rust client](/docs/clients/rust/): the API of `RtiAmbassador` and the callbacks.
* [Architecture](/docs/reference/architecture/): how the client, the engine and the server fit together.
