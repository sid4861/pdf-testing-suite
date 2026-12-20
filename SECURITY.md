# Security Policy

## Supported versions

Only the latest version on the `main` branch gets security fixes.

| Component                          | Supported |
| ---------------------------------- | --------- |
| Web app (`/`)                      | ✅ latest |
| Node CLI (`pdfsuite-cli`, `/cli`)  | ✅ latest |
| Python CLI (`pdfsuitepy`, `/cli-py`) | ✅ latest |

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Report it privately through GitHub instead:

1. Go to the repository's **Security** tab.
2. Click **Report a vulnerability**.
3. Describe the issue, how to reproduce it, and its impact.

You should get a first response within 7 days. Once a fix is ready, it will be
released and the advisory published, with credit to you unless you prefer to
stay anonymous.

## Scope

In scope: code in this repository, including the web app, both CLIs and the
scripts in `tools/`.

Out of scope: issues in third-party dependencies that are already tracked
upstream (Dependabot will raise those), and reports that need physical access
to a user's machine.
