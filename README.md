# 🍽 Order Desk — Restaurant POS System

A minimal, clean restaurant point-of-sale system built with React, Vite, and Tailwind CSS. Connects to Airtable for live data or runs in built-in demo mode. Designed to be embedded in Google Sites or hosted anywhere.

## ✨ Features

### 🛒 Point of Sale
- Searchable menu grid with category filters
- Multi-item cart with quantity controls and notes
- Order types: Dine-in, Takeaway, Delivery
- Payment methods: Cash, Card, E-wallet
- Philippine Peso (₱) currency formatting
- Printable kitchen receipts (thermal printer-friendly, 80mm)

### 👤 Staff Login
- Numeric PIN keypad for quick sign-in
- Session persistence — no re-login on page refresh
- Per-staff code validation (Airtable or demo codes)
- Active/Inactive access control

### 📊 Staff Dashboard
- Personal sales report with monthly filtering
- Personal order history with status management
- Personal attendance log with monthly filtering

### 🔧 Admin Dashboard (Manager role)
- **Sales Report** — Today's summary (revenue, orders, avg ticket, active staff) + daily breakdown filterable by month
- **Orders** — All orders with search, filter by staff/status, inline status updates
- **Products** — Add/edit menu items (name, price, category, emoji, image URL, description, availability)
- **Staff** — Add/edit staff profiles (name, code, role, position, email, phone, notes, active status) + per-staff sales history + per-staff attendance log

### ⏱️ Attendance
- Clock In / Clock Out buttons in the POS top bar
- Live elapsed time badge (green pulsing indicator)
- Monthly attendance log with days present, total hours, average hours/day
- Admins can view any staff member's attendance from the Staff tab

### ☁️ Airtable Integration
- **Menu** table → POS menu items
- **Staff** table → Login codes, roles, profiles
- **Orders** table → Submitted orders for inventory/sales monitoring
- **Attendance** table → Time-in/time-out records
- Falls back to localStorage demo mode when Airtable isn't configured

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm

### Install & Run

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` by default.

### Build for Production

```bash
npm run build
```

The output is a single `dist/index.html` file with all JS and CSS inlined — ready to embed in Google Sites or serve from any static host.

---

## 🔗 Airtable Setup

1. Open the **Settings** (gear icon) in the POS or Login screen.
2. Enter your **Personal Access Token** and **Base ID**.
3. Set your table names (defaults: `Menu`, `Staff`, `Orders`, `Attendance`).
4. Click **Save**.

### Required Tables

#### Menu
| Field | Type | Notes |
|-------|------|-------|
| Name | Single line text | Item name |
| Price | Number | Price in pesos |
| Category | Single line text | e.g. Coffee, Food, Dessert |
| Description | Long text | Optional |
| Image | Attachment | Optional |
| Emoji | Single line text | Optional, shown when no image |
| Available | Checkbox | Unchecked = hidden from POS |

#### Staff
| Field | Type | Notes |
|-------|------|-------|
| Code | Short text | 4-digit PIN for login |
| Name | Single line text | Full name |
| Role | Single select | `Staff` or `Admin` |
| Position | Single line text | e.g. Server, Cashier |
| Email | Email | Optional |
| Phone | Phone number | Optional |
| Notes | Long text | Optional |
| Active | Checkbox | Unchecked = login blocked |

#### Orders
| Field | Type | Notes |
|-------|------|-------|
| Order Number | Single line text | Auto-generated |
| Staff Code | Short text | Who took the order |
| Staff Name | Single line text | Display name |
| Items | Long text | Serialized item list |
| Subtotal | Number | |
| Total | Number | |
| Payment Method | Single select | Cash, Card, E-wallet |
| Customer Name | Single line text | Optional |
| Order Type | Single select | Dine-in, Takeaway, Delivery |
| Table Number | Single line text | Optional |
| Notes | Long text | Optional |
| Timestamp | Date/time | Auto-set on creation |
| Status | Single select | Pending, Preparing, Ready, Completed, Voided |

#### Attendance
| Field | Type | Notes |
|-------|------|-------|
| Staff Code | Short text | Links to staff member |
| Staff Name | Single line text | Display name |
| Date | Date | YYYY-MM-DD |
| Time In | Date/time | Clock-in timestamp |
| Time Out | Date/time | Clock-out timestamp (blank until clocked out) |

---

## 🏗️ Project Structure

```
src/
├── App.tsx                      # Root: routing, session restore
├── index.css                    # Tailwind + Poppins + custom styles
├── main.tsx                     # Entry point
├── types.ts                     # Shared TypeScript types
├── utils/
│   └── money.ts                 # PHP currency formatter (₱)
├── lib/
│   ├── airtable.ts              # Airtable API client + demo mode fallback
│   └── session.ts               # localStorage session persistence
└── components/
    ├── StaffLogin.tsx            # PIN keypad login screen
    ├── POS.tsx                   # Main point-of-sale (menu + cart + checkout)
    ├── OrderSuccess.tsx          # Post-order modal with print receipt
    ├── ClockStatus.tsx           # Clock in/out widget for POS top bar
    ├── Admin.tsx                 # Admin dashboard (tabs: sales, orders, products, staff)
    ├── StaffDashboard.tsx        # Staff dashboard (tabs: sales, orders, attendance)
    ├── StaffManager.tsx          # Admin: staff listing + editor + per-staff sales/attendance
    ├── MenuManager.tsx           # Admin: product listing + editor
    ├── DailySalesSummary.tsx     # Reusable: today's stats + daily/monthly sales table
    ├── AttendanceView.tsx        # Reusable: attendance log with monthly filter
    └── SetupPanel.tsx            # Airtable configuration modal
```

---

## 👥 Demo Credentials

When Airtable is not configured, the app runs in demo mode with these codes:

| Code | Name | Role |
|------|------|------|
| `1001` | Alex Rivera | Admin |
| `1002` | Jamie Chen | Staff |
| `1003` | Priya Patel | Staff |
| `1004` | Marco Rossi | Staff |

Demo data (orders, menu edits, staff edits, attendance) is saved in localStorage.

---

## 📌 Embedding in Google Sites

Since the build produces a single self-contained HTML file:

1. Run `npm run build`
2. Host `dist/index.html` on a static hosting service (Netlify, Vercel, GitHub Pages, etc.)
3. In Google Sites, insert an **Embed** block using the hosted URL
4. Or copy the full HTML content into **Embed → Embed code**

---

## 🛠 Tech Stack

- **React 19** — UI framework
- **Vite** — Build tool
- **Tailwind CSS v4** — Styling
- **Poppins** — Google Font
- **Airtable REST API** — Backend data (optional)
- **localStorage** — Demo mode + session persistence

## 📄 License

MIT
