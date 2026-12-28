---
title: "FOM modules named by URL"
seoTitle: "HLA FOM modules by URL: what the RTI reads | MicroRTI"
weight: 12
description: "Which FOM modules and MIMs named by URL the MicroRTI HLA 4 RTI reads: every URL, none, or one directory, with limits, time-outs and error messages."
---

# FOM modules named by URL

This page is for the operator of a `microrti` server who decides which FOM modules federates may have
the RTI read, and where from. Create Federation Execution and Join Federation Execution take FOM modules ([what a FOM module is](/docs/learn/fom/)), and Create also takes a MIM.
Over the Federate Protocol a federate gives each module in one of three ways (12.13.3.3): its content, a
Zip archive of it, or a URL. The MicroRTI clients send the content: `FomModule::file` in Rust, a path in
Python, a path, a `file:` URI or a `jar:` URL in Java, and a path or a `file:` URI in C++ read the file on
the federate's machine. A
federate that names a module by URL instead (`FomModule::url` in Rust, `FomModule.url` in Python, an
`http:` or `https:` URL in Java and C++, or Pitch FedProClient when it cannot find the file itself) has the RTI
read it. Four keys decide what the RTI reads and how:

| Key | Option | Default | Meaning |
| --- | --- | --- | --- |
| `fom_urls` | `--fom-urls` | `"all"` | `"all"` reads every `file:`, `http:` and `https:` URL, wherever it leads; `"none"` reads none, and federates send the content |
| `fom_url_directory` | `--fom-url-directory` | none | reads only the regular files of this directory, named by `file:` URLs; cannot be set together with `fom_urls` |
| `fom_url_timeout` | `--fom-url-timeout` | 30 | seconds that all the modules one call names by URL may take together, from the wait for a free reader to the end of the last download; at most 3600, fractions allowed |
| `fom_url_root_certificates` | `--fom-url-root-certificates` | none | PEM file of the certificates that `https:` servers are verified against, in place of the trust store of the system |

A command line option replaces the choice of the file: `--fom-urls none` on a RID that sets
`fom_url_directory` gives `fom_urls = "none"`, and the reverse works too. Giving both options on one
command line is an error.

## Every URL (the default)

By default the RTI reads what the URL names: a file of its own machine, or a document that it downloads.
The log says so at start, as an `info` line on a loopback listener and as a warning on a listener that
other hosts can reach (see [Install and run the RTI](/docs/start/install/#start-the-rti)), and
`check-config` prints:

```text
fom_urls = "all"
# FOM modules and MIMs named by file:, http: or https: URL are read wherever they are: restrict with fom_urls = "none" or fom_url_directory
fom_url_timeout = 30
# no fom_url_root_certificates: https servers are verified against the trust store of the system
```

A designator must be a URL with one of the three schemes. A file name or a path alone is refused, and so
is a `file:` URL of a relative path, since there is no directory it could be relative to:

```text
CouldNotOpenFOM: could not open FOM module 'Chat.xml': not a URL: write a file:, http: or https: URL, or send the content of the module
CouldNotOpenFOM: could not open FOM module 'file:Chat.xml': the file URL names a relative path: write the absolute path, as in file:///directory/module.xml
```

A Rust federate that created a federation execution with `FomModule::url` got these answers from an RTI
with the default settings. The directory `/srv/fom` stands for the one used in the test, and a Python
`http.server` served the files of that directory on port 58302:

| Designator | Result |
| --- | --- |
| `file:///srv/fom/Chat.xml` | read |
| `http://127.0.0.1:58302/Chat.xml` | downloaded and read |
| `Chat.xml`, `/srv/fom/Chat.xml` | `CouldNotOpenFOM`: `not a URL: ...`, as above |
| `file:Chat.xml` | `CouldNotOpenFOM`: `the file URL names a relative path: ...`, as above |
| `file:///srv/fom/Missing.xml` | `CouldNotOpenFOM`: `No such file or directory (os error 2)` |
| `file:///etc/hosts` | `ErrorReadingFOM`: `not a well-formed XML document at line 1, column 1; the RTI quotes nothing of a module it read by URL` |
| `file://fileserver/share/Chat.xml` | `CouldNotOpenFOM`: `the file URL names the host 'fileserver', which is not the RTI host` |
| `http://127.0.0.1:58302/Missing.xml` | `CouldNotOpenFOM`: `the server answered with the HTTP status 404` |
| `http://127.0.0.1:1/Chat.xml` | `CouldNotOpenFOM`: `the connection failed: connection refused` |
| `https://localhost:58481/Chat.xml`, a server whose certificate the RTI does not trust | `CouldNotOpenFOM`: `the certificate of the server is not trusted, or not valid for its name` |
| `ftp://127.0.0.1/Chat.xml` | `CouldNotOpenFOM`: `the URL scheme 'ftp' is not supported: the RTI reads file:, http: and https: URLs` |

An answer never quotes what the RTI read: an error in a document read by URL gives its line and column,
not its content. The full message goes to the log at `debug`, in a line `the module named by URL in
full`. At `info` the log has one line per call that reads URLs:

```text
INFO microrti::service: reading the FOM modules named by URL session=361680123a34b246 service="Create Federation Execution" count=1 urls=http://127.0.0.1:58302/Chat.xml
```

A user name and password written in a URL (`http://user:secret@host/...`) are masked as `***` there, in
the exceptions (`could not open FOM module 'http://***@127.0.0.1:1/Chat.xml'`) and in the MOM. The RTI
connects to `http:` and `https:` servers directly: it does not use the proxy settings of the environment
(`HTTP_PROXY` and the like). It follows at most 5 redirections, never from `https:` to `http:`, and
checks an `https:` server against the trust store of the system, unless `fom_url_root_certificates`
names other certificates. With a certificate authority made for the test, given as
`--fom-url-root-certificates ca.pem`, a module served over `https:` with a certificate it had signed was
read.

## Limits on reading

Reading by URL is bounded, and it never holds up the RTI: other federates are served while a call waits
for its modules.

* One call reads at most 64 URLs. A Create Federation Execution that named 65 was refused as a whole:
  `CouldNotOpenFOM`: `more than 64 modules named by URL in one call: this one is not read`, for the 65th.
* A module read by URL may have at most 8 MiB (8 388 608 bytes), and all the modules of one call 16 MiB
  together. A larger one is `ErrorReadingFOM`, here a file of 9 MiB:
  `the module is larger than 8388608 bytes`. A module sent by content, or as a Zip archive, may have up
  to 64 MiB, also once unzipped.
* All the modules of one call share one time limit, `fom_url_timeout`. With `--fom-url-timeout 2` and a
  server that accepted the connection but never answered, Create Federation Execution failed after
  2.02 seconds with `CouldNotOpenFOM`: `no answer within the time limit of the call (2s)`.
* The RTI reads for at most 8 calls at once. The others wait for a free reader, within their own time
  limit. The calls of one connection are read one at a time, but a program that opens eight connections can
  keep the 8 readers busy and make the others wait until their limit; there is no limit per address.

Calls of one federate are carried out in order, so a call that waits for its modules also delays the
next call of that federate.

## No URL

`fom_urls = "none"` (or `--fom-urls none`) refuses every module named by URL, and every federate has to
send its modules by content. This was the default of versions 0.4.0 and 0.4.1. The answer is the same
for every designator:

```text
CouldNotOpenFOM: could not open FOM module 'http://127.0.0.1:58302/Chat.xml': the RTI reads a module named by URL only from the files its operator makes available, and this URL names none of them; send the content of the module instead
```

The log says at start:

```text
INFO microrti::server: FOM modules and MIMs named by URL are refused, federates send their content
```

## One directory

To let federates name modules that live next to the RTI, and nothing else, put the files in one
directory and give it to the RTI:

```toml
fom_url_directory = "foms"
```

or `--fom-url-directory foms` on the command line. The directory must exist. The RTI then reads the
regular files in that directory and its subdirectories, named by `file:` URLs. A relative URL, such as
`file:Chat.xml`, is relative to the directory, not to the directory the RTI was started from. An
absolute one must lead into the directory. `http:` and `https:` URLs are refused. With the RTI started
with `--fom-url-directory /srv/fom`, the same federate got:

| Designator | Result |
| --- | --- |
| `file:Chat.xml`, `file:sub/Chat.xml` | read from `/srv/fom/Chat.xml` and `/srv/fom/sub/Chat.xml` |
| `file:///srv/fom/Chat.xml`, the absolute URL of the same file | read |
| `Chat.xml` | `CouldNotOpenFOM`: `not a URL: ...` |
| `file:../microrti.toml`, `file:///etc/hosts`, `file:Missing.xml`, `file:hosts.xml` (a symbolic link to `/etc/hosts`), `file:sub` (a directory), `http://127.0.0.1:58302/Chat.xml` | `CouldNotOpenFOM` with the message of `fom_urls = "none"` above |
| `file:notes.txt`, a text file in the directory | `ErrorReadingFOM`: `not a well-formed XML document at line 1, column 1; ...` |

These all get the same answer: a path with `..`, a symbolic link that leads out of the directory, a
directory, a file the RTI cannot read and a file that does not exist. A federate therefore does not learn
whether a file is there or where the directory is.

`check-config` prints `fom_url_directory` with the other plain keys. Its output then ends, after the
`[admin]` table, with a comment that names the directory with every symbolic link resolved. The start of
the log has the same path in the `directory` field:

```text
# FOM modules and MIMs named by file: URL: only the regular files in /srv/fom are read
```

```text
INFO microrti::server: FOM modules and MIMs named by file: URL are read from this directory only directory=/srv/fom
```

### Files to keep out of the directory

Any federate that reaches the RTI can read, as a FOM module, every regular file of the directory and of
its subdirectories. A hard link in it is read like any of its files. Keep the directory for FOM modules
and MIMs only, and keep these outside it:

* the RID file, which may hold passwords;
* the TLS certificate chain and its private key (`tls_certificate_chain`, `tls_private_key`);
* the password files (`password_file`, and the `_file` entries of `[authorization.federation_passwords]`);
* the token files of the administration API (`reader_token_file`, `admin_token_file`), and the directory of
  generated tokens (`MICRORTI_TOKEN_DIRECTORY`);
* the federation saves (`save_directory`);
* the MOM service reports (`service_report_directory`);
* the traces and the event log files of the administration API (`trace_directory`, `event_log_directory`).

A file that is not a FOM module is refused as `ErrorReadingFOM`, and the answer quotes none of its
content. A file that happens to be a valid FOM module, though, becomes part of the FDD, which the MOM
shows to the federation execution.

## What a federate can do with URLs

With the default `fom_urls = "all"`, a federate you do not trust can use a URL in three ways:

* It can have the RTI open any file that the RTI's process may read. The content never comes back in a
  message, but the answer tells whether the file exists and whether it is XML
  (`No such file or directory (os error 2)` against
  `not a well-formed XML document at line 1, column 1`). A file that is a valid FOM module becomes part of
  the FDD.
* It can have the RTI send an HTTP request to any address the RTI's host reaches, servers inside its own
  network included. The answer tells whether the connection was refused, got no answer in time, or which
  HTTP status came back.
* With eight connections, it can keep the 8 readers of the RTI busy, so that the modules other federates
  name by URL wait until their time limit (see [limits on reading](#limits-on-reading)).

With authorisation on, the RTI reads nothing for a federate that has not connected with the password. The
authorisation service is asked before the modules of a Create or Join Federation Execution are read, and
again when the service is carried out.

Restrict the reading when federates you do not trust can reach the RTI: a listener on a network that
others share, a port reachable from the internet, or a reverse proxy in front of a loopback listener. The
RTI warns at start when a listener accepts other hosts, but it cannot see the proxy case, where every
connection comes from the loopback interface.

## Mistakes in these settings

Each of these stops `microrti` and `check-config` with exit status 2:

```text
microrti: invalid setting `fom_urls`: `some` is not accepted: all (every file, http and https URL) or none; to read the files of one directory, set fom_url_directory instead
microrti: invalid setting `fom_urls`: cannot be combined with fom_url_directory, which reads the files of one directory only: choose one
microrti: invalid setting `fom_url_directory`: the value is empty: name a directory, or leave the key out so that fom_urls decides
microrti: invalid setting `fom_url_directory`: nothere is not a directory the RTI can use: No such file or directory (os error 2)
microrti: invalid setting `fom_url_timeout`: 0 is not a time in seconds greater than zero
microrti: invalid setting `fom_url_timeout`: 3601 seconds is beyond the limit of 3600 seconds
microrti: invalid setting `fom_url_root_certificates`: Chat.xml: no PEM certificate
```

Modules sent by content or as a Zip archive are read as before, whatever these settings say. An RTI
inside a process (`EmbeddedRti`, see [An RTI inside your process](/docs/clients/embedded/)) reads the
same URLs by default, and has a method to restrict them.

## Next steps

- [Configure the RTI](/docs/server/configure/): every other setting, and how to check a file with `microrti check-config`.
- [TLS and authorisation](/docs/server/security/): protect a shared RTI.
