---
title: "Federation saves"
seoTitle: "HLA federation save and restore on the RTI | MicroRTI"
weight: 14
description: "Where the MicroRTI HLA 4 RTI keeps its part of a federation save: in memory or in files, their names and checksum, and why a restore can be refused."
---

# Federation saves

This page explains where the `microrti` server keeps its part of a federation save, and what a restore
needs. A federate can ask the RTI to save the whole federation execution under a label, and later to restore it
(4.19 to 4.35, see [save and restore](/docs/learn/concepts/#save-and-restore)). Where the RTI keeps its
part of the save depends on `save_directory`.

Without it, the saves stay in the memory of the RTI process and are lost when it stops. The RTI says so
in its log at start, and `check-config` with a comment:

```text
INFO microrti::server: federation saves are kept in memory and lost when the RTI stops: set save_directory to keep them in files
```

```text
# no save_directory: federation saves are kept in memory, lost when the RTI stops
```

With `save_directory` in the RID, or `--save-directory DIRECTORY` on the command line, every save is a
file in that directory, and Request Federation Restore reads it from there, also after the RTI was
stopped and started again. Clause 4.1.2 asks for saves that outlive the federation execution; this is
how the server gives you that.

```toml
save_directory = "/var/lib/microrti/saves"
```

The RTI creates the directory at start, and does not start (exit status 2) when it cannot write in it.
`check-config` refuses the same directories with the same messages and exit status 2, without creating
anything: it writes a hidden test file in the directory, or in the nearest parent that exists, and
removes it. Run it as the user the RTI will run as, since the answer holds for the user who runs the
check. Here `ro` is a directory nobody can write in, and `afile` a file:

```text
microrti: invalid setting `save_directory`: cannot write in the directory ro: Permission denied (os error 13)
microrti: invalid setting `save_directory`: cannot create the directory ro/saves: cannot write in ro: Permission denied (os error 13)
microrti: invalid setting `save_directory`: afile is not a directory
```

The file name is made of the federation execution name and the label, each cut to 40 characters, with
every character other than an ASCII letter, a digit, `-` and `_` replaced by `_`. A SHA-256 of both
follows, so a name chosen by a federate never becomes a path, and two names that look the same once
replaced still get two files. The RTI writes a temporary file and renames it once complete. A new save with the same
name and label replaces the file; the RTI never deletes a save.

Here a small test federate saved the federation execution `Lunch` under the label `before-lunch`, on an
RTI started with `--save-directory saves`:

```text
INFO microrti::server: federation saves are written to files directory=saves
INFO microrti::save_store: federation save written federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

The RTI was then stopped and started again with the same option. The federate created `Lunch` again with
the same FOM module, joined it under the same federate type and asked for a restore of `before-lunch`:

```text
INFO microrti::save_store: federation save read federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

and it received Confirm Federation Restoration Request (success), Federation Restore Begun, Initiate
Federate Restore and Federation Restored. A restore needs the same situation as at the save: the
federation execution created with the same FOM modules, and as many federates of each federate type
joined.

Since version 0.5.0 a save file ends with a checksum, a CRC-32 of every byte before it, and the RTI
checks it before it decodes anything. The format number went from 7 to 8 with it, so a save written by
a 0.4 server cannot be restored by a 0.5 one: keep the old server, or save again, if you need it. A
restore is refused through Confirm Federation Restoration Request when the label was never saved, when
the RTI has no `save_directory` and was restarted since the save, and when the file cannot be read: cut
short, changed after it was written, or written in another save format. That callback carries no reason,
so the RTI logs one in a warning, with the federate that asked and the label. Here, in order, the restore
of a label that was never saved, of `before-lunch` after its file was cut to 1 000 bytes, after one bit
of it was flipped, and from a file written by MicroRTI 0.4.1:

```text
WARN microrti::service: federation restore failed session=a1bd121be94d42b2 federation=Lunch federate=HLAfederate-1 label=after-lunch reason=federation execution 'Lunch' has no save labelled 'after-lunch'
WARN microrti::service: federation restore failed session=24d382077b684c39 federation=Lunch federate=HLAfederate-1 label=before-lunch reason=not a readable snapshot: the checksum does not match the content, the snapshot is damaged (CRC-32 83f35154, recorded 7461636f)
WARN microrti::service: federation restore failed session=064a0694a56a81a2 federation=Lunch federate=HLAfederate-1 label=before-lunch reason=not a readable snapshot: the checksum does not match the content, the snapshot is damaged (CRC-32 502a6f09, recorded 237e05c9)
WARN microrti::service: federation restore failed session=74e3efae0cb75405 federation=Lunch federate=HLAfederate-1 label=before-lunch reason=not a readable snapshot: format version 7 instead of 8
```

The checksum catches accidental damage, such as a bad copy or a change by hand. It does not prove who
wrote the file: anyone who can write in the directory can write a save the RTI accepts, so give the
directory the same protection as the RTI itself.

A save that cannot be written ends with Federation Not Saved, reason `RTI_UNABLE_TO_SAVE`, and a warning
in the log:

```text
WARN microrti::save_store: cannot write the federation save federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot error=Permission denied (os error 13)
```

The files hold the RTI's side only. Each federate saves and restores its own state when the RTI tells it
to.

## Next steps

- [Configure the RTI](/docs/server/configure/): every other setting, and how to check a file with `microrti check-config`.
- [TLS and authorisation](/docs/server/security/): protect a shared RTI.
