# Security Policy

## Reporting a Vulnerability

To report a vulnerability, please open a private vulnerability report at https://github.com/rollup/rollup/security.

We recommend always using the latest versions of Rollup and its official plugins to ensure your application remains as secure as possible.

## Generated code

The security boundary of Rollup is the code it generates: if Rollup's own transformations introduce a security problem into the generated code that was not present in the sources, we treat that as a vulnerability. Such reports should come through the private channel above.

Generated code trusts the document it runs in. In particular, when `amd`, `iife`, `umd` or CommonJS output runs in a browser, `import.meta.url` and emitted file URLs depend on the document base URL at runtime. Attacks that rely on injecting `<base>` elements into a page are therefore the responsibility of the embedding application. See [File URLs](https://rollupjs.org/plugin-development/#file-urls) for details and mitigations.

## The Rollup process

When running Rollup, everything beyond the generated code is best effort: keeping generated files inside the output directory, and not crashing or running out of memory on arbitrary input. Symlinks in the output location are followed, and certain inputs can terminate the process. We accept reports about such failures and assess them case by case; depending on the impact and the scope, we usually do not treat them as security vulnerabilities. Configuration files and plugins are trusted code and run with the full permissions of the process.

## Running Rollup on untrusted input

Rollup is a build tool, not a sandbox. If you bundle code you did not write — pull requests from forks, package scanners, bundling services, REPL backends — you have to assume that Rollup can be crashed or made to exhaust memory, can read files the process can read, and can write outside the output directory. Isolating the build and bounding its resources is the responsibility of the application that runs Rollup. See [Security](https://rollupjs.org/security/) for what that requires.
