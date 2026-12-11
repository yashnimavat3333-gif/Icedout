import React, { useEffect, useState, useCallback } from "react";
import productService from "../appwrite/config";

const STATUS_OPTIONS = ["pending", "paid", "shipped", "delivered", "cancelled"];

const STATUS_COLORS = {
  pending:   "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  paid:      "bg-blue-500/20 text-blue-300 border-blue-500/30",
  shipped:   "bg-purple-500/20 text-purple-300 border-purple-500/30",
  delivered: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  cancelled: "bg-red-500/20 text-red-300 border-red-500/30",
};

const PAGE_SIZE = 100;

function formatDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function displayAmount(order) {
  const total = Number(order?.totalAmount);
  const amount = Number(order?.amount);
  if (Number.isFinite(total) && (!Number.isFinite(amount) || Math.abs(total - amount) >= 0.009)) {
    return total;
  }
  return Number.isFinite(amount) ? amount : null;
}

function formatAmount(val) {
  if (val == null) return "—";
  const n = Number(val);
  if (Number.isNaN(n)) return "—";
  return `$${n.toFixed(2)}`;
}

function readOrderMeta(order) {
  const parsed = parseItems(order.items);
  if (parsed && !Array.isArray(parsed)) {
    return {
      orderNumber: parsed.orderNumber || order.orderId || "—",
      imageFileId: parsed.imageFileId || parsed.lines?.[0]?.imageFileId || "",
      lines: Array.isArray(parsed.lines) ? parsed.lines : [],
      followUp: typeof parsed.followUp === "string" ? parsed.followUp : "",
      customerEmail: typeof parsed.customerEmail === "string" ? parsed.customerEmail : "",
      source: typeof parsed.src === "string" ? parsed.src : "",
    };
  }
  return {
    orderNumber: order.orderId || order.$id?.slice(0, 12) || "—",
    imageFileId: "",
    lines: Array.isArray(parsed) ? parsed : [],
    followUp: "",
    customerEmail: "",
    source: "",
  };
}

function parseItems(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function AdminOrders() {
  const [adminKey, setAdminKey] = useState(() => sessionStorage.getItem("admin_key") || "");
  const [authenticated, setAuthenticated] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [paypalId, setPaypalId] = useState("");
  const [recovering, setRecovering] = useState(false);

  const fetchOrders = useCallback(async (key) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/get-orders?limit=${PAGE_SIZE}&offset=0`, {
        headers: { Authorization: `Bearer ${key}` },
      });

      if (res.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("admin_key");
        setAuthError("Invalid admin key.");
        setLoading(false);
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      setOrders(data.orders || []);
      setTotal(data.total || 0);
      setAuthenticated(true);
    } catch (err) {
      setError(err.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) {
      fetchOrders(adminKey);
    }
  }, [adminKey, fetchOrders]);

  const handleLogin = (e) => {
    e.preventDefault();
    setAuthError("");
    if (!keyInput.trim()) {
      setAuthError("Please enter the admin key.");
      return;
    }
    const key = keyInput.trim();
    sessionStorage.setItem("admin_key", key);
    setAdminKey(key);
  };

  const handleStatusUpdate = async (documentId, newStatus) => {
    setUpdatingId(documentId);
    setError(null);
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/update-order-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({ documentId, status: newStatus }),
      });

      if (res.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("admin_key");
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      setOrders((prev) =>
        prev.map((o) => (o.$id === documentId ? { ...o, orderStatus: newStatus } : o))
      );
      setSuccessMsg(`Order ${documentId.slice(0, 8)}… status updated to "${newStatus}"`);
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReconcile = async (documentId) => {
    setUpdatingId(documentId);
    setError(null);
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/update-order-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({ documentId, action: "reconcile" }),
      });

      if (res.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("admin_key");
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      if (data.action === "updated" && data.order) {
        setOrders((prev) => prev.map((order) => (order.$id === documentId ? data.order : order)));
        setSuccessMsg("PayPal confirmed this payment. The order is now paid.");
      } else if (data.action === "duplicate") {
        setSuccessMsg("PayPal already confirmed this payment.");
      } else if (data.action === "unpaid") {
        setError("PayPal has not completed this payment.");
      } else {
        setError("PayPal’s payment does not match this order.");
      }
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Failed to check PayPal");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRecoverMissing = async (event) => {
    event.preventDefault();
    setRecovering(true);
    setError(null);
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/update-order-status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminKey}`,
        },
        body: JSON.stringify({ action: "recover-missing", paypalId: paypalId.trim() }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        sessionStorage.removeItem("admin_key");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      if (data.order) {
        setOrders((prev) => [data.order, ...prev.filter((order) => order.$id !== data.order.$id)]);
      }
      if (data.action === "created") setTotal((count) => count + 1);
      setSuccessMsg(
        data.action === "duplicate"
          ? "ICEY-989107 is already recorded."
          : "ICEY-989107 was recorded from the verified PayPal payment."
      );
      setPaypalId("");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Failed to recover the payment");
    } finally {
      setRecovering(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_key");
    setAdminKey("");
    setAuthenticated(false);
    setOrders([]);
    setKeyInput("");
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="bg-gray-900 border border-gray-800 rounded-xl p-8 w-full max-w-md shadow-2xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-semibold text-white">Admin Access</h1>
              <p className="text-sm text-gray-400">Enter your admin secret key</p>
            </div>
          </div>

          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Admin secret key"
            className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-gray-500"
            autoFocus
          />

          {authError && (
            <p className="text-red-400 text-sm mt-3">{authError}</p>
          )}

          <button
            type="submit"
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-500 text-white font-medium py-3 rounded-lg transition-colors"
          >
            Authenticate
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-gray-950/95 backdrop-blur-sm border-b border-gray-800">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-white">Order Management</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              {total} total order{total !== 1 ? "s" : ""} · Sorted newest first
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchOrders(adminKey)}
              disabled={loading}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-gray-800 hover:bg-red-900/50 border border-gray-700 rounded-lg text-sm font-medium transition-colors text-gray-300 hover:text-red-300"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleRecoverMissing}
        className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-4 flex flex-col sm:flex-row gap-3 sm:items-end"
      >
        <label className="flex-1 text-sm text-gray-400">
          Recover ICEY-989107 ($595.57)
          <input
            value={paypalId}
            onChange={(event) => setPaypalId(event.target.value)}
            placeholder="PayPal order ID or capture ID"
            className="mt-1 w-full bg-gray-900 border border-gray-700 text-white rounded-lg px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={recovering || !paypalId.trim()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium disabled:opacity-50"
        >
          {recovering ? "Checking PayPal…" : "Recover payment"}
        </button>
      </form>

      {/* Toast messages */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-600 text-white px-5 py-3 rounded-lg shadow-lg text-sm font-medium animate-fade-in">
          {successMsg}
        </div>
      )}

      {error && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 mt-4">
          <div className="bg-red-900/30 border border-red-800 text-red-300 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 ml-4">
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && orders.length === 0 && (
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-gray-700 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400 text-sm">Loading orders…</p>
          </div>
        </div>
      )}

      {/* Table */}
      {!loading && orders.length === 0 && !error && (
        <div className="flex items-center justify-center py-32">
          <p className="text-gray-500 text-sm">No orders found.</p>
        </div>
      )}

      {orders.length > 0 && (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-800/50 text-gray-400 text-xs uppercase tracking-wider">
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Order ID</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">User ID</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-right font-medium">Amount</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Currency</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Status</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Payment</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Source</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">PayPal Status</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Name</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Phone</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">City</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Country</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium min-w-[220px]">Items</th>
                    <th className="sticky top-0 bg-gray-800/95 backdrop-blur-sm px-4 py-3 text-left font-medium">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {orders.map((order) => {
                    const meta = readOrderMeta(order);
                    const imageUrl = meta.imageFileId ? productService.getFileView(meta.imageFileId) : "";
                    return (
                    <tr
                      key={order.$id}
                      className="hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-white whitespace-nowrap">
                        <div className="font-semibold">{meta.orderNumber}</div>
                        {order.paypal_order_id && (
                          <div className="text-gray-500 mt-1">PayPal {order.paypal_order_id}</div>
                        )}
                        {order.paypal_capture_id && (
                          <div className="text-gray-500">Capture {order.paypal_capture_id}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap max-w-[120px] truncate">
                        <div>{order.userId || order.email || "—"}</div>
                        {meta.customerEmail && meta.customerEmail !== order.userId && (
                          <div className="text-gray-500">{meta.customerEmail}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-white whitespace-nowrap">
                        {formatAmount(displayAmount(order))}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {order.currency || "USD"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <select
                            value={order.orderStatus || "pending"}
                            onChange={(e) => handleStatusUpdate(order.$id, e.target.value)}
                            disabled={updatingId === order.$id}
                            className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer appearance-none bg-transparent focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 ${
                              STATUS_COLORS[order.orderStatus] || STATUS_COLORS.pending
                            }`}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s} className="bg-gray-900 text-gray-100">
                                {s.charAt(0).toUpperCase() + s.slice(1)}
                              </option>
                            ))}
                          </select>
                          {updatingId === order.$id && (
                            <div className="w-3.5 h-3.5 border-2 border-gray-600 border-t-indigo-400 rounded-full animate-spin" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {order.payment_method || "paypal"}
                      </td>
                      <td
                        className="px-4 py-3 text-xs text-gray-300 max-w-[160px] truncate"
                        title={order.trafficSource || meta.source || ""}
                      >
                        {((order.trafficSource || meta.source || "").split("|")[0]) || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        <div>{order.paypal_status || "—"}</div>
                        {order.orderStatus === "pending" &&
                          order.paypal_order_id &&
                          Number(order.orderId) <= 1000000 && (
                          <button
                            type="button"
                            onClick={() => handleReconcile(order.$id)}
                            disabled={updatingId === order.$id}
                            className="mt-2 text-indigo-300 underline disabled:opacity-50"
                          >
                            Check PayPal
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-300 whitespace-nowrap">
                        <div>{order.shipping_full_name || "—"}</div>
                        <div className="text-xs text-gray-500 max-w-[240px] whitespace-normal">
                          {order.shippingAddress || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {order.shippingphone || order.shipping_phone || order.Shippingphone || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {order.shipping_city || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                        {order.shipping_country || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-300">
                        {imageUrl && (
                          <img src={imageUrl} alt="" className="w-14 h-14 object-cover rounded mb-2" />
                        )}
                        {meta.followUp && (
                          <div className="text-amber-300 mb-2 max-w-[240px] whitespace-normal">{meta.followUp}</div>
                        )}
                        {meta.lines.length === 0 ? <span className="text-gray-600">—</span> : (
                          <div className="space-y-1.5 min-w-[200px]">
                            {meta.lines.map((item, idx) => (
                              <div key={idx} className="bg-gray-800/50 rounded px-2 py-1.5 leading-relaxed">
                                <div className="font-medium text-gray-200 truncate max-w-[200px]">
                                  {item.name || "Unnamed"}
                                  {item.variationName ? <span className="text-gray-400 font-normal"> · {item.variationName}</span> : null}
                                </div>
                                <div className="text-gray-500 mt-0.5">
                                  Qty: {item.quantity ?? 1}
                                  {item.size ? ` · Size ${item.size}` : ""}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(order.$createdAt || order.orderDate)}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 bg-gray-800/30 border-t border-gray-800 text-xs text-gray-500">
              Showing {orders.length} of {total} orders
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
