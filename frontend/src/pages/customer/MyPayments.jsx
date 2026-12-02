import { useEffect, useState } from "react";
import API from "../../api/api";
import { FaBuilding } from "react-icons/fa";
import { toast } from "react-hot-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function MyPayments() {
  const [payments, setPayments] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [showTimelineId, setShowTimelineId] = useState(null);

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    const { data } = await API.get("/payments/my");
    setPayments(data);
  };

  // ── Razorpay Payment Handler ──
  const handleRazorpayPayment = async (paymentId, amount, type) => {
    try {
      // Step 1 — Create order
      const { data: order } = await API.post("/payments/create-order", {
        amount,
      });

      // Step 2 — Open Razorpay popup
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: "INR",
        name: "RealtyEngage",
        description:
          type === "full" ? "Full Payment Settlement" : "EMI Payment",
        order_id: order.id,
        handler: async (response) => {
          try {
            // Step 3 — Verify payment
            await API.post("/payments/verify", {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              paymentId,
              amount,
              type,
            });

            toast.success(
              type === "full"
                ? "Full payment completed! 🎉"
                : `EMI of ₹${amount} paid successfully!`,
            );
            fetchPayments();
          } catch (error) {
            toast.error(error.message || "Payment verification failed!");
          }
        },
        prefill: {
          name: JSON.parse(localStorage.getItem("user") || "{}")?.name || "",
          email: JSON.parse(localStorage.getItem("user") || "{}")?.email || "",
        },
        theme: { color: "#4F46E5" },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      toast.error(
        error.message || "Failed to initiate payment. Please try again.",
      );
    }
  };

  const generateSchedule = (payment) => {
    const rows = [];

    const months = Number(payment.months);
    const monthlyAmount = Number(payment.monthlyAmount);
    const paidAmount = Number(payment.paidAmount || 0);

    const hasDownPayment =
      payment.downPayment != null &&
      Number.isFinite(Number(payment.downPayment));

    const downPayment = hasDownPayment ? Number(payment.downPayment) : 0;

    if (!months || monthlyAmount <= 0) return rows;

    const emiPaidAmount = Math.max(0, paidAmount - downPayment);

    const paidMonths =
      payment.status === "paid"
        ? months
        : Math.min(months, Math.floor(emiPaidAmount / monthlyAmount));

    for (let i = 1; i <= months; i++) {
      rows.push({
        month: i,
        amount: monthlyAmount,
        status: i <= paidMonths ? "Paid" : "Pending",
      });
    }

    return rows;
  };

  const generateTimeline = (payment) => {
    const items = [];

    const hasDownPayment =
      payment.downPayment != null &&
      Number.isFinite(Number(payment.downPayment));

    if (hasDownPayment) {
      const downPayment = Number(payment.downPayment);

      if (downPayment > 0) {
        items.push({
          label: "Down Payment",
          amount: downPayment,
          status: "Paid",
        });
      }
    }

    generateSchedule(payment).forEach((row) => {
      items.push({
        label: `EMI Month ${row.month}`,
        amount: row.amount,
        status: row.status,
      });
    });

    return items;
  };

  const downloadReceipt = (payment) => {
    const rawUser = localStorage.getItem("user");
    const currentUser = rawUser ? JSON.parse(rawUser) : null;

    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("RealtyEngage – Payment Receipt", 14, 20);

    doc.setFontSize(11);
    doc.text(`Receipt ID: ${payment._id}`, 14, 30);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 14, 36);

    autoTable(doc, {
      startY: 45,
      head: [["Field", "Details"]],
      body: [
        ["Customer Name", currentUser?.name || "N/A"],
        ["Email", currentUser?.email || "N/A"],
        ["Project", payment.project?.name || "N/A"],
        ["Total Amount", `Rs. ${payment.totalAmount || 0}`],
        ["Paid Amount", `Rs. ${payment.paidAmount || 0}`],
        ["Pending Amount", `Rs. ${payment.pendingAmount || 0}`],
        ["Status", payment.status],
      ],
    });

    doc.text(
      "This is a system-generated receipt. No signature required.",
      14,
      doc.lastAutoTable.finalY + 10,
    );

    doc.save(`Receipt_${payment._id}.pdf`);
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">My Payments</h1>

      {payments.length === 0 ? (
        <p>No payments yet.</p>
      ) : (
        <div className="grid gap-4">
          {payments.map((p) => (
            <div key={p._id} className="bg-white p-5 rounded-xl shadow border">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FaBuilding /> {p.project?.name}
              </h3>

              <p className="mt-2">Total: ₹{p.totalAmount || 0}</p>
              <p className="text-green-700">Paid: ₹{p.paidAmount || 0}</p>
              <p className="text-yellow-700">
                Pending: ₹{p.pendingAmount || 0}
              </p>
              <p className="mt-2">
                Status: <b>{p.status}</b>
              </p>

              {/* EMI Schedule Table */}
              {p.months && p.monthlyAmount && (
                <div className="mt-4 border-t pt-3">
                  <h4 className="font-semibold mb-2">EMI Schedule</h4>
                  <table className="w-full text-sm border">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-1">Month</th>
                        <th className="border p-1">Amount</th>
                        <th className="border p-1">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(expandedId === p._id
                        ? generateSchedule(p)
                        : generateSchedule(p).slice(0, 6)
                      ).map((row) => (
                        <tr key={row.month}>
                          <td className="border p-1 text-center">
                            {row.month}
                          </td>
                          <td className="border p-1 text-center">
                            ₹{row.amount}
                          </td>
                          <td
                            className={`border p-1 text-center font-semibold ${
                              row.status === "Paid"
                                ? "text-green-600"
                                : "text-orange-500"
                            }`}
                          >
                            {row.status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {generateSchedule(p).length > 6 && (
                    <button
                      onClick={() =>
                        setExpandedId(expandedId === p._id ? null : p._id)
                      }
                      className="text-blue-600 text-sm mt-2 hover:underline"
                    >
                      {expandedId === p._id ? "Show Less ▲" : "Show More ▼"}
                    </button>
                  )}
                </div>
              )}

              {/* Timeline Toggle */}
              <button
                onClick={() =>
                  setShowTimelineId(showTimelineId === p._id ? null : p._id)
                }
                className="text-indigo-600 text-sm mt-2 hover:underline"
              >
                {showTimelineId === p._id
                  ? "Hide Timeline ▲"
                  : "Show Timeline ▼"}
              </button>

              {/* Payment Timeline */}
              {p.months && p.monthlyAmount && showTimelineId === p._id && (
                <div className="mt-6 border-t pt-4">
                  <h4 className="font-semibold mb-3">Payment Timeline</h4>
                  <div className="relative border-l-2 border-gray-300 ml-3">
                    {generateTimeline(p).map((item, index) => (
                      <div
                        key={index}
                        className="ml-4 mb-4 flex items-center gap-3"
                      >
                        <div
                          className={`w-4 h-4 rounded-full ${
                            item.status === "Paid"
                              ? "bg-green-500"
                              : "bg-gray-400"
                          }`}
                        />
                        <div>
                          <p className="font-medium">
                            {item.label} — ₹{item.amount}
                          </p>
                          <p
                            className={`text-xs ${
                              item.status === "Paid"
                                ? "text-green-600"
                                : "text-orange-500"
                            }`}
                          >
                            {item.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── ACTION BUTTONS ── */}
              <div className="mt-5 flex flex-col gap-3">
                {/* Pay EMI via Razorpay */}
                {p.pendingAmount > 0 && p.monthlyAmount && (
                  <button
                    onClick={() =>
                      handleRazorpayPayment(p._id, p.monthlyAmount, "emi")
                    }
                    className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 w-full max-w-md"
                  >
                    Pay EMI ₹{p.monthlyAmount} via Razorpay
                  </button>
                )}

                {/* Settle Full Payment via Razorpay */}
                {p.pendingAmount > 0 && (
                  <button
                    onClick={() =>
                      handleRazorpayPayment(p._id, p.pendingAmount, "full")
                    }
                    className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 w-full max-w-md"
                  >
                    Settle Full Payment ₹{p.pendingAmount} via Razorpay
                  </button>
                )}

                {/* Download Receipt */}
                {p.paidAmount > 0 && (
                  <button
                    onClick={() => downloadReceipt(p)}
                    className="bg-gray-700 text-white px-4 py-2 rounded hover:bg-gray-800 w-full max-w-md"
                  >
                    Download Receipt
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
