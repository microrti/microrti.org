---
title: "Operate MicroRTI with an AI agent"
weight: 35
description: "Example prompts for checking a MicroRTI HLA 4 server, listing federates, and observing traffic with microrti-cli and JSON Lines."
---

# Operate MicroRTI with an AI agent

An agent that can run shell commands can use `microrti-cli` to inspect a running RTI. Install
[the CLI](/docs/start/install/) in the agent's environment and give it the RTI address. The prompts
below use the `Chat` federation execution from the [five-minute tour](/docs/start/#see-it-work-in-five-minutes).
They assume the agent runs on the same machine as the RTI, which listens at `tcp://127.0.0.1:15164`.

With `--json`, commands write one JSON object per line to standard output. Check the exit status
before interpreting the output. Status 0 means success, 1 means the command failed, and 2 means
the command line was invalid. Diagnostics go to standard error. A successful `list` or `members`
can have empty output when there are no results.

## Check that the RTI answers

> Run `microrti-cli --rti tcp://127.0.0.1:15164 --json ping`. Report whether the RTI answered and,
> on success, give the service round trip from `round_trip_ms`. On failure, include the exit status
> and summarize the diagnostic.

## List federations and their members

> Run `microrti-cli --rti tcp://127.0.0.1:15164 --json list` and report each federation execution
> with its logical time representation. If `Chat` is listed, run
> `microrti-cli --rti tcp://127.0.0.1:15164 --json members Chat` and report the federate names and
> types. Treat an empty result from a successful command as an empty list.

## Observe chat traffic for ten seconds

> Run `microrti-cli --rti tcp://127.0.0.1:15164 --json monitor Chat --class Communication --seconds 10`.
> Let the observer finish and resign. For each record whose `event` is `interaction`, report
> `parameters.Sender` and `parameters.Message`. If the command succeeds with no interaction records,
> report that no chat messages arrived during the observation window.

`monitor` joins the federation as an observer. For more command options, output examples, and
connection settings, see [Watch and operate a federation](/docs/guides/operate/).
