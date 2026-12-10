# Security policy

## Scope

Motion Studio is a static page (`index.html` and the files in `site/`) that runs in the browser from `file://`, with no server, no accounts and no network requests. The scripts in `scripts/` and `source/` run locally, on your own machine, to check the page and to render the clips and reels.

A security problem can be, for example:

- Code on the page that runs content from outside the repository, or that reads local files it does not need.
- A script that runs a command, writes a file or opens a browser in a way that can harm the machine that runs it.
- A vendored library in `site/vendor/` with a known vulnerability that affects how the page uses it.

## Supported version

Only the latest [release](https://github.com/Dor5hacham/claude-motion-studio/releases/latest) and the `main` branch get security fixes.

## Report a vulnerability

Report it privately through GitHub's private vulnerability reporting: open the [Security tab](https://github.com/Dor5hacham/claude-motion-studio/security) of the repository and select "Report a vulnerability", or go directly to the [new advisory form](https://github.com/Dor5hacham/claude-motion-studio/security/advisories/new). Do not open a public issue for a vulnerability.

Tell what the problem is, which file and version it affects, and how to reproduce it. I maintain this repository from time to time, so an answer can take some time. When a fix is ready, it goes into a new release, and the advisory gives credit to the reporter unless the reporter asks not to be named.
