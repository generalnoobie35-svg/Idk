# Build NEXUS on an Android phone (no PC required)

This repository includes a GitHub Actions workflow that builds a debug APK in GitHub's cloud.
You do not compile the APK on the Moto G22 itself.

## One-time setup

1. Sign in at https://github.com/ in your phone browser.
2. Create a repository named `NEXUS-Carpathian-Outpost`.
3. Upload the contents of this ZIP (not the ZIP file itself) to the repository.
   Make sure the `.github/workflows/android-apk.yml` file is included.
4. Commit the upload to the `main` branch.

## Build the APK

1. Open the repository on GitHub.
2. Tap **Actions**.
3. Select **Build NEXUS Android APK**.
4. Tap **Run workflow** and confirm.
5. Wait for the workflow to finish successfully.
6. Open that workflow run and scroll to **Artifacts**.
7. Download `NEXUS-debug-APK`, extract it, then tap `app-debug.apk` to install.

Android may ask you to allow installation from your browser or file manager. Only install
APKs you built yourself and trust. A debug APK is for testing, not Play Store publishing.

## If the build fails

Open the failed Actions run and expand the red step to see the error. Copy the error text
into ChatGPT and ask for a fix. Do not delete the workflow or generated project files unless
the error specifically requires it.

## Updating the game

Upload changed source files to GitHub and commit them. A push to `main` automatically starts
another APK build. You can also run the workflow manually from the Actions tab.
