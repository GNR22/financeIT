# FinanceIT — Budget & Expense Tracker (first project)

A small PHP + HTML/CSS project to track budgets, allowances, and expenses. This repo contains the static HTML/CSS interface plus PHP scripts that save and display data to a MySQL database.

**Quick summary**
- Language: HTML, CSS, PHP
- Database: MySQL (database name used: `ryandb`)
- Entry page: [FinanceIT/welcome.html](FinanceIT/welcome.html)

**Prerequisites**
- PHP (7.0+ recommended) and MySQL/MariaDB
- Recommended: XAMPP or WAMP (bundles Apache + PHP + MySQL)

**Database setup**
1. Create the database `ryandb` by importing the SQL in [FinanceIT/DATABASE CREATION SCRIPT.txt](FinanceIT/DATABASE%20CREATION%20SCRIPT.txt).
   - Using phpMyAdmin: open `http://localhost/phpmyadmin`, create or import the SQL file.
   - Or using MySQL CLI (example):

```bash
# from a terminal (requires mysql in PATH)
mysql -u root -p < "C:\Ryan Documents\CSC 106\FInanceIT Backup\FinanceIT\DATABASE CREATION SCRIPT.txt"
```

2. Default DB credentials used in the PHP files:
   - Host: `localhost`
   - User: `root`
   - Password: (empty)
   - Database: `ryandb`

Files that contain database connection settings (edit these if you change credentials):
- [FinanceIT/displaybudget.php](FinanceIT/displaybudget.php)
- [FinanceIT/processbudget.php](FinanceIT/processbudget.php)
- [FinanceIT/saveallowance.php](FinanceIT/saveallowance.php)
- [FinanceIT/saveexpenses.php](FinanceIT/saveexpenses.php)
- [FinanceIT/showexpense.php](FinanceIT/showexpense.php)

**Run locally (two simple options)**

Option A — XAMPP/WAMP (recommended for beginners):
- Copy the `FinanceIT` folder into your webserver document root, e.g. `C:\xampp\htdocs\FinanceIT`.
- Start Apache and MySQL from the XAMPP/WAMP control panel.
- Import the database SQL (see Database setup).
- Open in a browser: `http://localhost/FinanceIT/welcome.html` (or `Home.html`).

Option B — PHP built-in server (requires separate MySQL server running):
- Start MySQL (via XAMPP, service, or installed MySQL).
- Open a terminal in the `FinanceIT` folder and run:

```bash
php -S localhost:8000
```

- Visit: `http://localhost:8000/welcome.html`

Notes: PHP built-in server serves PHP files and will execute them, but you still need MySQL running for the app to save/read data.

**Common issues & troubleshooting**
- Forms not saving: ensure MySQL is running and the `ryandb` database exists.
- If pages don't reflect HTML edits: clear browser cache or use `Ctrl+F5`.
- To change DB credentials, edit the top of the PHP files listed above and restart Apache (if using XAMPP/WAMP).
- For more tips, see [FinanceIT/useful commands.txt](FinanceIT/useful%20commands.txt).

**Security note**
This is a beginner project. Do not use `root` with empty password in production. Create a dedicated DB user with a strong password and update the PHP files.

**Next steps you might want**
- I can commit this README for you, or create a `.env`-style configuration file and update PHP files to load credentials from it—tell me which you prefer.

---
Created to help you run and understand your first project. Ask me to add screenshots or a short demo GIF if you want.