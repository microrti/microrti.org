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
`check-config` refuses the same directories, also with exit status 2, without creating anything: it
writes a hidden test file in the directory, or in the nearest parent that exists, and removes it. Run it as the user the RTI will run as, since the answer holds for the user who runs the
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

## Try it

A federate starts a save with Request Federation Save (4.19) and a restore with Request Federation Restore
(4.27). The RTI then calls each joined federate back, and each one saves or restores its own state and
says when it is done. This Python program does both, on its own, for the federation execution `Lunch`.
It ran with version 0.5.0 of the [Python client](/docs/clients/python/). It reads its FOM module from
`Chat.xml` in its working directory; the
[FOM module of the chat example](https://github.com/microrti/microrti/blob/v0.7.0/crates/microrti-examples/fom/Chat.xml)
will do:

```python
"""Save the federation execution Lunch under a label, or restore it, on a running RTI."""

import sys

from microrti import CallbackModel, FederateAmbassador, ResignAction, RtiAmbassador


class Federate(FederateAmbassador):
    def __init__(self, rti):
        self.rti = rti
        self.done = False

    # Save (4.20 to 4.23): the RTI asks this federate to save its own state, then reports.
    def initiate_federate_save(self, label):
        print("Initiate Federate Save", label)
        self.rti.federate_save_begun()
        self.rti.federate_save_complete()

    def federation_saved(self):
        print("Federation Saved")
        self.done = True

    def federation_not_saved(self, reason):
        print("Federation Not Saved", reason)
        self.done = True

    # Restore (4.27 to 4.32).
    def request_federation_restore_succeeded(self, label):
        print("Confirm Federation Restoration Request: succeeded", label)

    def request_federation_restore_failed(self, label):
        print("Confirm Federation Restoration Request: failed", label)
        self.done = True

    def federation_restore_begun(self):
        print("Federation Restore Begun")

    def initiate_federate_restore(self, label, federate_name, post_restore_federate_handle):
        print("Initiate Federate Restore", label, federate_name)
        self.rti.federate_restore_complete()

    def federation_restored(self):
        print("Federation Restored")
        self.done = True

    def federation_not_restored(self, reason):
        print("Federation Not Restored", reason)
        self.done = True


action, label, address = sys.argv[1], sys.argv[2], sys.argv[3]
rti = RtiAmbassador()
federate = Federate(rti)
rti.connect(federate, CallbackModel.EVOKED, address)
rti.create_federation_execution("Lunch", "Chat.xml")
rti.join_federation_execution_with_name("cook", "kitchen", "Lunch")
if action == "save":
    rti.request_federation_save(label)
else:
    rti.request_federation_restore(label)
while not federate.done:
    rti.evoke_multiple_callbacks(0.1, 1.0)
rti.resign_federation_execution(ResignAction.NO_ACTION)
rti.destroy_federation_execution("Lunch")
rti.disconnect()
```

Start an RTI with `microrti --listen tcp://127.0.0.1:15164 --save-directory saves`, then save:

```sh
python save_restore.py save before-lunch tcp://127.0.0.1:15164
```

```text
Initiate Federate Save before-lunch
Federation Saved
```

The RTI wrote the file, and said so in its log:

```text
INFO microrti::server: federation saves are written to files directory=saves
INFO microrti::save_store: federation save written federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

Stop the RTI, start it again with the same options, and restore. The program creates `Lunch` again with
the same FOM module and joins it under the same federate type before it asks:

```sh
python save_restore.py restore before-lunch tcp://127.0.0.1:15164
```

```text
Confirm Federation Restoration Request: succeeded before-lunch
Federation Restore Begun
Initiate Federate Restore before-lunch cook
Federation Restored
```

```text
INFO microrti::save_store: federation save read federation=Lunch label=before-lunch file=saves/Lunch.before-lunch.ed230960cb1bb26d8d774bf739d4f41fee196df8c0fbe4a911460726e07966aa.snapshot
```

A restore needs the same situation as at the save: the federation execution created with the same FOM
modules, and as many federates of each federate type joined. The Rust client has the same services, with
the same names in snake case; see [the Rust client](/docs/clients/rust/).

## When a restore is refused

Since version 0.5.0 a save file ends with a checksum, a CRC-32 of every byte before it. The RTI checks it
before it decodes anything. The save format number went from 7 to 8 with it, and has not changed since:
versions 0.5.0 to 0.8.0 all write and read format 8, so a save written by 0.5.0 can be restored by 0.8.0.
A save written by 0.4.0 or 0.4.1 (format 7) cannot be restored by 0.5.0 or any later version: keep the old
server, or save again, if you need it.

A restore is refused through Confirm Federation Restoration Request in these cases:

* the label was never saved;
* the RTI has no `save_directory` and was restarted since the save;
* the file cannot be read: cut short, changed after it was written, or written in another save format;
* the federation execution was created with other FOM modules than at the save;
* the joined federates are not as many of each federate type as at the save.

That callback carries no reason, so the RTI logs one in a warning, with the federate that asked and the
label. Here, in order, the restore of a label that was never saved, of `before-lunch` after its file was
cut to 1 000 bytes, after one bit of it was flipped, from a file written by MicroRTI 0.4.1, with another
FOM module, and with a federate of another type:

```text
WARN microrti::service: federation restore failed session=9fda1eaf0916b854 federation=Lunch federate=cook label=after-lunch reason=federation execution 'Lunch' has no save labelled 'after-lunch'
WARN microrti::service: federation restore failed session=bf2775a6ee39133c federation=Lunch federate=cook label=before-lunch reason=not a readable snapshot: the checksum does not match the content, the snapshot is damaged (CRC-32 80cfb2dc, recorded 7962202c)
WARN microrti::service: federation restore failed session=c8afcbeecd4a5d53 federation=Lunch federate=cook label=before-lunch reason=not a readable snapshot: the checksum does not match the content, the snapshot is damaged (CRC-32 72f62f99, recorded 93801d38)
WARN microrti::service: federation restore failed session=c50d49b67425cb4f federation=Lunch federate=cook label=before-lunch reason=not a readable snapshot: format version 7 instead of 8
WARN microrti::service: federation restore failed session=19ba6d5a48095a37 federation=Lunch federate=cook label=before-lunch reason=the FDD of the federation execution is not the one that was saved
WARN microrti::service: federation restore failed session=39a96fe496b98fad federation=Lunch federate=cook label=before-lunch reason=the joined federates do not match the saved federates in number and type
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
