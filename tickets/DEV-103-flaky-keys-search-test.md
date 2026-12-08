# DEV-103 · Flaky e2e test: keys search

**Type:** Tech debt · **From:** Frontend lead

`e2e/keys.spec.ts › search narrows the list as you type` fails in roughly one
of three CI runs, on either brand. A re-run usually passes, so people just
re-run the pipeline. I have also seen `shows the first page and loads the rest`
fail once or twice.

My guess is the CI runners are slow and the test doesn't wait long enough, so
a longer timeout or a retry should do. Please make CI reliable again.
