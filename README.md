# LXZipReed

**0.2.1**  In the offline page, press **Alt + /** to find a button or field. Enter moves focus without activating it. Esc returns to your work. Keyboard focus is easier to see and the page respects reduced motion.


Repair mixed-encoding file names in ZIP archives and export a new copy.

[**Download LXZipReed.html**](https://github.com/xytlx/LXZipReed/releases/latest/download/LXZipReed.html) · [All downloads](https://github.com/xytlx/LXZipReed/releases/latest) · [Chinese guide](README.zh-CN.md)

![The LXZipReed workspace using demonstration data](docs/preview.png)

## Getting started

Save **LXZipReed.html** and open it in a recent desktop version of Edge or Chrome. The source ZIP is for developers. The interface starts in English. Switch to Simplified Chinese in the app. If local preference storage is unavailable, the switch works for the current session.

1. Select **Try a sample** or drop one ZIP file into the app. The [practice ZIP](examples/mixed-names.zip) intentionally includes incompatible filenames. Open it inside the app, without extracting it.
2. Check each proposed filename. In the practice file, choose Japanese Shift_JIS for the second row and apply Chinese GB18030 to the remaining undecided names. You can also edit paths individually.
3. Select **Fix naming issues** and check each path before saving the new ZIP. The optional JSON mapping contains the original name bytes. Treat it as private.

The app handles ordinary ZIP32 archives using stored or Deflate entries, up to 128 MiB and 10,000 entries subject to metadata limits. It copies compressed contents and DOS timestamps, with new UTF-8 filename headers. It drops extra fields, comments and permissions. Do not use it on signed software or archives that require special metadata. It does not support encrypted, linked, split or ZIP64 archives.

## For maintainers

The file browser and the repository checker are separate tools. The [command-line guide](docs/English.md) explains how to check new filenames before merging changes. The optional LXZipReed-Action.zip contains the local action and its sample workflow. Inspect existing paths before merging the extracted directory.

## Verification and support

The latest release provides the downloadable files and SHA256SUMS.txt. Keep the old version and export important data before upgrading. Check the new copy before retiring the previous one. For bug reports, include a small synthetic example and the app version. Never post private files or credentials.

[Build and test](docs/verification.md) · [Release notes](CHANGELOG.md) · [Rights and credits](RIGHTS.md) · [MIT license](LICENSE)
