# Contributing to XytlxZipReed

欢迎用中文或英文反馈。Please use a **synthetic** example. Real file paths, name maps and ZIP archives may reveal private information.

1. State the OS, browser or Git and Node versions, the steps, and what you expected.
2. For ZIP issues, include the writer name, whether names were marked UTF-8, and a short invented filename. Please avoid attaching unknown binaries or original documents.
3. For rule changes, provide a failing case and a nearby case that must stay valid. Keep Chinese and English messages together.
4. Edit `src/` and `ui/`, then run `node scripts/build.mjs`. Commit both source and generated files. Never edit the standalone HTML by hand.
5. Run `node --test`, `node scripts/build.mjs --check` and `python scripts/interop.py`. Run the optional browser test when changing the UI. State which environments you tested.

Keep the offline program independent of remote code, fonts, telemetry, storage services and account login. CLI diagnostics must never execute or interpolate user paths in a shell.

Submit only material you can share under the [MIT license](LICENSE).
