import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingsAPI, paymentsAPI, bankAccountsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Calendar, Package, Upload, CreditCard, X } from 'lucide-react';

export const CustomerOrders = () => {
  const [bookings, setBookings] = useState([]);
  const [banks, setBanks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState(null);
  const [selectedBank, setSelectedBank] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [bookingsRes, banksRes] = await Promise.all([
        bookingsAPI.getAll(),
        bankAccountsAPI.getAll(),
      ]);
      setBookings(bookingsRes.data);
      setBanks(banksRes.data);
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (bookingId, file) => {
    if (!selectedBank) {
      toast.error('Pilih bank terlebih dahulu');
      return;
    }

    const selectedBankAccount = banks.find(b => b.id === selectedBank);
    if (!selectedBankAccount) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('bank_name', selectedBankAccount.bank_name);
    formData.append('account_number', selectedBankAccount.account_number);

    try {
      await paymentsAPI.uploadProof(bookingId, formData);
      toast.success('Bukti pembayaran berhasil diupload');
      fetchData();
      setUploadingId(null);
      setSelectedBank('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Upload gagal');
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
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex items-center justify-between mb-8">
          <h1 data-testid="orders-title" className="font-serif text-5xl font-medium text-violet-900">Pesanan Saya</h1>
          <Button
            data-testid="browse-packages-button"
            onClick={() => navigate('/packages')}
            className="rounded-full bg-violet-400 hover:bg-violet-500"
          >
            <Package className="w-4 h-4 mr-2" />
            Cari Paket Lain
          </Button>
        </div>

        {bookings.length === 0 ? (
          <Card className="rounded-3xl border border-stone-100">
            <CardContent className="p-12 text-center">
              <Package className="w-16 h-16 text-violet-300 mx-auto mb-4" />
              <p className="text-slate-600 text-lg mb-4">Belum ada pesanan</p>
              <Button onClick={() => navigate('/packages')} className="rounded-full bg-violet-400 hover:bg-violet-500">
                Mulai Booking
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <Card key={booking.id} data-testid={`order-card-${booking.id}`} className="rounded-3xl border border-stone-100 shadow-sm">
                <CardHeader className="border-b border-stone-100">
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-serif text-2xl text-violet-900">{booking.package_name}</CardTitle>
                    {getStatusBadge(booking.status)}
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div className="flex items-center text-slate-600">
                        <Calendar className="w-5 h-5 mr-2" />
                        <span>Tanggal Acara: <strong>{new Date(booking.wedding_date).toLocaleDateString('id-ID')}</strong></span>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Vendor</p>
                        <p className="font-semibold text-violet-900">{booking.mua_name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Total Harga</p>
                        <p className="text-2xl font-bold text-violet-900">Rp {booking.total_price.toLocaleString('id-ID')}</p>
                      </div>
                    </div>

                    <div className="flex flex-col justify-end space-y-3">
                      {booking.status === 'pending_payment' && (
                        <Dialog open={uploadingId === booking.id} onOpenChange={(open) => !open && setUploadingId(null)}>
                          <DialogTrigger asChild>
                            <Button
                              data-testid={`upload-proof-${booking.id}`}
                              onClick={() => setUploadingId(booking.id)}
                              className="rounded-full bg-green-500 hover:bg-green-600"
                            >
                              <Upload className="w-4 h-4 mr-2" />
                              Upload Bukti Transfer
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="bg-white rounded-3xl">
                            <DialogHeader>
                              <DialogTitle className="font-serif text-2xl text-violet-900">Upload Bukti Pembayaran</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6">
                              <div>
                                <Label className="text-slate-700 font-medium mb-2 block">Pilih Bank Tujuan</Label>
                                <Select value={selectedBank} onValueChange={setSelectedBank}>
                                  <SelectTrigger data-testid="select-bank" className="rounded-xl h-12">
                                    <SelectValue placeholder="Pilih bank..." />
                                  </SelectTrigger>
                                  <SelectContent className="bg-white">
                                    {banks.map((bank) => (
                                      <SelectItem key={bank.id} value={bank.id}>
                                        {bank.bank_name} - {bank.account_number} ({bank.account_holder})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label className="text-slate-700 font-medium mb-2 block">Upload File</Label>
                                <input
                                  data-testid="file-upload-input"
                                  type="file"
                                  accept="image/*,.pdf"
                                  onChange={(e) => e.target.files[0] && handleFileUpload(booking.id, e.target.files[0])}
                                  className="w-full"
                                />
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}

                      {booking.status === 'pending_verification' && (
                        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-200">
                          <p className="text-blue-900 font-medium">Menunggu Verifikasi Admin</p>
                          <p className="text-sm text-blue-700">Pembayaran Anda sedang diverifikasi</p>
                        </div>
                      )}

                      {booking.status === 'verified' && (
                        <div className="bg-green-50 rounded-2xl p-4 border border-green-200">
                          <p className="text-green-900 font-medium">✓ Pembayaran Terverifikasi</p>
                          <p className="text-sm text-green-700">Vendor akan menghubungi Anda</p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
