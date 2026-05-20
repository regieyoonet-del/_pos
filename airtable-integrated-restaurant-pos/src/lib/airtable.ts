import type {
  AirtableConfig,
  AttendanceRecord,
  MenuItem,
  MenuItemDraft,
  Order,
  Staff,
  StaffDraft,
} from "../types";

const CONFIG_KEY = "pos_airtable_config_v1";

export function loadConfig(): AirtableConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.token &&
      parsed.baseId &&
      parsed.menuTable &&
      parsed.staffTable &&
      parsed.ordersTable
    ) {
      if (!parsed.attendanceTable) parsed.attendanceTable = "Attendance";
      return parsed as AirtableConfig;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveConfig(config: AirtableConfig) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

export function clearConfig() {
  localStorage.removeItem(CONFIG_KEY);
}

export function isConfigured(): boolean {
  return loadConfig() !== null;
}

async function airtableFetch(path: string, init: RequestInit = {}) {
  const config = loadConfig();
  if (!config) throw new Error("Airtable is not configured.");
  const url = `https://api.airtable.com/v0/${config.baseId}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Airtable ${res.status}: ${text}`);
  }
  return res.json();
}

// ---------- MENU ----------
export async function fetchMenu(): Promise<MenuItem[]> {
  const config = loadConfig();
  if (!config) return loadDemoMenu();

  const data = await airtableFetch(
    `/${encodeURIComponent(config.menuTable)}?pageSize=100`
  );
  return (data.records || []).map((r: any) => {
    const f = r.fields || {};
    // Airtable attachment field is an array of {url, thumbnails...}
    const attachment = Array.isArray(f.Image) ? f.Image[0] : null;
    return {
      id: r.id,
      name: f.Name ?? f.Item ?? f["Item Name"] ?? "Unnamed",
      price: Number(f.Price ?? f.Amount ?? 0),
      category: f.Category ?? f.Type ?? "Other",
      description: f.Description ?? "",
      image: attachment?.url ?? f["Image URL"] ?? "",
      emoji: f.Emoji,
      available: f.Available !== false && f.Available !== 0,
    } as MenuItem;
  });
}

export async function saveMenuItem(item: MenuItemDraft): Promise<string> {
  const config = loadConfig();
  const fields = menuDraftToFields(item);

  if (!config) {
    const list = loadDemoMenu();
    const id = item.id ?? `demo-menu-${Date.now()}`;
    const nextItem: MenuItem = {
      id,
      name: item.name,
      price: item.price,
      category: item.category,
      description: item.description || "",
      image: item.imageUrl || "",
      emoji: item.emoji || "",
      available: item.available,
    };
    const index = list.findIndex((m) => m.id === id);
    if (index >= 0) list[index] = nextItem;
    else list.unshift(nextItem);
    saveDemoMenu(list);
    return id;
  }

  if (item.id) {
    await airtableFetch(`/${encodeURIComponent(config.menuTable)}`, {
      method: "PATCH",
      body: JSON.stringify({ records: [{ id: item.id, fields }] }),
    });
    return item.id;
  }

  const data = await airtableFetch(`/${encodeURIComponent(config.menuTable)}`, {
    method: "POST",
    body: JSON.stringify({ records: [{ fields }] }),
  });
  return data.records?.[0]?.id ?? "";
}

// ---------- STAFF ----------
export async function fetchStaff(): Promise<Staff[]> {
  const config = loadConfig();
  if (!config) return loadDemoStaff();

  const data = await airtableFetch(
    `/${encodeURIComponent(config.staffTable)}?pageSize=100`
  );
  return (data.records || []).map((r: any) => {
    const f = r.fields || {};
    return {
      id: r.id,
      code: String(f.Code ?? "").trim(),
      name: f.Name ?? f["Full Name"] ?? "Staff",
      role: (f.Role ?? "staff").toLowerCase() === "admin" ? "admin" : "staff",
      email: f.Email ?? "",
      phone: f.Phone ?? "",
      position: f.Position ?? "",
      notes: f.Notes ?? "",
      active: f.Active !== false && f.Active !== 0,
    } as Staff;
  });
}

export async function saveStaff(staff: StaffDraft): Promise<string> {
  const config = loadConfig();
  const fields = staffDraftToFields(staff);

  if (!config) {
    const list = loadDemoStaff();
    const id = staff.id ?? `demo-staff-${Date.now()}`;
    const nextStaff: Staff = {
      id,
      code: staff.code.trim(),
      name: staff.name.trim(),
      role: staff.role,
      email: staff.email || "",
      phone: staff.phone || "",
      position: staff.position || "",
      notes: staff.notes || "",
      active: staff.active,
    };
    const index = list.findIndex((s) => s.id === id || s.code === staff.code);
    if (index >= 0) list[index] = nextStaff;
    else list.unshift(nextStaff);
    saveDemoStaff(list);
    return id;
  }

  if (staff.id) {
    await airtableFetch(`/${encodeURIComponent(config.staffTable)}`, {
      method: "PATCH",
      body: JSON.stringify({ records: [{ id: staff.id, fields }] }),
    });
    return staff.id;
  }

  const data = await airtableFetch(`/${encodeURIComponent(config.staffTable)}`, {
    method: "POST",
    body: JSON.stringify({ records: [{ fields }] }),
  });
  return data.records?.[0]?.id ?? "";
}

export async function verifyStaffCode(code: string): Promise<Staff | null> {
  const staff = await fetchStaff();
  const trimmed = code.trim().toUpperCase();
  return (
    staff.find(
      (s) =>
        s.code.toUpperCase() === trimmed &&
        s.code !== "" &&
        s.active !== false
    ) || null
  );
}

// ---------- ORDERS ----------
export async function submitOrder(order: Order): Promise<string> {
  const config = loadConfig();
  if (!config) {
    // Demo mode: save to localStorage
    const list = loadDemoOrders();
    order.id = "demo-" + order.orderNumber;
    list.unshift(order);
    saveDemoOrders(list);
    return order.id;
  }

  const payload = {
    records: [
      {
        fields: {
          "Order Number": order.orderNumber,
          "Staff Code": order.staffCode,
          "Staff Name": order.staffName,
          Items: order.items
            .map(
              (i) =>
                `${i.qty}× ${i.name} @ ${i.price}${
                  i.note ? ` (${i.note})` : ""
                }`
            )
            .join("\n"),
          Subtotal: order.subtotal,
          Total: order.total,
          "Payment Method": order.paymentMethod,
          "Customer Name": order.customerName || "",
          "Order Type": order.orderType,
          "Table Number": order.tableNumber || "",
          Notes: order.notes || "",
          Timestamp: order.timestamp,
          Status: order.status,
        },
      },
    ],
  };

  const data = await airtableFetch(
    `/${encodeURIComponent(config.ordersTable)}`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return data.records?.[0]?.id ?? "";
}

export async function fetchOrders(): Promise<Order[]> {
  const config = loadConfig();
  if (!config) return loadDemoOrders();

  const data = await airtableFetch(
    `/${encodeURIComponent(
      config.ordersTable
    )}?pageSize=100&sort[0][field]=Timestamp&sort[0][direction]=desc`
  );
  return (data.records || []).map((r: any) => {
    const f = r.fields || {};
    // Parse Items text back into structured lines (best-effort)
    const itemsText: string = f.Items ?? "";
    const items = itemsText
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const m = line.match(/^(\d+)×\s+(.+?)\s+@\s+([\d.]+)(?:\s+\((.+)\))?$/);
        if (!m)
          return { name: line, qty: 1, price: 0, subtotal: 0, note: "" };
        return {
          qty: Number(m[1]),
          name: m[2],
          price: Number(m[3]),
          subtotal: Number(m[1]) * Number(m[3]),
          note: m[4] || "",
        };
      });
    return {
      id: r.id,
      orderNumber: f["Order Number"] ?? "",
      staffCode: f["Staff Code"] ?? "",
      staffName: f["Staff Name"] ?? "",
      items,
      subtotal: Number(f.Subtotal ?? 0),
      total: Number(f.Total ?? 0),
      paymentMethod: (f["Payment Method"] ?? "Cash") as Order["paymentMethod"],
      customerName: f["Customer Name"],
      orderType: (f["Order Type"] ?? "Dine-in") as Order["orderType"],
      tableNumber: f["Table Number"],
      notes: f.Notes,
      timestamp: f.Timestamp ?? new Date().toISOString(),
      status: (f.Status ?? "Completed") as Order["status"],
    } as Order;
  });
}

export async function updateOrderStatus(
  id: string,
  status: Order["status"]
): Promise<void> {
  const config = loadConfig();
  if (!config) {
    const list = loadDemoOrders();
    const i = list.findIndex((o) => o.id === id || o.orderNumber === id);
    if (i >= 0) {
      list[i].status = status;
      saveDemoOrders(list);
    }
    return;
  }
  await airtableFetch(
    `/${encodeURIComponent(config.ordersTable)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ records: [{ id, fields: { Status: status } }] }),
    }
  );
}

// ---------- ATTENDANCE ----------
export async function fetchAttendance(): Promise<AttendanceRecord[]> {
  const config = loadConfig();
  if (!config) return loadDemoAttendance();

  const data = await airtableFetch(
    `/${encodeURIComponent(
      config.attendanceTable
    )}?pageSize=100&sort[0][field]=Time In&sort[0][direction]=desc`
  );
  return (data.records || []).map((r: any) => {
    const f = r.fields || {};
    const timeIn: string = f["Time In"] ?? "";
    const timeOut: string | undefined = f["Time Out"] || undefined;
    const duration = timeOut
      ? Math.round(
          (new Date(timeOut).getTime() - new Date(timeIn).getTime()) / 60000
        )
      : undefined;
    return {
      id: r.id,
      staffCode: f["Staff Code"] ?? "",
      staffName: f["Staff Name"] ?? "",
      timeIn,
      timeOut,
      date: timeIn ? timeIn.split("T")[0] : "",
      duration,
    } as AttendanceRecord;
  });
}

export async function clockIn(
  staffCode: string,
  staffName: string
): Promise<string> {
  const now = new Date();
  const timeIn = now.toISOString();
  const date = now.toISOString().split("T")[0];

  const config = loadConfig();
  if (!config) {
    const list = loadDemoAttendance();
    const id = `demo-att-${Date.now()}`;
    list.unshift({
      id,
      staffCode,
      staffName,
      timeIn,
      date,
    });
    saveDemoAttendance(list);
    return id;
  }

  const data = await airtableFetch(
    `/${encodeURIComponent(config.attendanceTable)}`,
    {
      method: "POST",
      body: JSON.stringify({
        records: [
          {
            fields: {
              "Staff Code": staffCode,
              "Staff Name": staffName,
              "Time In": timeIn,
              Date: date,
            },
          },
        ],
      }),
    }
  );
  return data.records?.[0]?.id ?? "";
}

export async function clockOut(recordId: string): Promise<void> {
  const now = new Date();
  const timeOut = now.toISOString();

  const config = loadConfig();
  if (!config) {
    const list = loadDemoAttendance();
    const i = list.findIndex((r) => r.id === recordId);
    if (i >= 0) {
      list[i].timeOut = timeOut;
      list[i].duration = Math.round(
        (new Date(timeOut).getTime() -
          new Date(list[i].timeIn).getTime()) /
          60000
      );
      saveDemoAttendance(list);
    }
    return;
  }

  await airtableFetch(`/${encodeURIComponent(config.attendanceTable)}`, {
    method: "PATCH",
    body: JSON.stringify({
      records: [
        {
          id: recordId,
          fields: { "Time Out": timeOut },
        },
      ],
    }),
  });
}

export function getOpenAttendance(staffCode: string): AttendanceRecord | null {
  const list = loadDemoAttendance();
  return (
    list.find(
      (r) =>
        r.staffCode.toLowerCase() === staffCode.toLowerCase() && !r.timeOut
    ) || null
  );
}

export async function fetchOpenAttendance(
  staffCode: string
): Promise<AttendanceRecord | null> {
  const config = loadConfig();
  if (!config) return getOpenAttendance(staffCode);

  // Airtable can't filter on empty field easily, so fetch recent records
  const all = await fetchAttendance();
  return (
    all.find(
      (r) =>
        r.staffCode.toLowerCase() === staffCode.toLowerCase() && !r.timeOut
    ) || null
  );
}

// ---------- DEMO FALLBACK ----------
const DEMO_ORDERS_KEY = "pos_demo_orders_v1";
const DEMO_MENU_KEY = "pos_demo_menu_v1";
const DEMO_STAFF_KEY = "pos_demo_staff_v1";
const DEMO_ATTENDANCE_KEY = "pos_demo_attendance_v1";

function loadDemoOrders(): Order[] {
  try {
    const raw = localStorage.getItem(DEMO_ORDERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveDemoOrders(list: Order[]) {
  localStorage.setItem(DEMO_ORDERS_KEY, JSON.stringify(list));
}

function loadDemoMenu(): MenuItem[] {
  try {
    const raw = localStorage.getItem(DEMO_MENU_KEY);
    if (!raw) return DEMO_MENU;
    return JSON.parse(raw);
  } catch {
    return DEMO_MENU;
  }
}

function saveDemoMenu(list: MenuItem[]) {
  localStorage.setItem(DEMO_MENU_KEY, JSON.stringify(list));
}

function loadDemoStaff(): Staff[] {
  try {
    const raw = localStorage.getItem(DEMO_STAFF_KEY);
    if (!raw) return DEMO_STAFF;
    return JSON.parse(raw);
  } catch {
    return DEMO_STAFF;
  }
}

function saveDemoStaff(list: Staff[]) {
  localStorage.setItem(DEMO_STAFF_KEY, JSON.stringify(list));
}

function loadDemoAttendance(): AttendanceRecord[] {
  try {
    const raw = localStorage.getItem(DEMO_ATTENDANCE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveDemoAttendance(list: AttendanceRecord[]) {
  localStorage.setItem(DEMO_ATTENDANCE_KEY, JSON.stringify(list));
}

function menuDraftToFields(item: MenuItemDraft) {
  return {
    Name: item.name,
    Price: item.price,
    Category: item.category,
    Description: item.description || "",
    Emoji: item.emoji || "",
    Available: item.available,
    Image: item.imageUrl
      ? [{ url: item.imageUrl }]
      : [],
  };
}

function staffDraftToFields(staff: StaffDraft) {
  return {
    Code: staff.code.trim(),
    Name: staff.name.trim(),
    Role: staff.role === "admin" ? "Admin" : "Staff",
    Email: staff.email || "",
    Phone: staff.phone || "",
    Position: staff.position || "",
    Notes: staff.notes || "",
    Active: staff.active,
  };
}

export const DEMO_MENU: MenuItem[] = [
  { id: "m1", name: "Espresso", price: 3.5, category: "Coffee", emoji: "☕", available: true },
  { id: "m2", name: "Cappuccino", price: 4.25, category: "Coffee", emoji: "☕", available: true },
  { id: "m3", name: "Flat White", price: 4.5, category: "Coffee", emoji: "☕", available: true },
  { id: "m4", name: "Iced Latte", price: 5.0, category: "Coffee", emoji: "🧊", available: true },
  { id: "m5", name: "Cold Brew", price: 4.75, category: "Coffee", emoji: "🥤", available: true },
  { id: "m6", name: "Matcha Latte", price: 5.25, category: "Tea", emoji: "🍵", available: true },
  { id: "m7", name: "Earl Grey", price: 3.25, category: "Tea", emoji: "🍵", available: true },
  { id: "m8", name: "Fresh OJ", price: 4.0, category: "Juice", emoji: "🍊", available: true },
  { id: "m9", name: "Green Smoothie", price: 6.5, category: "Juice", emoji: "🥤", available: true },
  { id: "m10", name: "Avocado Toast", price: 8.75, category: "Food", emoji: "🥑", available: true },
  { id: "m11", name: "Croissant", price: 3.75, category: "Food", emoji: "🥐", available: true },
  { id: "m12", name: "Club Sandwich", price: 9.5, category: "Food", emoji: "🥪", available: true },
  { id: "m13", name: "Caesar Salad", price: 10.0, category: "Food", emoji: "🥗", available: true },
  { id: "m14", name: "Beef Burger", price: 12.5, category: "Food", emoji: "🍔", available: true },
  { id: "m15", name: "Truffle Fries", price: 6.25, category: "Sides", emoji: "🍟", available: true },
  { id: "m16", name: "Chocolate Cake", price: 5.5, category: "Dessert", emoji: "🍰", available: true },
];

export const DEMO_STAFF: Staff[] = [
  { id: "s1", code: "1001", name: "Alex Rivera", role: "admin", position: "Manager", active: true },
  { id: "s2", code: "1002", name: "Jamie Chen", role: "staff", position: "Server", active: true },
  { id: "s3", code: "1003", name: "Priya Patel", role: "staff", position: "Cashier", active: true },
  { id: "s4", code: "1004", name: "Marco Rossi", role: "staff", position: "Server", active: true },
];
