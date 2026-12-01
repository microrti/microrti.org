# microrti.org

The static site of [MicroRTI](https://github.com/microrti/microrti), served at https://microrti.org.

- `site/`: the files served, as they are (no build step).
- `tools/deploy.sh`: copies `site/` to the web server and checks the live site; `--dry-run` lists the
  files. The server it publishes to is described in `tools/deploy.env`, which is not in the repository
  (see `tools/deploy.env.example`).

The site content is under the Apache License, Version 2.0, like MicroRTI.
