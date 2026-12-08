# Bank Management System (Educational Demo)

A frontend banking simulation using HTML, CSS, JavaScript, Tailwind CSS (CDN), and browser localStorage. No real banking integration or server-side authentication is provided. Use fictional data and a demo password only.


## Screenshots

### Registration

![Registration interface (earlier UI version)](screenshots/registration.webp)

### Dashboard

![Account dashboard](screenshots/dashboard.webp)

### Banking operations

| Account creation | Withdrawal | Fund transfer |
| --- | --- | --- |
| ![Create account](screenshots/create-account.webp) | ![Withdrawal form](screenshots/withdrawal.webp) | ![Transfer form](screenshots/fund-transfer.webp) |

![Accounts and transaction history](screenshots/transaction-history.webp)

### Profile and project information

![Profile and statistics](screenshots/profile.webp)

![About the educational banking demo](screenshots/about.webp)

![Footer](screenshots/footer.webp)

All balances, account records and bank statistics are illustrative demo data. Contact details in the profile screenshot are masked. The About screenshot shows the initials fallback before team photos are installed. Image files are prepared for upload into the paths above.

## Demo management team

| Name | Fictional demo role |
| --- | --- |
| Krishna Suresh Waghmare | Chief Executive Officer |
| Sayyad Shoaib | Chief Financial Officer |
| Joshi Atharv | Chief Technology Officer |

The roles are fictional and do not imply actual banking qualifications or employment. Profile photos can be added under `assets/team/` using the filenames documented there; initials are displayed if images are missing.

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

Data is local to the browser origin; clearing site data removes it. LocalStorage is editable by the user, so these controls are not production security. Transaction features have not been audited or fully tested. Management-team photos are optional; missing images fall back to initials.

## Repository status

The corrected source files are included in this repository. Authentication logic was tested in a simulated environment; full browser testing is still pending.

## Layout update

Long currency values wrap inside their cards instead of overflowing. The interface labels the application as an educational simulation. Fresh desktop and mobile verification is pending.
