# Instagram from local

`npm run local:up` runs a separate manual social queue. Only posts explicitly
submitted through this local server (marked `local_manual`) are eligible;
imported queues are not automatically published.

Instagram must download media over public HTTPS. For local posts the scheduler
asks the authenticated Mac helper at `/social-media` to copy the approved MP4
snapshot to the configured Droplet over SSH. The helper checks public HTTPS
availability and content length before returning a signed URL. The application
rechecks cancellation and the owner's stop switch before contacting Instagram.

Prepare the Droplet configuration once:

```sh
python3 deploy/setup-local-social-relay.py
ssh -o BatchMode=yes 68.183.179.98 python3 < /tmp/key8-install-local-social-relay.py
```

The generated private configuration is `data/local-social-relay.json` (ignored
by git, mode 0600). It contains the destination and signing secret, not platform
credentials. The Mac helper needs SSH access to that destination. Restart the
helper and local container after changing their code; `docker compose up -d`
alone does not reload a running Node process.

The installer checks nginx and restores its previous configuration if validation
fails. It adds only `/local-social/`, backed by the dedicated key8 Volume.
Links expire after six hours. An hourly cleanup removes staging files older
than 24 hours. This is temporary delivery storage, not a permanent archive.
The separate `posted-archive` directory is unaffected. A 100 MB free-space
reserve is required before uploading.

A failed transfer leaves a retryable failed post with its error. A platform
upload with an ambiguous result is held for review rather than automatically
resent. Do not retry a published or processing post. Instagram confirmation and
a permalink, when supplied, are recorded per platform; Facebook success does
not imply Instagram success.

Validation: `node --test test/social.test.js test/social-relay.test.js`.
