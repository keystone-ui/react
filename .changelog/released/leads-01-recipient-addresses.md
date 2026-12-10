**leads-01: recipients are email addresses, and the field installs on its own as recipient-field**

The composer's To, Cc and Bcc rows hold addresses with a name, not names alone. Suggestions match on either and show both. A pasted list becomes a chip each, an address already in the row isn't added twice, and a chip that isn't an address is underlined in red until you fix it; Send waits for that. The rows moved to `recipient-field.tsx`, which `npx shadcn@latest add https://keystoneui.io/r/recipient-field.json` installs without the rest of the block.
