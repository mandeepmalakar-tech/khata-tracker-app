# Khata Tracker App

A simple digital khata (ledger) to track udhaar: who you gave money to, who you took from, and how much is pending. A replacement for the copy and pen.

Built with the MERN stack.

## Why

Every home and small shop keeps udhaar on paper. Pages get lost, entries get disputed, and nobody remembers what is due. Khata Tracker keeps it all in one place with an automatic balance for every person.

## Features (MVP)

- **Authentication**: register and login with JWT
- **Parties**: add the people you have udhaar dealings with (name and phone)
- **Entries**: record money you gave (`GAVE`) or got (`GOT`) with amount, note, date and due date
- **Paid mark**: mark an entry as paid when it is settled
- **Balance**: per-party balance calculated from entries, plus total to receive and total to pay on the dashboard
- **Due dates**: overdue entries are highlighted so nothing slips
- **WhatsApp reminder**: one tap opens WhatsApp with a ready-made reminder message for the party

## Tech Stack

| Layer    | Tech                                  |
|----------|---------------------------------------|
| Frontend | React, Tailwind CSS                   |
| Backend  | Node.js, Express                      |
| Database | MongoDB, Mongoose                     |
| Auth     | JWT, bcrypt                           |
| Testing  | Jest, Supertest                       |

## Architecture

![Khata Tracker architecture](./khata_tracker_architecture.png)

## Data Model

```
User   -> name, email, password (hashed)
Party  -> user, name, phone
Entry  -> user, party, type (GAVE | GOT), amount, note, date, dueDate, isPaid
```

Balances are never stored. They are calculated from entries, so edits and deletes can never leave them out of sync. Amounts are stored as integers (paise) to avoid floating point errors.

## API

| Method | Endpoint                  | Description                         |
|--------|---------------------------|-------------------------------------|
| POST   | `/api/auth/register`      | Create account                      |
| POST   | `/api/auth/login`         | Login and receive JWT               |
| POST   | `/api/parties`            | Add a party                         |
| GET    | `/api/parties`            | List parties with balances          |
| DELETE | `/api/parties/:id`        | Delete a party                      |
| POST   | `/api/entries`            | Add an entry                        |
| GET    | `/api/entries?party=ID`   | List entries of a party             |
| PATCH  | `/api/entries/:id/paid`   | Mark an entry as paid               |
| DELETE | `/api/entries/:id`        | Delete an entry                     |
| GET    | `/api/summary`            | Total to receive and total to pay   |

All routes except register and login require a valid JWT, and users can only access their own data.

## WhatsApp Reminder

No paid API is needed. The app builds a `wa.me` link with a pre-filled message:

```js
const msg = `Namaste ${name} ji, aapka Rs.${amount} baaki hai. Kripya jaldi de dein. Dhanyavaad!`;
const link = `https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`;
```

## Project Structure

```
khata-tracker-app/
├── server/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   └── app.js
└── client/
    └── src/
        ├── pages/
        ├── components/
        └── api/
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Setup

```bash
# clone
git clone https://github.com/mandeepmalakar-tech/khata-tracker-app.git
cd khata-tracker-app

# backend
cd server
npm install
cp .env.example .env   # then fill in the values
npm run dev

# frontend (new terminal)
cd client
npm install
npm run dev
```

### Environment Variables

Create `server/.env`:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
```

Never commit your `.env` file.

## Running Tests

```bash
cd server
npm test
```

## Roadmap

- [ ] Hindi / English toggle
- [ ] PWA with offline support
- [ ] PDF statement export per party
- [ ] Shopkeeper mode with multiple customers
- [ ] Deployment (Render + Vercel)

## Author

Built by Mandeep as a small, practical full-stack project.

## License

MIT
