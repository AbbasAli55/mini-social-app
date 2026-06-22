# Mini Social App

A small social media demo app built with HTML, CSS, JavaScript, Node.js, Express, and MySQL.

## Project Structure

- `Frontend-file/` - frontend HTML, CSS, JavaScript, and image assets
- `backend file/` - Express API server and MySQL database file
- `backend file/database.sql` - database schema and seed data
- `package.json` - Node.js dependencies and start command

## Run Locally

1. Start XAMPP Apache and MySQL.
2. Import `backend file/database.sql` into MySQL.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the backend:

   ```bash
   npm start
   ```

5. Open the frontend:

   ```text
   http://localhost/social%20media/Frontend-file/index.html
   ```

## API

- `GET /api/health`
- `GET /api/user/:id`
- `POST /api/user/:id/follow`
- `GET /api/posts`
- `POST /api/posts`
- `POST /api/posts/:id/like`
- `POST /api/posts/:id/comments`
