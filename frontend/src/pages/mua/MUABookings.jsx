import React, { useState, useEffect } from 'react';
import { MUASidebar } from '../../components/MUASidebar';
import { bookingsAPI } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { toast } from 'sonner';
import { Calendar } from 'lucide-react';

export const MUABookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const res = await bookingsAPI.getAll();
      setBookings(res.data);
    } catch (error) {
      toast.error('Gagal memuat data pesanan');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      pending_payment: 'bg-amber-100 text-amber-800',
      pending_verification: 'bg-blue-100 text-blue-800',
      verified: 'bg-green-100 text-green-800',
      completed: 'bg-purple-100 text-purple-800',
      cancelled: 'bg-red-100 text-red-800',
      rejected: 'bg-red-100 text-red-800',
    };

    const labels = {
      pending_payment: 'Menunggu Pembayaran',
      pending_verification: 'Menunggu Verifikasi',
      verified: 'Terverifikasi',
      completed: 'Selesai',
      cancelled: 'Dibatalkan',
      rejected: 'Ditolak',
    };

    return (
      <Badge className={`${variants[status]} rounded-full px-3 py-1`}>
        {labels[status]}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex">
        <MUASidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'pending_verification').length,
    verified: bookings.filter((b) => b.status === 'verified').length,
  };

  return (
    <div className="flex min-h-screen bg-stone-50">
      <MUASidebar />
      <div className="flex-1 p-8">
        <h1 className="font-serif text-4xl font-medium text-violet-900 mb-8">Pesanan Masuk</h1>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Pesanan</p>
              <p className="text-4xl font-bold text-violet-900 mt-2">{stats.total}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Menunggu Verifikasi</p>
              <p className="text-4xl font-bold text-blue-900 mt-2">{stats.pending}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Terverifikasi</p>
              <p className="text-4xl font-bold text-green-900 mt-2">{stats.verified}</p>
            </CardContent>
          </Card>
        </div>

        {/* Bookings List */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">Daftar Pesanan</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {bookings.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Belum ada pesanan masuk</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <Card key={booking.id} className="rounded-2xl border border-stone-100">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-serif text-xl font-semibold text-violet-900">
                              {booking.package_name}
                            </h3>
                            {getStatusBadge(booking.status)}
                          </div>
                          <p className="text-sm text-slate-600">Customer: {booking.customer_name}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-violet-900">
                            Rp {booking.total_price.toLocaleString('id-ID')}
                          </p>
                        </div>
                      </div>

                      <div className="bg-stone-50 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">Tanggal Acara:</span>
                          <span className="font-semibold text-violet-900">
                            {new Date(booking.wedding_date).toLocaleDateString('id-ID', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">Tanggal Booking:</span>
                          <span className="font-medium text-slate-700">
                            {new Date(booking.created_at).toLocaleDateString('id-ID')}
                          </span>
                        </div>
                        {booking.notes && (
                          <div className="pt-2 border-t border-stone-200">
                            <p className="text-xs text-slate-500 uppercase tracking-wide font-medium mb-1">
                              Catatan Customer:
                            </p>
                            <p className="text-sm text-slate-700">{booking.notes}</p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
