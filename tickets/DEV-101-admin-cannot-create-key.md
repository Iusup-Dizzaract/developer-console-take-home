# DEV-101 · Admin can't create an API key

**Type:** Bug · **Reported by:** QA · **Priority:** High

## Steps

1. Open Polarfox Console as **Adam Reyes (Admin)**.
2. Go to **API keys**.

## Actual

There is no **Create key** button.

## Expected

An Admin can create keys. Backend confirmed that the API allows it for Adam:
`POST /v1/keys` with his token returns 201.

## Notes

Olivia (Owner) sees the button. Checked on Polarfox only.

**Triage (dev on duty):** the button sits behind a role check in
`keys-page.tsx`, looks like `admin` was simply left out. Should be a one-line
fix.
