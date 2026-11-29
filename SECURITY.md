# Security Rules

- Never use or expose the Supabase service_role key.
- Never commit `.env` files or secret keys.
- Render user text as plain text only. Never use `dangerouslySetInnerHTML`.
- Only accept `http://` and `https://` links.
- Open external links with `target="_blank"` and `rel="noopener noreferrer"`.
- Birth certificates and ID documents must never be public by default.
- Always warn users not to link birth certificates or ID documents publicly.
- Do not add npm packages without explaining why.
