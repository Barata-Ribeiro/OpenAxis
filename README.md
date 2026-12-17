<div align="center">
    <img alt="The main logo of OpenAxis" width="400" src="public/images/logo.svg" title="OpenAxis ERP Logo"/>
</div>

<p>
    <strong>OpenAxis ERP</strong> is a modern, full-stack Enterprise Resource Planning system built with Laravel and React. It provides comprehensive business management tools including inventory control, financial management, sales and purchasing workflows, and client relationship management.
</p>

**⚠️ Development Notice:** This project is under active development. The current version may contain bugs and incomplete features. Use at your own risk.

## 📚 Features

- **Product catalog** — Manage products, images, categories, units of measure, and suppliers.
- **Inventory** — Record receipts, issues, and returns by batch and storage location. Monitor expiration dates, stock value, and movement trends.
- **Cash flow** — Track income and expenses, review daily totals for a selected period, and record payments against outstanding bills.
- **Service scheduling** — Book, confirm, complete, or cancel appointments. OpenAxis prevents overlapping bookings for the same staff member.
- **Access control** — Create custom roles and assign permissions to control which records users can view or change.

## 🚀 Built With

| Area                     | Technologies                                  |
| ------------------------ | --------------------------------------------- |
| Backend                  | PHP, Laravel 13, Laravel Fortify              |
| Frontend                 | Inertia.js 3, React 19, TypeScript            |
| User interface           | Tailwind CSS 4, React Aria Components, Lucide |
| Tables and charts        | TanStack Table, TanStack Charts               |
| Build tools              | Vite, Vite+                                   |
| Testing and code quality | Pest, Larastan, Laravel Pint                  |

## 🛠️ Project Setup

### Prerequisites

- PHP 8.5 or higher
- Composer 2.x
- Node.js (25.x or higher)
- Vite Plus (Vite+ Global CLI)
- pnpm, Yarn or npm
- SQLite (default) or MySQL/PostgreSQL
- Laravel CLI

### Installation

1. **Clone the repository**

    ```bash
    git clone https://github.com/Barata-Ribeiro/OpenAxis.git
    cd OpenAxis
    ```

2. **Install dependencies and setup**

    ```bash
    composer setup
    ```

    This command will:
    - Install PHP dependencies
    - Copy `.env.example` to `.env`
    - Generate application key
    - Run database migrations
    - Install Node.js dependencies
    - Build frontend assets

3. **Configure environment**

    ```bash
    # Edit .env file with your settings
    cp .env.example .env
    php artisan key:generate
    ```

4. **Run database migrations and seeders (optional)**
    ```bash
    php artisan migrate:fresh --seed
    ```

### Development

**Start the development server:**

```bash
composer dev
```

This starts:

- Laravel development server
- Vite development server for the frontend assets

You can now access the application in your browser at `http://localhost:8000` (Laravel) and `http://localhost:5173` (Vite). If using HERD, the ports may differ, so check the HERD interface for the correct URLs.

### Testing

**Run all tests:**

```bash
composer run test
```

**Run specific test file:**

```bash
php artisan test tests/Feature/ExampleTest.php
```

**Run with filter:**

```bash
php artisan test --filter=testName
```

### Code Quality

**Format PHP code:**

```bash
composer lint
```

**Format JavaScript/TypeScript code:**

```bash
# Use the package manager you prefer (pnpm, Yarn, or npm)
pnpm check:fix
# or
yarn check:fix
# or
npm run check:fix
```

**Build Project:**

```bash
pnpm build:ssr
# or
yarn build:ssr
# or
npm run build:ssr
```

## 🗂️ Folder Structure

```text
OpenAxis/
├── app/
│   ├── Actions/                Business operations
│   ├── Http/Controllers/Erp/   Controllers grouped by ERP module
│   ├── Http/Requests/          Request validation
│   └── Models/                 Eloquent models and relationships
├── config/                    Application and package settings
├── database/                  Migrations, factories, and seeders
├── public/                    Web entry point and static assets
├── resources/
│   ├── css/                   Stylesheets
│   ├── js/
│   │   ├── components/        Reusable React components
│   │   ├── hooks/             Custom React hooks
│   │   ├── layouts/           Shared page layouts
│   │   └── pages/erp/         Inertia pages grouped by ERP module
│   └── views/                 Blade templates
├── routes/                    Web, ERP, settings, channel, and console routes
└── tests/                     Architecture, feature, and unit tests
```

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the [issues page](https://github.com/Barata-Ribeiro/OpenAxis/issues) if you want to contribute.

## 📜 License

This project is free software available under the [GPLv3](LICENSE) license.
