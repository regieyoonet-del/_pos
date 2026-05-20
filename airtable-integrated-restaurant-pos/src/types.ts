export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  image?: string;
  emoji?: string;
  available: boolean;
};

export type MenuItemDraft = {
  id?: string;
  name: string;
  price: number;
  category: string;
  description?: string;
  imageUrl?: string;
  emoji?: string;
  available: boolean;
};

export type Staff = {
  id: string;
  code: string;
  name: string;
  role: "staff" | "admin";
  email?: string;
  phone?: string;
  position?: string;
  notes?: string;
  active?: boolean;
};

export type StaffDraft = {
  id?: string;
  code: string;
  name: string;
  role: "staff" | "admin";
  email?: string;
  phone?: string;
  position?: string;
  notes?: string;
  active: boolean;
};

export type CartLine = {
  item: MenuItem;
  qty: number;
  note?: string;
};

export type Order = {
  id?: string;
  orderNumber: string;
  staffCode: string;
  staffName: string;
  items: {
    name: string;
    qty: number;
    price: number;
    subtotal: number;
    note?: string;
  }[];
  subtotal: number;
  total: number;
  paymentMethod: "Cash" | "Card" | "E-wallet";
  customerName?: string;
  orderType: "Dine-in" | "Takeaway" | "Delivery";
  tableNumber?: string;
  notes?: string;
  timestamp: string; // ISO
  status: "Pending" | "Preparing" | "Ready" | "Completed" | "Voided";
};

export type AirtableConfig = {
  token: string;
  baseId: string;
  menuTable: string;
  staffTable: string;
  ordersTable: string;
  attendanceTable: string; // defaults to "Attendance"
};

export type AttendanceRecord = {
  id: string;
  staffCode: string;
  staffName: string;
  timeIn: string; // ISO
  timeOut?: string; // ISO
  date: string; // YYYY-MM-DD
  duration?: number; // minutes
};

export type AttendanceDraft = {
  staffCode: string;
  staffName: string;
  timeIn: string;
  timeOut?: string;
  date: string;
};
