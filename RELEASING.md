# Releasing `@mnemogram/sdk`

This repository uses a **conservative, maintainer-driven release path**.

The goal is simple: validated changes can move toward npm publication, but nothing in GitHub should auto-publish a package unexpectedly.

## Principles

- **`main` is the only release source.** Do not publish from feature branches.
- **Every release starts from a reviewed PR.** No direct pushes for version or packaging changes.
- **Validation happens before publication.** Build and packaging checks must pass before any npm publish step.
- **Publishing stays manual.** GitHub Actions may validate and package artifacts, but it must not auto-publish to npm.
- **One version bump per release.** Keep release preparation narrow and auditable.

## Safe release path

1. **Land validated code on `main`.**
   - Open a PR from a feature branch.
   - Run the canonical validation commands for the repo.
   - Do not start release work until the PR is reviewed and merged.

2. **Prepare a dedicated release PR.**
   - Update `package.json` version intentionally.
   - Update any release notes / changelog context if needed.
   - Keep the PR limited to release preparation and related docs.

3. **Run the manual Release Gate workflow.**
   - Trigger **Release Gate** from GitHub Actions on the release candidate commit.
   - The workflow installs dependencies, builds the package, creates an npm tarball with `npm pack`, and uploads that tarball as an artifact.
   - Treat this workflow as the authoritative pre-publish check.

4. **Review the release artifact.**
   - Confirm the generated tarball only contains the intended package contents.
   - Verify the version, entry points, and generated `dist/` outputs are correct.
   - If anything looks wrong, fix it in a PR and rerun the Release Gate.

5. **Publish manually from a trusted maintainer environment.**
   - Use a maintainer-controlled machine/session.
   - Authenticate to npm with the appropriate account and OTP requirements.
   - Publish intentionally; do not store long-lived publish tokens in GitHub Actions for this repo.

6. **Tag and verify after publication.**
   - Create a Git tag/release matching the published version.
   - Confirm the package is installable from npm.
   - Record any follow-up fixes as separate issues rather than patching the release ad hoc.

## Why publication is manual

Automatic npm promotion is intentionally avoided here because this SDK is still hardening its CI, security, and maintainer workflow. A manual publish step keeps the final promotion decision explicit while still letting GitHub Actions enforce repeatable build/package validation.

If the repo later adopts guarded npm automation, it should require:

- protected release workflow permissions
- a dedicated trusted environment
- explicit maintainer approval before publish
- artifact validation before the publish job

Until then, **manual publish after a successful Release Gate run is the supported path.**
