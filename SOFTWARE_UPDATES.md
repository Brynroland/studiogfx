# Graphics Studio software updates

Graphics Studio update packages replace only the installed application archive
(`resources/app.asar`) and its matching unpacked native resources. They do not
replace Electron's `userData` directory, so workspaces, settings, and operator
profiles remain in place. Update packages can be installed regardless of the
installed application version, but must match the installed edition. Since
older packages can also be installed, verify the package version and release
notes before continuing.

## Build an update package

1. Finish and test the changes you want to ship.
2. Bump the project version in both package manifests (for example,
   `npm version 1.0.5 --no-git-tag-version`). Do not reuse the installed version.
3. Replace the contents of `release-notes.txt` with the changes in this release.
4. From the project root, build the package for the installed edition:

   ```powershell
   npm run electron:update-package:win
   npm run electron:update-package:win:studio
   npm run electron:update-package:win:designer
   ```

   Run only the command for the edition being shipped. The command builds the
   corresponding Windows application and writes
   `release-updates/GraphicsStudio_Update_<edition>_<version>.zip`.
5. Distribute that ZIP to the target Windows installation using a trusted
   channel. Keep the version, edition, and release notes accurate.

## Install an update

Open **Settings → Software Updates**, drag the ZIP into the drop area or choose
**Browse Files**, review the version and release notes after validation, then
select **Install Update**. The application closes while the installer helper replaces its files and then
reopens. The update helper validates the edition, package layout, version
format, and SHA-256 checksums, and rolls back replaced files if the final
application archive check fails.

The in-app updater is available in packaged Windows installations only. The
installation folder must allow the current Windows user to replace its
application files. If the helper cannot write there, install the same edition's
NSIS setup package instead.

SHA-256 detects damaged or incomplete packages; it does **not** authenticate the
publisher. Only install packages created by you or obtained from a source you
trust. The updater does not download packages or install a different edition.
