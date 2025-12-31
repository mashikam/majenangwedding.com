import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../../components/AdminSidebar';
import { adminAPI, bookingsAPI, paymentsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { Users, Package, DollarSign, AlertCircle, Check, X, Eye, FileText, Settings } from 'lucide-react';

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, bookingsRes] = await Promise.all([
        adminAPI.getStats(),
        bookingsAPI.getAll(),
      ]);
      setStats(statsRes.data);
      setBookings(bookingsRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleViewPayment = async (booking) => {
    try {
      const res = await paymentsAPI.getByBooking(booking.id);
      setPayment(res.data);
      setSelectedBooking(booking);
    } catch (error) {
      toast.error('Gagal memuat detail pembayaran');
    }
  };

  const handleVerifyPayment = async (status) => {
    try {
      await paymentsAPI.verify(selectedBooking.id, {
        status,
        notes: verificationNotes,
      });
      toast.success(`Pembayaran ${status === 'verified' ? 'diverifikasi' : 'ditolak'}`);
      setSelectedBooking(null);
      setPayment(null);
      setVerificationNotes('');
      fetchData();
    } catch (error) {
      toast.error('Gagal memverifikasi pembayaran');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  const pendingBookings = bookings.filter(b => b.status === 'pending_verification');

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="mb-8 flex items-center justify-between">
          <h1 data-testid="admin-dashboard-title" className="font-serif text-5xl font-medium text-violet-900">Admin Dashboard</h1>
          <div className="flex gap-3">
            <Button
              data-testid="user-management-button"
              onClick={() => navigate('/admin/users')}
              variant="outline"
              className="rounded-full border-violet-200 hover:bg-violet-50"
            >
              <Users className="w-4 h-4 mr-2" />
              Kelola User
            </Button>
            <Button
              data-testid="reports-button"
              onClick={() => navigate('/admin/reports')}
              variant="outline"
              className="rounded-full border-violet-200 hover:bg-violet-50"
            >
              <FileText className="w-4 h-4 mr-2" />
              Laporan Keuangan
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-12">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Total Customer</p>
                  <p data-testid="total-customers" className="text-4xl font-bold text-blue-900 mt-2">{stats?.total_customers || 0}</p>
                </div>
                <Users className="w-12 h-12 text-blue-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-purple-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600 uppercase tracking-wide font-medium">Total MUA</p>
                  <p data-testid="total-muas" className="text-4xl font-bold text-purple-900 mt-2">{stats?.total_muas || 0}</p>
                </div>
                <Package className="w-12 h-12 text-purple-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Total Booking</p>
                  <p data-testid="total-admin-bookings" className="text-4xl font-bold text-green-900 mt-2">{stats?.total_bookings || 0}</p>
                </div>
                <DollarSign className="w-12 h-12 text-green-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-amber-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-amber-600 uppercase tracking-wide font-medium">Perlu Verifikasi</p>
                  <p data-testid="pending-verifications" className="text-4xl font-bold text-amber-900 mt-2">{stats?.pending_verifications || 0}</p>
                </div>
                <AlertCircle className="w-12 h-12 text-amber-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Verifications */}
        <Card className="rounded-3xl border border-stone-100 mb-8">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">Pembayaran Perlu Verifikasi</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {pendingBookings.length === 0 ? (
              <p className="text-slate-600 text-center py-8">Tidak ada pembayaran yang perlu diverifikasi</p>
            ) : (
              <div className="space-y-4">
                {pendingBookings.map((booking) => (
                  <div key={booking.id} data-testid={`pending-booking-${booking.id}`} className="flex items-center justify-between p-4 bg-amber-50 rounded-2xl border border-amber-200">
                    <div className="flex-1">
                      <h3 className="font-semibold text-violet-900 text-lg">{booking.package_name}</h3>
                      <p className="text-slate-600 text-sm">Customer: {booking.customer_name}</p>
                      <p className="text-slate-600 text-sm">Vendor: {booking.mua_name}</p>
                      <p className="text-slate-600 text-sm">Tanggal: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}</p>
                      <p className="text-violet-600 font-bold mt-2">Rp {booking.total_price.toLocaleString('id-ID')}</p>
                    </div>
                    <Button
                      data-testid={`view-payment-${booking.id}`}
                      onClick={() => handleViewPayment(booking)}
                      className="rounded-full bg-violet-400 hover:bg-violet-500"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Verifikasi
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* All Bookings */}
        <Card className="rounded-3xl border border-stone-100">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">Semua Booking</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {bookings.length === 0 ? (
              <p className="text-slate-600 text-center py-8">Belum ada booking</p>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div key={booking.id} data-testid={`booking-item-${booking.id}`} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-violet-900">{booking.package_name}</h3>
                        <Badge className={`rounded-full ${
                          booking.status === 'verified' ? 'bg-green-100 text-green-800' :
                          booking.status === 'pending_verification' ? 'bg-amber-100 text-amber-800' :
                          booking.status === 'pending_payment' ? 'bg-blue-100 text-blue-800' :
                          'bg-slate-100 text-slate-800'
                        }`}>
                          {booking.status === 'verified' ? 'Terverifikasi' :
                           booking.status === 'pending_verification' ? 'Menunggu Verifikasi' :
                           booking.status === 'pending_payment' ? 'Menunggu Pembayaran' :
                           booking.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600 text-sm">Customer: {booking.customer_name}</p>
                      <p className="text-slate-600 text-sm">Vendor: {booking.mua_name}</p>
                      <p className="text-slate-600 text-sm">Tanggal: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}</p>
                      <p className="text-violet-600 font-bold mt-2">Rp {booking.total_price.toLocaleString('id-ID')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Payment Verification Dialog */}
      <Dialog open={!!selectedBooking} onOpenChange={(open) => !open && setSelectedBooking(null)}>
        <DialogContent className="bg-white rounded-3xl max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-violet-900">Verifikasi Pembayaran</DialogTitle>
          </DialogHeader>
          {payment && (
            <div className="space-y-6">
              <div className="bg-stone-50 rounded-2xl p-6">
                <h3 className="font-semibold text-violet-900 mb-4">Detail Booking</h3>
                <div className="space-y-2 text-sm">
                  <p><strong>Paket:</strong> {selectedBooking.package_name}</p>
                  <p><strong>Customer:</strong> {selectedBooking.customer_name}</p>
                  <p><strong>Total:</strong> Rp {selectedBooking.total_price.toLocaleString('id-ID')}</p>
                  <p><strong>Bank:</strong> {payment.bank_name} - {payment.account_number}</p>
                  {payment.payment_date && (
                    <p><strong>Tanggal Transfer:</strong> {new Date(payment.payment_date).toLocaleString('id-ID')}</p>
                  )}
                </div>
              </div>

              {payment.proof_image && (
                <div>
                  <Label className="text-slate-700 font-medium mb-2 block">Bukti Transfer</Label>
                  <img
                    src={`${process.env.REACT_APP_BACKEND_URL}/api/uploads/${payment.proof_image}`}
                    alt="Bukti Transfer"
                    className="w-full rounded-2xl border border-stone-200"
                  />
                </div>
              )}

              <div>
                <Label className="text-slate-700 font-medium mb-2 block">Catatan Verifikasi (Opsional)</Label>
                <Textarea
                  data-testid="verification-notes-input"
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  className="rounded-xl"
                  rows={3}
                  placeholder="Tambahkan catatan jika diperlukan..."
                />
              </div>

              <div className="flex gap-4">
                <Button
                  data-testid="verify-button"
                  onClick={() => handleVerifyPayment('verified')}
                  className="flex-1 rounded-full h-12 bg-green-500 hover:bg-green-600"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Verifikasi
                </Button>
                <Button
                  data-testid="reject-button"
                  onClick={() => handleVerifyPayment('rejected')}
                  variant="outline"
                  className="flex-1 rounded-full h-12 border-red-200 text-red-600 hover:bg-red-50"
                >
                  <X className="w-4 h-4 mr-2" />
                  Tolak
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
