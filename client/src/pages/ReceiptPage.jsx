import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import api from '../api/axios';

export default function ReceiptPage() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/wallet/receipt/${id}`)
      .then(({ data }) => setReceipt(data.receipt))
      .catch((err) => setError(err.response?.data?.message || 'Receipt not available.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading receipt...</div>;
  }

  if (error || !receipt) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center">
        <p className="text-sm text-rose-600">{error || 'Receipt not found.'}</p>
        <Link to={`/bookings/${id}`} className="mt-4 inline-block text-sm text-teal-700 underline">
          Back to booking
        </Link>
      </div>
    );
  }

  const trackingUrl = `${window.location.origin}/track/${receipt.booking.trackingNumber}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-4 flex items-center justify-between no-print">
        <Link to={`/bookings/${id}`} className="text-sm font-medium text-teal-700 hover:underline">
          ← Back to Booking
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-start justify-between border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
              Sahulat Official Receipt
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
              {receipt.receiptNumber}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Paid on {new Date(receipt.paidAt).toLocaleString()}
            </p>
          </div>

          <div className="text-center">
            <QRCodeSVG value={trackingUrl} size={92} />
            <p className="mt-1 text-[10px] text-slate-500">Scan to track</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-slate-400">Tracking Number</p>
            <p className="font-mono font-bold text-slate-900">{receipt.booking.trackingNumber}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-400">Service</p>
            <p className="font-semibold text-slate-900">{receipt.booking.service?.title}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-400">Customer</p>
            <p className="font-medium text-slate-800">{receipt.booking.customer?.name}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-400">Provider</p>
            <p className="font-medium text-slate-800">{receipt.booking.provider?.name}</p>
          </div>
        </div>

        <div className="mt-6 rounded-xl bg-slate-50 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-600">Wallet Balance Before</span>
            <span className="font-medium">PKR {Number(receipt.balanceBefore).toLocaleString()}</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-sm">
            <span className="text-slate-600">Wallet Balance After</span>
            <span className="font-medium">PKR {Number(receipt.balanceAfter).toLocaleString()}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-900">
            <span>Total Paid (Sahulat Wallet)</span>
            <span className="text-teal-700">PKR {Number(receipt.amount).toLocaleString()}</span>
          </div>
        </div>

        <div className="mt-5 text-xs text-slate-400">
          <p>Idempotency Key: {receipt.idempotencyKey}</p>
          <p className="mt-1">
            Public Tracking Link:{' '}
            <Link to={`/track/${receipt.booking.trackingNumber}`} className="text-teal-700 underline">
              {trackingUrl}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
