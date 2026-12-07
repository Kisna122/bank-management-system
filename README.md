# Bank Management System (Educational Demo)

A frontend banking simulation using HTML, CSS, JavaScript, Tailwind CSS (CDN), and browser localStorage. No real banking integration or server-side authentication is provided. Use fictional data and a demo password only.


## Visual demonstration

Recommended screenshots: registration/login and the dashboard after a simulated transaction. Use fictional account details only. Actual application screenshots are not yet included.

## Features

- User registration and login
- Account dashboard and simulated banking transactions
- Browser-local data persistence

## Run locally

Extract the project and open its folder in VS Code. Start Live Server, or run `python -m http.server 8000` in the project folder and open `http://localhost:8000`. Use the same browser and URL when registering and logging in. Internet access is needed for CDN styles and fonts. Use localhost or HTTPS for Web Crypto.

## Authentication fixes

- Relative SDK paths for subdirectory hosting.
- Required fields, email normalization, phone and password validation.
- Salted PBKDF2 password hashes for new registrations; old plaintext records are migrated upon successful login.
- Initialization and storage failure handling.

## Limitations

Data is local to the browser origin; clearing site data removes it. LocalStorage is editable by the user, so these controls are not production security. Transaction features have not been audited or fully tested. The original archive also lacks image.png and image2.png used in the About page.

## Repository status

The corrected source files are included in this repository. Authentication logic was tested in a simulated environment; full browser testing is still pending.
