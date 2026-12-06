# Security policy

## Reporting a vulnerability
Please report suspected security problems privately through GitHub's security advisory reporting feature for this repository, if it is enabled. Do not publish passwords, access tokens, private player data, or exploit details in a public issue.

## Project security boundaries
BLOCKWORLD: SURVIVAL is a static browser game hosted on GitHub Pages. It currently has no server-side authentication, multiplayer backend, payment processing, or central player database.

- World saves are stored in the browser's local storage on the player's device.
- Local saves are not encrypted and are not protected from someone with access to that browser profile or device.
- Never place passwords, API keys, payment information, or sensitive personal data in the game or repository.
- The Content Security Policy in the page is defence in depth; it is not a network firewall and cannot make a public website impossible to hack.
- Only trusted collaborators should have write access to the repository.
- Repository owners should enable two-factor authentication and protect the main branch with pull-request review and status checks where those settings are available.
