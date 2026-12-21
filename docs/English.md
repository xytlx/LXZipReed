# XytlxZipReed

Two complementary tools for filenames that survive a trip between systems. Local, bilingual, MIT-licensed. No package installation is needed to use either tool.

## Repair filenames in a mixed-encoding ZIP

Download the raw [XytlxZipReed.html](../XytlxZipReed.html), open it locally with a recent Chrome or Edge browser and switch to **English**. Choose **Try a sample** for a guided example, or open the [practice ZIP](../examples/mixed-names.zip) directly in the app. The latter intentionally contains incompatible paths.

1. Pick a reading for each undecided name. For the practice file, use Chinese GB18030 for the first row and Japanese Shift_JIS for the second. You can select exceptions first, then batch-apply an encoding to remaining undecided rows.
2. Edit relative paths in place. Use **Fix naming issues** to escape reserved names and disambiguate collisions. Verify every path, including folder spellings. Manual folder edits do not move children automatically.
3. Choose **Save new ZIP**. Save the optional JSON name map if needed. It contains original name bytes and may be private. Keep the original archive.

The HTML does not upload your files. It copies compressed bytes and DOS timestamps, writing UTF-8 filenames with fresh headers. Extra fields, permissions, comments and precise timestamps are dropped. Renaming can break internal references. Avoid signed packages and archives that depend on permissions or special metadata.

Supported formats are ordinary single-volume ZIP32 files using Store or Deflate, up to 128 MiB each for input and output, 10,000 entries, 2 MiB of name data, 2,048 bytes and 100 separators per path, and 100,000 separators overall. Complex records may hit limits earlier. No encryption, ZIP64, symlinks, self-extractors, metadata recovery or content validation. Only use trusted files. The application cannot reconstruct text that has already been lost.

## Check a Git project before shipping

With Git and Node.js 20+, run the following in the repository to inspect. Use an absolute path to the CLI if installed elsewhere.

```sh
node bin/xytlxzipreed.mjs --ref HEAD
node bin/xytlxzipreed.mjs --staged --base HEAD
node bin/xytlxzipreed.mjs --ref HEAD --base HEAD~1 --json
```

Use a Git tree (default), the full index or NUL-delimited paths via `--stdin0`. Exit 0 means no reported findings, 1 means findings, 2 means an incomplete scan. Git output is capped at 64 MiB. Baselines compare full snapshots and suppress existing pairs of raw path and rule ID. Changes to details of an already-reported rule on the same path can be suppressed. Omit the baseline for a complete audit. Invalid UTF-8 names are reported in hex. This tool does not rename files, inspect file contents or recursively check submodule contents.

Rules include forbidden characters, device names, trailing spaces/dots, repeated entries and aliases at every directory level. Uppercasing after Unicode normalization and trimming is a heuristic. Component limits are conservatively set to 255 UTF-8 bytes or UTF-16 units. Filesystem-specific behavior, full checkout lengths and link targets are outside the model.

To enable the composite GitHub Action, extract the action-only archive into the repository root or copy `action.yml`, `LICENSE`, `bin/xytlxzipreed.mjs` and `src/paths.mjs` with their hierarchy under `.github/actions/xytlxzipreed/`. Copy [the example workflow](../examples/paths-workflow.yml) into `.github/workflows/paths.yml`. Review existing files before merging. The example compares a pull request against its base. It needs both commits available locally and runs on Linux.

See [contributing](../CONTRIBUTING.md) for builds and tests and [the case study](调研与验证.md) for sources. The optional `node scripts/replay.mjs` fetches rename pairs from two public pull requests. Normal usage does not require that networked test.
