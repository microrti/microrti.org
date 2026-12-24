---
aliases: ["/docs/guides/security/"]
title: "TLS and authorisation"
keywords: "token, password, TLS, certificate"
seoTitle: "HLA RTI security: TLS, passwords and tokens | MicroRTI"
weight: 20
description: "Encrypt Federate Protocol traffic of the MicroRTI HLA 4 RTI with TLS, require a password to connect, and protect the administration API with tokens."
---

# TLS and authorisation

This guide secures a MicroRTI server, the HLA 4 RTI. It covers TLS on the Federate Protocol
connections, a certificate that federates can check, and a password that every federate must give to
connect. It also covers tokens for the administration API, and the browser pages allowed on the
WebSocket listeners. The examples use the server,
the `chat` example, `microrti-cli`, and the Rust and Python clients. The outputs below come from MicroRTI
0.7.0 with a throw-away certificate, except the one of `check-config`, which comes from 0.8.0; the Rust and
Python programs say which version they were built with.

## What each part does

TLS encrypts the connection between a federate and the RTI. The `tls` and `wss` transports carry it
(TLS 1.3, see 12.13.5.1 of IEEE 1516.1). On its own, TLS does not tell the federate who is at the other
end: for that the federate needs trust anchors, the certificates the RTI's certificate must chain to.

The key exchange uses X25519, P-256 or P-384. The `tls` and `wss` listeners, and the HTTPS listener of the
administration API, take the first of these three that the client lists. The Rust client, the Python and
Java clients built on it, and `microrti-cli` list X25519 first and send an X25519 key share. OpenSSL, the
JDK and browsers send one too, so the handshake takes one round trip. Since 0.7.2 this does not depend on the
version of rustls, the TLS library, that a build picks up. Before 0.7.2, a build that picked up a newer
rustls, as `cargo install` without `--locked` can do, could prefer P-384 and cost those clients one more
round trip. None of the three groups protects against a quantum computer.

Authorisation decides who may use the RTI (4.1.7, 12.5). MicroRTI has the predefined authorisation
service of the standard, `HLAauthorizer` (12.6): one global password, which each federate sends at
Connect as `HLAplainTextPassword` credentials. The password is sent as plain text, so over a `tcp://` or
`ws://` connection anyone on the path can read it. Use the password together with TLS.

## Make a certificate

If your organisation runs a certificate authority, ask it for a certificate for the RTI host and skip to
the next section. Otherwise, these commands make a small authority of your own and a certificate for the
RTI signed by it:

```sh
# 1. A certificate authority. ca.pem goes to the federates; keep ca-key.pem to yourself.
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=Lab RTI CA" \
    -keyout ca-key.pem -out ca.pem

# 2. The RTI's private key and a certificate request.
openssl req -newkey rsa:2048 -nodes -subj "/CN=rti.example.org" \
    -keyout rti-key.pem -out rti.csr

# 3. The authority signs it, for every name federates will use to reach the RTI.
printf 'subjectAltName = DNS:rti.example.org, DNS:localhost, IP:127.0.0.1\nextendedKeyUsage = serverAuth\n' > rti.ext
openssl x509 -req -in rti.csr -CA ca.pem -CAkey ca-key.pem -CAcreateserial -days 365 \
    -extfile rti.ext -out rti-chain.pem

# 4. Nobody else on this machine may read the keys: LibreSSL leaves them readable by every user.
chmod 600 ca-key.pem rti-key.pem
```

Do not skip the `subjectAltName` line: a federate checks that the host part of its RTI address
(`rti.example.org` in `tls://rti.example.org:15165`) is one of these names. The common name (`CN`) is not
checked. The `extendedKeyUsage` line is for the [administration API over HTTPS](#tokens-of-your-own): macOS
refuses a server certificate without it, and the MicroRTI clients do not need it.
If the RTI's certificate comes from an intermediate authority, append the intermediate
certificate to `rti-chain.pem` after the RTI's own: the file holds the chain, leaf first.

Of the files this leaves, `ca.pem` goes to the federates, and `rti-chain.pem` and `rti-key.pem` go to
the RTI host. `ca-key.pem` can sign more certificates, so keep it off both.

These commands were run with OpenSSL 1.1.1 and 4.1.1 and with LibreSSL 3.3.6, the `openssl` of macOS. Two other
recipes you may find need care with LibreSSL:

* An elliptic curve key made with `openssl req -newkey ec -pkeyopt ec_paramgen_curve:P-256` describes its
  curve by explicit parameters, which TLS does not accept. Add `-pkeyopt ec_param_enc:named_curve`.
* A certificate made in one step with `openssl req -x509` is X.509 version 1 unless you give it an
  extension, and TLS needs version 3. Add `-addext "subjectAltName=DNS:rti.example.org"`. (The
  certificate authority above is version 1 with LibreSSL; the MicroRTI clients accept it as a trust
  anchor.)

The RTI checks the certificate and the key at start and in `check-config`, and says what to change:

```text
microrti: invalid setting `tls_private_key`: a-key.pem: its elliptic curve is given by explicit parameters instead of by name. TLS accepts named curves only (RFC 5480, 2.1.1). LibreSSL's `openssl req -newkey ec -pkeyopt ec_paramgen_curve:P-256` writes such keys and certificates: add `-pkeyopt ec_param_enc:named_curve`, or make the key with `openssl ecparam -name prime256v1 -genkey`, and issue the certificate again
microrti: invalid setting `tls_certificate_chain`: b-cert.pem: certificate chain: the certificate is an X.509 version 1 certificate; TLS peers require version 3. LibreSSL's `openssl req -x509` writes version 1 unless an extension is given: add for example `-addext subjectAltName=DNS:HOST`
microrti: invalid setting `tls_private_key`: d-key.pem: the key is encrypted; give it unencrypted (`openssl pkey -in KEY -out PLAIN`)
```

Each of these stops the RTI with exit status 2 before it opens any port.

## Start the RTI with TLS and a password

Put the certificate in a `certs` directory next to the RID, and the password in a file only the RTI's
user can read:

```sh
printf 'correct horse\n' > rti-password
chmod 600 rti-password
```

```toml
# microrti.toml: TLS only, and a password for every federate
tls_certificate_chain = "certs/rti-chain.pem"
tls_private_key = "certs/rti-key.pem"

[[listener]]
transport = "tls"
address = "0.0.0.0:15165"

[[listener]]
transport = "wss"
address = "0.0.0.0:8443"

[authorization]
enabled = true
password_file = "rti-password"
```

Paths are relative to the RID file. Check the file first; `check-config` reads the password but never
shows it, and checks that TLS can use the certificate and the key:

```sh
microrti check-config microrti.toml
```

```text
# microrti.toml: the settings are valid. Effective settings:
name = "microrti"
log_level = "info"
tick_period_ms = 100
service_report_directory = "microrti-service-reports"
# no save_directory: federation saves are kept in memory, lost when the RTI stops
fom_urls = "all"
# FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: restrict with fom_urls = "none" or fom_url_directory
fom_url_timeout = 30
# no fom_url_root_certificates: https servers are verified against the trust store of the system
federate_host_names = "addresses"
websocket_allowed_origins = []
max_message_size = 67108864
rti_timeout_heart = 180
rti_timeout_purge = 600
tls_certificate_chain = "certs/rti-chain.pem"
tls_private_key = "certs/rti-key.pem"
tls_handshakes_per_address = 512

[[listener]]
transport = "tls"
address = "0.0.0.0:15165"

[[listener]]
transport = "wss"
address = "0.0.0.0:8443"

[authorization]
enabled = true
authorizer = "HLAauthorizer"
# password: set (not shown)

[admin]
# no listen: the administration API is off
# no reader token
# no admin token
allowed_origins = []
last_values = 100000
event_log_capacity = 10000
# no event_log_directory: the events are kept in memory only
event_log_files_to_keep = 10
event_log_max_file_size_mb = 100
trace_directory = "traces"
page = true
```

Then start the RTI. The log says that authorisation is on, and warns that the RTI reads the FOM modules
that federates name by URL, for other hosts too (see
[files and addresses the RTI reads](#files-and-addresses-the-rti-reads)):

```sh
microrti --config microrti.toml
```

```text
2026-12-09T23:42:11.961889Z  INFO microrti: microrti starting version="0.7.0"
2026-12-09T23:42:11.962470Z  WARN microrti::server: FOM modules and MIMs named by file:, http: or https: URL are read wherever they are, for federates of other hosts too: set fom_urls = "none" or fom_url_directory unless every host that reaches the RTI is trusted timeout=30s
2026-12-09T23:42:11.962484Z  INFO microrti::server: federation saves are kept in memory and lost when the RTI stops: set save_directory to keep them in files
2026-12-09T23:42:11.963600Z  INFO microrti::server: RTI listening endpoint=tls://0.0.0.0:15165
2026-12-09T23:42:11.963608Z  INFO microrti::server: RTI listening endpoint=wss://0.0.0.0:8443
2026-12-09T23:42:11.963615Z  INFO microrti::server: authorization is required authorizer=HLAauthorizer
2026-12-09T23:42:11.963680Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=0.0.0.0:8443 transport=wss
2026-12-09T23:42:11.963681Z  INFO microrti_fedpro::server: Federate Protocol listener ready address=0.0.0.0:15165 transport=tls
listening on tls://0.0.0.0:15165
listening on wss://0.0.0.0:8443
```

The same without a RID file:

```sh
microrti -l tls://0.0.0.0:15165 -l wss://0.0.0.0:8443 \
    --tls-cert certs/rti-chain.pem --tls-key certs/rti-key.pem \
    --authorization true --password-file rti-password
```

The password can come from three places. In the RID, `password_file` reads a file (a line end at its
end is not part of the password), `password_env` names an environment variable of the RTI process, and
`password` writes it in the RID itself. Give only one of them. On the command line there are
`--password-file` and `--password-env` only, so the password never shows in the process list. Either
option replaces the password source of the file:

```sh
MICRORTI_PASSWORD='correct horse' microrti --config microrti.toml --password-env MICRORTI_PASSWORD
```

The RTI does not start (exit status 2) when the variable is not set, when two sources are given, or when
authorisation is on without a password, since the `HLAauthorizer` would then let nobody in:

```text
microrti: invalid setting `authorization.password_env`: the environment variable MICRORTI_PASSWORD is not set
microrti: invalid setting `authorization.password`: the password is given more than once: use only one of password, password_env and password_file
microrti: invalid setting `authorization`: authorization is enabled but the global password of the HLAauthorizer is empty
```

## Encryption only: a self-signed certificate

`tls_self_signed = true` in the RID, or `--tls-self-signed`, makes the RTI generate a certificate at every
start. It is valid for `localhost`, `127.0.0.1`, `::1` and the addresses of listeners bound to a
specific address, and it is never written to disk.

```sh
microrti -l tls://0.0.0.0:15165 -l wss://0.0.0.0:8443 --tls-self-signed
```

Federates cannot check this certificate: no authority signs it, and it changes at every start. They
connect in the encryption-only mode of 12.13.5.1, which is what the MicroRTI clients do when you give
them no trust anchors. `microrti-cli ping --fedpro` opens a Federate Protocol session the way a federate
does, connects and disconnects:

```sh
microrti-cli ping --fedpro wss://localhost:8443
```

```text
wss://localhost:8443: connected in 12.06 ms, disconnected in 0.953 ms, 13.013 ms in all
```

A federate that does ask for a check, here with `--tls-trust-anchors ca.pem`, is refused:

```text
microrti-cli: cannot connect to the RTI at wss://localhost:8443: ConnectionFailed: cannot reach the RTI: wss://localhost:8443/: transport error: TLS handshake with wss://localhost:8443/ failed: invalid peer certificate: UnknownIssuer
hint: is a Federate Protocol listener at that address? tcp://HOST[:PORT], tls://, ws:// or wss://
```

This protects against someone who only listens to the network, but not against someone who can put a
machine of their own between the federate and the RTI. Use it for tests and closed networks.

## What federates need

A federate needs three things for the RTI above: a `tls://` or `wss://` RTI address, the trust anchors
(`ca.pem`), and the password.

| | `chat`, `restaurant`, `microrti-cli ping --fedpro` | Rust, Python and Java clients |
| --- | --- | --- |
| RTI address | `--rti tls://rti.example.org:15165` (`--fedpro` for `ping`) | the RTI address of the configuration |
| Trust anchors | `--tls-trust-anchors ca.pem` | `TLS_TRUST_ANCHORS=ca.pem` in the additional settings |
| Name to check, when it is not the host of the address | `--setting TLS_SERVER_NAME=rti.example.org` | `TLS_SERVER_NAME=rti.example.org` in the additional settings |
| Password | `--password 'correct horse'` or the environment variable `MICRORTI_PASSWORD` | `Credentials` of type `HLAplainTextPassword` given to Connect |

Without trust anchors the Rust, Python and Java clients still encrypt, but they accept any certificate.
The [Java client](/docs/clients/java/#settings-tls-and-passwords) page shows the same settings in Java. For
the C++ client, Pitch FedProClient, see [C++ client](/docs/clients/cpp/).

### chat and microrti-cli ping

The example federates take the same connection options, and `microrti-cli ping --fedpro` takes them too,
with the address after `--fedpro`. With the right trust anchors and password:

```sh
microrti-cli ping --fedpro tls://localhost:15165 --tls-trust-anchors ca.pem --password 'correct horse'
```

```text
tls://localhost:15165: connected in 17.611 ms, disconnected in 0.811 ms, 18.422 ms in all
```

The password can also come from the environment variable `MICRORTI_PASSWORD`. That keeps it off the
command line of each tool, where other users of the machine could read it in the process list:

```sh
export MICRORTI_PASSWORD='correct horse'
microrti-cli ping --fedpro wss://localhost:8443 --tls-trust-anchors ca.pem
chat --rti tls://localhost:15165 --tls-trust-anchors ca.pem --name alice
```

When you reach the RTI by an address that is not in its certificate, through a tunnel for example, give
the name to check:

```sh
microrti-cli ping --fedpro tls://127.0.0.1:15165 --tls-trust-anchors ca.pem --setting TLS_SERVER_NAME=rti.example.org
```

The TLS errors you are likely to meet, as `microrti-cli` prints them, with the exit status 5:

```text
# the RTI's certificate was not signed by any certificate of the trust anchors (here --tls-trust-anchors other-ca.pem)
microrti-cli: cannot connect to the RTI at tls://localhost:15165: ConnectionFailed: cannot reach the RTI: tls://localhost:15165: transport error: TLS handshake with tls://localhost:15165 failed: invalid peer certificate: UnknownIssuer
hint: is a Federate Protocol listener at that address? tcp://HOST[:PORT], tls://, ws:// or wss://

# the name checked (here --setting TLS_SERVER_NAME=lab.example.org) is not in the certificate
microrti-cli: cannot connect to the RTI at tls://127.0.0.1:15165: ConnectionFailed: cannot reach the RTI: tls://127.0.0.1:15165: transport error: TLS handshake with tls://127.0.0.1:15165 failed: invalid peer certificate: certificate not valid for name "lab.example.org"; certificate is only valid for DnsName("rti.example.org"), DnsName("localhost") or IpAddress(127.0.0.1)
hint: is a Federate Protocol listener at that address? tcp://HOST[:PORT], tls://, ws:// or wss://

# a tcp:// address pointed at the TLS port
microrti-cli: cannot connect to the RTI at tcp://127.0.0.1:15165: ConnectionFailed: cannot reach the RTI: tcp://127.0.0.1:15165: transport error: connection closed in the middle of a message
hint: is a Federate Protocol listener at that address? tcp://HOST[:PORT], tls://, ws:// or wss://
```

The RTI logs each failed handshake at the `info` level, with the address of the peer and what went
wrong. For the three cases above, in the same order:

```text
INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62341 transport=tls error=transport error: TLS handshake: received fatal alert: UnknownCA
INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62342 transport=tls error=transport error: TLS handshake: received fatal alert: BadCertificate
INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62343 transport=tls error=transport error: TLS handshake: received corrupt message of type InvalidContentType
```

For the last case the client tried three connections before it gave up, and only the first one is at
`info`. The RTI reports the same failure from the same address once a minute at `info`; the repetitions
are `debug` lines marked `repeated=true`. With `--log-level debug`, the same `tcp://` ping gave:

```text
INFO microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62367 transport=tls error=transport error: TLS handshake: received corrupt message of type InvalidContentType
DEBUG microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62368 transport=tls error=transport error: TLS handshake: received corrupt message of type InvalidContentType repeated=true
DEBUG microrti_fedpro::server: TLS handshake failed; connection dropped peer=127.0.0.1:62369 transport=tls error=transport error: TLS handshake: received corrupt message of type InvalidContentType repeated=true
```

The address is compared without the port, since each new connection comes from another port. A
connection closed during the handshake, as a port scan does, is not logged. The messages of the TLS
library itself (rustls) are kept out of the default log: they are `debug` lines with the target
`rustls`, and its detailed messages are at `trace`.

### Rust

The TLS settings go in the additional settings of the `RtiConfiguration`, one `KEY=VALUE` per line, and
the password goes in `Credentials`. This program was built against `microrti-client` 0.7.2:

```rust
use microrti_client::{
    CallbackModel, Credentials, ExceptionKind, NullFederateAmbassador, RtiAmbassador, RtiConfiguration,
};

fn main() {
    let address = std::env::args().nth(1).unwrap_or_else(|| "tls://rti.example.org".to_owned());
    let password = std::env::var("RTI_PASSWORD").unwrap_or_default();
    let configuration = RtiConfiguration::new()
        .with_rti_address(address.as_str())
        .with_additional_settings("TLS_TRUST_ANCHORS=ca.pem\nFED_TIMEOUT_CONNECT=5");
    let credentials = Credentials::plain_text_password(&password);

    let rti = RtiAmbassador::new();
    match rti.connect_with_configuration_and_credentials(
        NullFederateAmbassador,
        CallbackModel::Evoked,
        &configuration,
        &credentials,
    ) {
        Ok(_) => {
            println!("connected to {address}");
            let _ = rti.disconnect();
        }
        Err(error) if error.kind == ExceptionKind::Unauthorized => println!("refused: {}", error.message),
        Err(error) => println!("cannot connect: {error}"),
    }
}
```

```sh
RTI_PASSWORD='correct horse' cargo run -- tls://localhost:15165
RTI_PASSWORD='nope' cargo run -- tls://localhost:15165
```

```text
connected to tls://localhost:15165
refused: wrong password
```

`ca.pem` is read from the working directory of the federate; give an absolute path in real use.

Over `tls://` and `wss://`, when no trust anchors are in effect, a `TLS_` line the client cannot use, or
any other line that names trust anchors, fails Connect with `ConnectionFailed`, so that a misspelt trust
anchor setting never leaves the RTI unchecked. With `TLS_TRUST_ANCHOR=ca.pem` (the final `S` missing):

```text
cannot connect: ConnectionFailed: cannot reach the RTI: additional settings, line 1: TLS_TRUST_ANCHOR: unknown setting (known: FED_INT_HEART, FED_TIMEOUT_HEART, FED_TIMEOUT_RECONNECT, FED_INT_RECONNECT, FED_TIMEOUT_CONNECT, TLS_TRUST_ANCHORS, TLS_SERVER_NAME): over TLS such a line may be the trust anchors written wrong, and the RTI certificate cannot be validated as asked; no connection is made
```

This departs on purpose from Connect as 4.2 describes it, where a setting that cannot be parsed is
reported in the result and the connection is made anyway; that is what happens with every other
setting ([Rust client](/docs/clients/rust/#connection-settings)). The same settings exist in code, on `microrti_client::fedpro::FedProOptions`:
`FedProOptions::new().with_trust_anchors_file("ca.pem").with_tls_server_name("rti.example.org")`, handed
to `RtiAmbassador::with_connector(FedProConnector::new(options))`. The [Rust client](/docs/clients/rust/)
page lists the other settings.

### Python

The Python package takes the same keys in `RtiConfiguration` and the same `Credentials`. The
following example ran with version 0.7.0 of the package. See [Python client installation](/docs/clients/python/#installation).

```python
import os
import sys

import microrti
from microrti import CallbackModel, Credentials, RtiAmbassador, RtiConfiguration

configuration = RtiConfiguration(
    sys.argv[1],
    additional_settings="TLS_TRUST_ANCHORS=ca.pem\nTLS_SERVER_NAME=rti.example.org",
)
credentials = Credentials.plain_text_password(os.environ["RTI_PASSWORD"])
rti = RtiAmbassador()
try:
    rti.connect(None, CallbackModel.EVOKED, configuration, credentials)
    print("connected")
    rti.disconnect()
except microrti.Unauthorized as error:
    print("refused:", error)
except microrti.ConnectionFailed as error:
    print("cannot connect:", error)
```

```sh
RTI_PASSWORD='correct horse' python secure_connect.py tls://127.0.0.1:15165
RTI_PASSWORD='wrong' python secure_connect.py tls://127.0.0.1:15165
```

```text
connected
refused: wrong password
```

## What a refused federate sees

The Connect service raises `Unauthorized` (4.2). The message says why:

```sh
microrti-cli ping --fedpro tls://localhost:15165 --tls-trust-anchors ca.pem --password 'battery staple'
microrti-cli ping --fedpro tls://localhost:15165 --tls-trust-anchors ca.pem
```

```text
microrti-cli: cannot connect to the RTI at tls://localhost:15165: Unauthorized: wrong password
hint: the password comes from --password or from the environment variable MICRORTI_PASSWORD; this RTI requires authorization and does not accept that password
microrti-cli: cannot connect to the RTI at tls://localhost:15165: Unauthorized: this RTI requires credentials
hint: this RTI requires authorization: give --password or MICRORTI_PASSWORD
```

The exit status is 4. The tools add a `hint:` line to every refusal of a password they sent, chosen from
the words of the refusal: here the RTI requires a password and this one is wrong. An RTI that words its
refusal in another way gets a hint that names both possible causes.

In Rust the error has `kind == ExceptionKind::Unauthorized`; in Python it is the exception class
`microrti.Unauthorized`. Credentials whose data is not a valid `HLAunicodeString` give
`InvalidCredentials` instead.

The reverse case is easy to trip over. An RTI without authorisation refuses a federate that sends a
password, as 12.5 asks:

```sh
MICRORTI_PASSWORD='correct horse' microrti-cli ping --fedpro tcp://127.0.0.1:62370
```

```text
microrti-cli: cannot connect to the RTI at tcp://127.0.0.1:62370: Unauthorized: this RTI is not configured for authorization but credentials were supplied
hint: the password comes from --password or from the environment variable MICRORTI_PASSWORD; this RTI does not require authorization and refuses every password (IEEE 1516.1-2025, 12.5), so leave both out
```

`chat` prints the same. If you see it, look for a `MICRORTI_PASSWORD` left set in your shell.

The RTI logs every refusal as a warning, with the address of the peer:

```text
WARN microrti::service: authorization refused session=8786a027278ad096 peer=127.0.0.1:62347 service="Connect" exception=Unauthorized details=wrong password
WARN microrti::service: authorization refused session=eecf435d19d3246c peer=127.0.0.1:62373 service="Connect" exception=Unauthorized details=this RTI is not configured for authorization but credentials were supplied
```

The `HLAauthorizer` also checks Create Federation Execution, Destroy Federation Execution and Join
Federation Execution, with the credentials given at Connect. With one global password, a federate that
got through Connect passes those checks too.

## A password per federation execution

A federation execution can have a password of its own, in the table
`[authorization.federation_passwords]`: its name, then the password, or `NAME_file` and `NAME_env` for a
file or an environment variable, as for the global password. Create, Destroy and Join Federation
Execution on that federation execution then accept only its own password, while Connect accepts the
global password and each of these. The predefined `HLAauthorizer` of 12.6 has one password; this is a
MicroRTI extension of it.

```toml
[authorization]
enabled = true
password_file = "rti-password"

[authorization.federation_passwords]
Lunch = "lunch password"
```

`check-config` and the administration API say which federation executions have a password, never the
password: `check-config` prints `# federation_passwords: set for Lunch (not shown)`, and
`microrti-cli server auth` lists `Lunch` under `federations_with_own_password`. With this table in the RID of this page, the global password connects but cannot create
`Lunch`, and the password of `Lunch` connects but is refused for any other federation execution:

```text
$ MICRORTI_PASSWORD='correct horse' chat --rti tls://localhost:15165 --tls-trust-anchors ca.pem --federation Lunch --name alice
chat: cannot create federation execution Lunch: Unauthorized: wrong password
$ MICRORTI_PASSWORD='lunch password' chat --rti tls://localhost:15165 --tls-trust-anchors ca.pem --name alice
chat: cannot create federation execution Chat: Unauthorized: wrong password
```

With `MICRORTI_PASSWORD='lunch password'`, `chat --federation Lunch` joins.

## Protect the administration API

The [administration API](/docs/reference/admin-api/), which `microrti-cli` reads, is off unless the RID has `listen` in its `[admin]`
table, or the RTI gets `--admin-listen`. It shows everything that goes through the RTI, values included,
and lets whoever holds the right token resign federates, destroy federation executions and stop the
server. It refuses every request without a token. Only what holds no data goes without. That is `GET /healthz`,
which `microrti-cli health` uses to tell that the server is up, and the files of the
[administration page](/docs/server/admin-page/), which then asks for a token or for a link of
`microrti-cli page`.

If you start the RTI and run `microrti-cli` on the same machine, there is nothing to do: the RTI
generates a token and `microrti-cli` finds it. The rest of this section is for the other cases.

| Who calls the API | What to do |
| --- | --- |
| you, with curl or a program of your own, on the machine of the RTI | read [the token the RTI generates](#the-token-the-rti-generates) |
| another machine, the host of a container, or another user of the same machine | give the RTI [tokens of your own](#tokens-of-your-own) |
| a web page, or anyone through a reverse proxy | add its [origin](#web-pages-and-reverse-proxies) |

### The token the RTI generates

When neither the RID nor the command line gives the API a token, the RTI generates one at each start, with
the role admin. It leaves it in a file named after the address of the API:

```text
~/.microrti/tokens/admin-127.0.0.1-15170.token
```

On Linux, the name of the machine comes before `.token` (`admin-127.0.0.1-15170-kitchen.token` on the
machine `kitchen`), because several machines may share one home directory. On Windows, the file is in
`%LOCALAPPDATA%\microrti\tokens`. The environment variable `MICRORTI_TOKEN_DIRECTORY`, set for the RTI and
for `microrti-cli`, names another directory. The log gives the path of the file at start, and the RTI removes
the file when it stops.

On macOS and Linux, only the user who runs the RTI can read the file (mode `0600`). A directory the RTI
creates is closed to the other users (`0700`). It does not change the rights of a directory that exists,
but does not start if another user owns that directory or can write in it.

A program of yours reads the file and sends its content in the header `Authorization`. With curl:

```sh
printf 'Authorization: Bearer %s' "$(cat ~/.microrti/tokens/admin-127.0.0.1-15170*.token)" |
    curl -H @- http://127.0.0.1:15170/v1/federations
```

```text
{"as_of":"2026-12-11T14:17:03.359Z","revision":"6","data":{"items":[],"total":0}}
```

The header goes through a pipe because other users of the machine can see the command line of a program.
Without it, the answer is `401 Unauthorized`:

```text
{"error":{"code":"unauthenticated","message":"this request needs a token","hint":"send the header `Authorization: Bearer <token>` with the reader or the admin token; an RTI whose settings give none generates one at its start and logs the path of its file"}}
```

`microrti-cli` looks for the file when `--rti` is `localhost` or a loopback address, unless `--token-file`
or `MICRORTI_TOKEN` gives it another token. It never sends the token of the file to another machine.

An RTI that cannot write the file does not start (exit status 1). That happens to a service whose account
has no home directory, and in a container with a read-only file system:

```text
microrti: cannot start the administration API: cannot write the token it generates to /nonexistent/.microrti/tokens/admin-127.0.0.1-15170.token: Read-only file system (os error 30); give the administration API a token (admin_token_file in the [admin] table of the RID, or --admin-token-file), or name a directory for the generated one in the environment variable MICRORTI_TOKEN_DIRECTORY
```

### Tokens of your own

On an address that other machines can reach, the RTI generates no token, and does not start without one
(exit status 2):

```sh
microrti --admin-listen 0.0.0.0:15170
```

```text
microrti: invalid setting `admin.listen`: http://0.0.0.0:15170 accepts other hosts than this one: it needs a token (reader_token_file or reader_token_env, admin_token_file or admin_token_env), or listen on a loopback address such as 127.0.0.1
```

The same goes for a container: its loopback address is not the one of the host, so an API that the host
must reach listens on `0.0.0.0`. An RTI that runs under another account than yours, as a service for
example, does start, but you cannot read the file it leaves: give it tokens too.

There are two tokens. The reader token reads everything and follows the streams; the admin token also
acts. If you give the RTI the reader token only, nobody can act through the API. Make each one a long
random string, in a file only the RTI's user can read, and give each caller a copy of the one it needs:

```sh
openssl rand -hex 32 > admin.token
openssl rand -hex 32 > reader.token
chmod 600 admin.token reader.token
```

Then add to the RID of this page, so that the API uses HTTPS with the certificate of the `tls` and `wss`
listeners:

```toml
[admin]
listen = "https://0.0.0.0:15170"
reader_token_file = "reader.token"
admin_token_file = "admin.token"
```

The tokens can also come from environment variables of the RTI process (`reader_token_env`,
`admin_token_env`), or from `--admin-reader-token-file` and `--admin-token-file` on the command line.
They are never logged, and the API shows them, like the passwords, as `<redacted>`.

Use `https://` when other machines reach the API. Over `http://` anyone on the path can read the tokens, and
the RTI warns at start:

```text
2026-12-11T14:18:21.931218Z  WARN microrti::admin: the administration API is open to other hosts over plain HTTP: the tokens travel in clear, use https:// endpoint=http://0.0.0.0:15170
```

A proxy can read the token too. `microrti-cli` reaches an API on another host through the proxy named
by the environment variables `ALL_PROXY`, `HTTPS_PROXY` or `HTTP_PROXY` (or their lower-case forms),
unless the host is in `NO_PROXY`.
Over `http://` that proxy sees every request, the token included; over `https://` it only relays the
encrypted connection. `localhost` and loopback addresses never go through a proxy.

`microrti-cli` reads its token from `--token-file`, or from the environment variable `MICRORTI_TOKEN`,
which holds the token itself; it never takes the token on the command line. It checks the certificate of
the server against `--tls-trust-anchors`, or against the trust store of the system. Here are four calls,
from no trust anchors to a token with the wrong role:

```sh
microrti-cli --rti https://localhost:15170 federations list
microrti-cli --rti https://localhost:15170 --tls-trust-anchors ca.pem federations list
microrti-cli --rti https://localhost:15170 --tls-trust-anchors ca.pem --token-file reader.token federations list
microrti-cli --rti https://localhost:15170 --tls-trust-anchors ca.pem --token-file reader.token server shutdown --yes
```

```text
microrti-cli: GET https://localhost:15170/v1/federations?limit=1000: TLS: invalid peer certificate: UnknownIssuer
hint: the certificate of the server is not trusted: give its trust anchor with --tls-trust-anchors FILE, or, on a test bench, --tls-insecure
microrti-cli: this request needs a token
hint: give a token with --token-file FILE or the environment variable MICRORTI_TOKEN: no server has left one for this user in ~/.microrti/tokens/admin-127.0.0.1-15170.token or ~/.microrti/tokens/admin-__1-15170.token, so that server has a token in its settings or is run by another user
no federation executions
microrti-cli: this operation needs the role admin, the token gives the role reader
hint: use the admin token
```

The exit statuses are 5, 4, 0 and 4. The second hint names the files that a generated token would be in,
for `127.0.0.1` and `::1`; the RTI of this section has tokens of its own and writes neither.
`--tls-insecure` accepts any certificate, for a self-signed one on a test bench. Give an agent or a
dashboard the reader token, and keep the admin token for the people who must act.

### Web pages and reverse proxies

The API refuses requests from the pages of other sites: a request whose `Origin` header is neither the
API's own origin nor in `allowed_origins` of `[admin]` (empty by default) gets `403 origin_not_allowed`.
`microrti-cli` and `curl` send no `Origin` and are not concerned.

On a loopback address, the API also looks at the host that a request asks for, in its `Host` header. It
accepts an IP address, `localhost` and the hosts of `allowed_origins`, and answers the others with
`403 host_not_allowed`. Without this check, a web page could have its own name resolve to `127.0.0.1` and
pass for a page of your machine (DNS rebinding). A reverse proxy that passes on the `Host` of its clients
meets the same refusal: give the API the proxy's public origin.

```toml
[admin]
listen = "127.0.0.1:15170"
allowed_origins = ["https://rti.example.org"]
```

### What the API records

Every action the API carries out is recorded in its event log as an `admin_action` event, and the requests it
refuses as `access_refused` events. After the calls above, the admin token reads:

```sh
microrti-cli --rti https://localhost:15170 --tls-trust-anchors ca.pem --token-file admin.token events --kind access_refused
```

```text
SEQ  TIME                      LEVEL  KIND            HOST       FEDERATION  FEDERATE  MESSAGE
3    2026-12-11T17:20:31.938Z  warn   access_refused  127.0.0.1  -           -         request refused (forbidden): POST /v1/server/shutdown
2    2026-12-11T17:20:31.896Z  warn   access_refused  127.0.0.1  -           -         request refused (unauthenticated): GET /v1/federations
```

The column `HOST` is the address of the client. When a client keeps trying, its refusals for the same reason
are one event a minute at most, which counts them. The token that was presented is never recorded.

### Coming from 0.6

In 0.6, an API on a loopback address took requests without a token, from any program of the machine. Four
things change:

* `microrti-cli` 0.6 does not look for the token and stops with exit status 4. Update it along with the
  server.
* A script that calls the API with curl or another HTTP client has to
  [send the token](#the-token-the-rti-generates).
* Behind a reverse proxy, `allowed_origins` may need [the proxy's origin](#web-pages-and-reverse-proxies).
* A request to the API for a trace written to files can only name `trace_directory` or a directory inside
  it.

## Browser pages and WebSocket listeners

A web page can open a WebSocket connection to any address its browser reaches, an RTI on the same
machine included. With authorisation off, the default, such a page could create and join federation
executions, read and send data, and have the RTI read FOM modules by URL. So the `ws` and `wss` listeners
look at the `Origin` header that a browser puts in the WebSocket handshake, and refuse the handshake with
`403 Forbidden` when the origin is not in `websocket_allowed_origins`. A handshake without `Origin` is
accepted. The Rust, Python and Java clients of MicroRTI send none. Neither does Pitch FedProClient in
Java, which passes the interoperability scenarios over `ws` and `wss` with the list empty (its C++ half
has no WebSocket transport). A client that does send one needs its origin listed like a browser page.

The list is empty by default, so no web page can connect. A federate that runs in a browser page needs
its origin listed, `scheme://host[:port]` as the browser sends it:

```toml
websocket_allowed_origins = ["https://console.example.org"]
```

or `--websocket-allowed-origin https://console.example.org`, which may be repeated. An entry that is not
an origin stops the RTI with exit status 2:

```text
microrti: invalid setting `websocket_allowed_origins`: `console.example.org` is not an origin: write scheme://host[:port]
```

With that setting, on
an RTI started with `microrti -l ws://127.0.0.1:0 --websocket-allowed-origin https://console.example.org`,
a handshake from another origin is refused:

```sh
curl -si -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Origin: https://www.example.com' http://127.0.0.1:63464/
```

```text
HTTP/1.1 403 Forbidden

this origin is not allowed to connect
```

The same request with `Origin: https://console.example.org`, or without `Origin`, gets
`HTTP/1.1 101 Switching Protocols`. The RTI logs the refusal as a warning, and the event log of the API
records it as `origin_refused`:

```text
2026-12-09T23:50:43.669493Z  WARN microrti_fedpro::server: WebSocket handshake refused: origin not allowed peer=127.0.0.1:63465 transport=ws origin=https://www.example.com
```

As for failed TLS handshakes, the same origin refused from the same address is logged once a minute; the
repetitions are `debug` lines marked `repeated=true`.

The check does not replace authorisation: a program that is not a browser can send any `Origin` it
likes, or none.

## Files and addresses the RTI reads

A federate can name a FOM module by URL instead of sending its content (12.13.3.3), and the RTI then
reads the module itself. By default the `microrti` server reads every `file:`, `http:` and `https:` URL.
A federate you do not trust can use that to probe the files of the RTI's host and the addresses of its
network, and to keep the readers of the RTI busy. With authorisation on, the RTI reads nothing for a
federate that has not connected with the password.

When federates you do not trust can reach the RTI, set `fom_urls = "none"`, or `fom_url_directory` to
allow one directory only. A reverse proxy in front of a loopback listener counts: the RTI cannot see that
case and gives no warning at start. [FOM modules named by URL](/docs/server/fom-urls/) explains both
settings, what a federate learns from the answers, and the
[files to keep out of that directory](/docs/server/fom-urls/#files-to-keep-out-of-the-directory).

## Limits

* Federates have one global password, plus one for each federation execution listed in
  `[authorization.federation_passwords]`. There are no user accounts and no roles for federates, and
  `HLAauthorizer` is the only authorisation service of the `microrti` binary. A Rust program that hosts
  the RTI as a library can give the engine an authorisation service of its own (`Rti::with_authorizer`)
  and start it with `RtiServer::start_with_rti`.
* The RTI does not ask federates for client certificates.
* The `tls` and `wss` listeners bound the connections still in their handshake per address, not in all: one
  address has 512 at most, and one more pushes out its oldest
  ([`tls_handshakes_per_address`](/docs/server/configure/#tls)). A stalled one is held for up to
  10 seconds and about 64 KiB of memory. A flood from many addresses is for a firewall. The `tcp` and `ws`
  listeners have no such bound.
* The administration API has two roles, reader and admin, each with one token.
* The certificate, the passwords and the tokens are read at start. To change them, restart the RTI;
  federates still joined at that moment are lost for their federation execution.

## Next steps

* [Configure the RTI](/docs/server/configure/): every other setting of the RID.
* [Watch and operate a federation](/docs/server/operate/): what `microrti-cli` reads and does through the
  administration API.
* [Rust client](/docs/clients/rust/) and [Python client](/docs/clients/python/): the full connection
  settings.
