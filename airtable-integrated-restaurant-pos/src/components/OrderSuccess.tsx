import type { Order } from "../types";
import { formatPhp } from "../utils/money";

type Props = {
  order: Order;
  onNewOrder: () => void;
};

export default function OrderSuccess({ order, onNewOrder }: Props) {
  const handlePrint = () => {
    const now = new Date();
    const dateStr = now.toLocaleDateString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    const timeStr = now.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });

    const popup = window.open("", "_blank", "width=380,height=600");
    if (!popup) {
      // Fallback: inline print
      printReceipt(order, dateStr, timeStr);
      return;
    }

    popup.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Poppins', ui-sans-serif, system-ui, sans-serif;
            background: #fff;
            color: #1a1a1a;
            padding: 32px 24px;
            width: 80mm;
            font-size: 11px;
            line-height: 1.5;
          }
          .header { text-align: center; margin-bottom: 20px; }
          .header h1 { font-size: 16px; font-weight: 700; letter-spacing: -0.3px; }
          .header p { font-size: 10px; color: #666; }
          .divider { border-top: 1px dashed #ccc; margin: 12px 0; }
          .order-no { text-align: center; margin-bottom: 8px; }
          .order-no span { font-size: 10px; color: #888; text-transform: uppercase; letter-spacing: 1px; }
          .order-no strong { display: block; font-size: 28px; font-weight: 700; letter-spacing: 1px; margin-top: 2px; }
          .info-grid { display: flex; justify-content: space-between; font-size: 10px; color: #555; margin-bottom: 4px; }
          .items { margin: 8px 0; }
          .item-row { display: flex; justify-content: space-between; font-size: 11px; padding: 2px 0; }
          .item-row .left { display: flex; gap: 6px; flex: 1; }
          .item-row .qty { width: 24px; font-weight: 600; text-align: right; }
          .item-row .name { flex: 1; }
          .item-row .price { font-weight: 500; white-space: nowrap; }
          .item-note { font-size: 9px; color: #888; margin-left: 30px; margin-top: -1px; margin-bottom: 3px; }
          .totals { margin-top: 8px; }
          .total-line { display: flex; justify-content: space-between; font-size: 11px; padding: 2px 0; }
          .total-line.grand { font-size: 14px; font-weight: 700; border-top: 1px solid #1a1a1a; padding-top: 6px; margin-top: 4px; }
          .footer { text-align: center; margin-top: 20px; font-size: 9px; color: #999; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Order Receipt</h1>
          <p>${dateStr} · ${timeStr}</p>
        </div>
        <div class="divider"></div>
        <div class="order-no">
          <span>Order #</span>
          <strong>${order.orderNumber}</strong>
        </div>
        <div class="divider"></div>
        <div class="info-grid">
          <span>${order.orderType}</span>
          ${order.tableNumber ? `<span>Table #${order.tableNumber}</span>` : ""}
          ${order.customerName ? `<span>${order.customerName}</span>` : ""}
        </div>
        <div class="info-grid">
          <span>Taken by: ${order.staffName}</span>
          <span>${order.paymentMethod}</span>
        </div>
        <div class="divider"></div>
        <div class="items">
          ${order.items
            .map(
              (i) => `
            <div class="item-row">
              <div class="left">
                <span class="qty">${i.qty}x</span>
                <span class="name">${i.name}</span>
              </div>
              <span class="price">${formatPhp(i.qty * i.price)}</span>
            </div>
            ${i.note ? `<div class="item-note">— ${i.note}</div>` : ""}
          `
            )
            .join("")}
        </div>
        <div class="divider"></div>
        <div class="totals">
          <div class="total-line"><span>Subtotal</span><span>${formatPhp(order.subtotal)}</span></div>
          <div class="total-line grand"><span>Total</span><span>${formatPhp(order.total)}</span></div>
        </div>
        ${order.notes ? `<div class="divider"></div><p style="font-size:10px;color:#888;">Note: ${order.notes}</p>` : ""}
        <div class="divider"></div>
        <div class="footer">
          <p>Thank you!</p>
        </div>
        <div class="no-print" style="text-align:center;margin-top:24px;">
          <button onclick="window.print()" style="padding:10px 32px;background:#1a1a1a;color:#fff;border:none;border-radius:8px;font-family:inherit;font-size:13px;font-weight:500;cursor:pointer;">Print</button>
        </div>
        <script>window.onload = function() { setTimeout(function() { window.print(); }, 300); };</script>
      </body>
      </html>
    `);
    popup.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-fade-up">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-neutral-900">Order placed</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Sent to the kitchen and recorded.
        </p>

        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4">
          <p className="text-[11px] uppercase tracking-wider text-neutral-500">
            Order number
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight text-neutral-900">
            {order.orderNumber}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-3 text-xs">
            <span className="text-neutral-500">
              {order.items.reduce((s, i) => s + i.qty, 0)} item
              {order.items.reduce((s, i) => s + i.qty, 0) === 1 ? "" : "s"}
            </span>
            <span className="font-semibold text-neutral-900">
              {formatPhp(order.total)}
            </span>
          </div>
        </div>

        <button
          onClick={handlePrint}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 py-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 9V2h12v7" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <path d="M6 14h12v8H6z" />
          </svg>
          Print receipt
        </button>

        <button
          onClick={onNewOrder}
          autoFocus
          className="mt-2 w-full rounded-xl bg-neutral-900 py-3 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Start new order
        </button>
      </div>
    </div>
  );
}

function printReceipt(order: Order, dateStr: string, timeStr: string) {
  const printWin = window.open("", "_print", "width=400,height=600");
  if (!printWin) {
    // Fallback: just use window.print with a hidden receipt
    alert("Please allow pop-ups to print the receipt.");
    return;
  }

  const itemsHtml = order.items
    .map(
      (i) => `
    <div style="display:flex;justify-content:space-between;padding:2px 0;font-size:11px;">
      <div style="display:flex;gap:6px;flex:1;">
        <span style="width:24px;font-weight:600;text-align:right;">${i.qty}x</span>
        <span style="flex:1;">${i.name}</span>
      </div>
      <span style="font-weight:500;">${formatPhp(i.qty * i.price)}</span>
    </div>
    ${i.note ? `<div style="font-size:9px;color:#888;margin-left:30px;">— ${i.note}</div>` : ""}
  `
    )
    .join("");

  printWin.document.write(`
    <html><head><meta charset="UTF-8">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
      *{margin:0;padding:0;box-sizing:border-box;}
      body{font-family:'Poppins',sans-serif;background:#fff;color:#1a1a1a;padding:32px 24px;width:80mm;font-size:11px;}
      h1{text-align:center;font-size:16px;font-weight:700;}
      .dash{border-top:1px dashed #ccc;margin:12px 0;}
      .orderno{text-align:center;font-size:28px;font-weight:700;letter-spacing:1px;}
    </style></head><body>
    <h1>Order Receipt</h1>
    <p style="text-align:center;font-size:10px;color:#666;">${dateStr} · ${timeStr}</p>
    <div class="dash"></div>
    <p style="text-align:center;font-size:10px;color:#888;text-transform:uppercase;letter-spacing:1px;">Order #</p>
    <p class="orderno">${order.orderNumber}</p>
    <div class="dash"></div>
    <div style="display:flex;justify-content:space-between;font-size:10px;color:#555;">
      <span>${order.orderType}${order.tableNumber ? ` · #${order.tableNumber}` : ""}</span>
      <span>${order.staffName}</span>
    </div>
    <div class="dash"></div>
    ${itemsHtml}
    <div class="dash"></div>
    <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;padding:4px 0;">
      <span>Total</span><span>${formatPhp(order.total)}</span>
    </div>
    ${order.notes ? `<div class="dash"></div><p style="font-size:10px;color:#888;">Note: ${order.notes}</p>` : ""}
    <div class="dash"></div>
    <p style="text-align:center;font-size:9px;color:#999;">Thank you!</p>
    <script>window.onload=function(){window.print();}</script>
  </body></html>
  `);
  printWin.document.close();
}
