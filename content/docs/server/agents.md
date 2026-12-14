---
aliases: ["/docs/guides/agents/"]
title: "Operate MicroRTI with an AI agent"
seoTitle: "Operate an HLA RTI with an AI agent | MicroRTI"
weight: 35
description: "Example prompts for an AI agent that checks a MicroRTI HLA 4 server, lists federates and observes traffic with microrti-cli and its JSON output."
---

# Operate MicroRTI with an AI agent

An AI agent that can run shell commands can use `microrti-cli` to inspect a running HLA RTI and its
federations. [Install `microrti-cli`](/docs/start/install/) in the agent's environment and give it the
URL of the server's [administration API](/docs/reference/admin-api/). The prompts below use the `Chat` federation execution from the
[five-minute tour](/docs/start/tour/). They assume the agent runs on the same
machine as the RTI, started with `--admin-listen 127.0.0.1:15170`, which is the address `microrti-cli`
uses by default. `microrti-cli` is not a federate: whatever the agent reads, it cannot slow the
federation down.

With `--json`, commands print the data of the API unchanged, as JSON; [for scripts and
agents](/docs/server/operate/#for-scripts-and-agents) describes the format, the errors and the exit
statuses.

An agent that runs as the user who started the RTI needs no token option: `microrti-cli` finds
[the token the RTI generates](/docs/server/security/#the-token-the-rti-generates). That token also lets
the agent act. If the agent must only read, start the RTI
with a reader token and no other, and give the agent that one, in the file named by `--token-file` or in
the environment variable `MICRORTI_TOKEN`:

```sh
openssl rand -hex 32 > reader.token
chmod 600 reader.token
microrti --listen tcp://127.0.0.1:15164 --admin-listen 127.0.0.1:15170 --admin-reader-token-file reader.token
```

Nobody can then resign a federate or destroy anything through the API.

While the agent works, you can watch the same federation in your browser, its actions included, on the
[administration page](/docs/server/admin-page/).

## Discover the tool

> Run `microrti-cli describe --offline` and read the JSON it prints. It lists every command with its
> arguments, options and help, the exit statuses and the environment variables. Use it to choose the
> commands for the next tasks instead of guessing their options.

## Check that the RTI answers

> Run `microrti-cli --json ping`. Report whether the API answered and, on success, the server's `name`,
> `version` and the time in `server_ms`. On failure, include the exit status and the `hint` of the
> error object.

## List federations and their federates

> Run `microrti-cli --json federations list` and report each federation execution with its
> `time_representation` and number of `federates`. If `Chat` is listed, run
> `microrti-cli --json federates list Chat` and report the `name`, `type` and `host` of each federate.
> An empty `items` list means there are none.

## Observe chat traffic for ten seconds

> Run `microrti-cli --json federation watch Chat --class Communication --seconds 10`. Each line is one
> record. For each record whose `kind` is `interaction`, report `parameters.Sender.decoded.text` and
> `parameters.Message.decoded.text`. If the command succeeds with no interaction records, report that no
> chat messages arrived during the observation window.

## Look for trouble

> Run `microrti-cli --json events --level warn --limit 20` and group the events by `kind`. For each
> `service_exception`, give `details.service_exception.service`, `details.service_exception.exception`
> and the `hint` when there is one. Then, for each federate of `Chat`, run
> `microrti-cli --json federate perf Chat <handle>` and report any federate whose `status.performance` is
> not `ok`, with its `status.reason`.

`chat` raises `FederationExecutionAlreadyExists` and `FederatesCurrentlyJoined` in normal use, when it
tries to create a room that exists or to destroy one that others still use: an agent that reports them
is right, but they are not faults. Actions such as `federate resign` and `federation destroy` need
`--yes` and the admin token, which the agent has unless you gave it a reader token; leave them out of a
prompt unless you want the agent to take them. For more commands, output examples and the format of the
API, see [Watch and operate a federation](/docs/server/operate/).

## Next steps

* [Watch and operate a federation](/docs/server/operate/): every command of `microrti-cli`, with its output.
* [The administration API](/docs/reference/admin-api/): the operations and the format behind `--json`.
* [TLS and authorisation](/docs/server/security/#protect-the-administration-api): tokens for an agent that
  must only read.
* [Logs and troubleshooting](/docs/server/logs-and-troubleshooting/): what the server's own log says.
