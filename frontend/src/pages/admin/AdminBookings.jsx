import React, { useState, useEffect } from 'react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { bookingsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { Calendar, Search, Filter, Edit, Trash2, Eye } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import axios from 'axios';

export const AdminBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [editForm, setEditForm] = useState({
    status: '',
    wedding_date: '',
    notes: '',
  });

  const API_BASE = process.env.REACT_APP_BACKEND_URL;

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    filterBookings();
  }, [bookings, search, statusFilter]);

  const fetchBookings = async () => {
    try {
      const res = await bookingsAPI.getAll();
      setBookings(res.data);
    } catch (error) {
      toast.error('Gagal memuat data booking');
    } finally {
      setLoading(false);
    }
  };

  const filterBookings = () => {
    let filtered = [...bookings];

    if (search) {
      filtered = filtered.filter(
        (b) =>
          b.customer_name.toLowerCase().includes(search.toLowerCase()) ||
          b.mua_name.toLowerCase().includes(search.toLowerCase()) ||
          b.package_name.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter((b) => b.status === statusFilter);
    }

    setFilteredBookings(filtered);
  };

  const handleEdit = (booking) => {
    setSelectedBooking(booking);
    setEditForm({
      status: booking.status,
      wedding_date: booking.wedding_date.split('T')[0],
      notes: booking.notes || '',
    });
    setShowEditDialog(true);
  };

  const handleViewDetail = (booking) => {
    setSelectedBooking(booking);
    setShowDetailDialog(true);
  };

  const handleUpdateBooking = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API_BASE}/api/admin/bookings/${selectedBooking.id}`,
        editForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Booking berhasil diupdate');
      setShowEditDialog(false);
      fetchBookings();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengupdate booking');
    }
  };

  const handleDelete = async (bookingId) => {
    if (!window.confirm('Yakin ingin menghapus booking ini? Data pembayaran terkait juga akan dihapus.')) return;

    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `${API_BASE}/api/admin/bookings/${bookingId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Booking berhasil dihapus');
      fetchBookings();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menghapus booking');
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
        <AdminSidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'pending_verification').length,
    verified: bookings.filter((b) => b.status === 'verified').length,
    completed: bookings.filter((b) => b.status === 'completed').length,
  };

  return (
    <div className="flex min-h-screen bg-stone-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <h1 className="font-serif text-4xl font-medium text-violet-900 mb-8">Kelola Booking</h1>

        {/* Edit Dialog */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="bg-white rounded-3xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl text-violet-900">Edit Booking</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label className="text-slate-700 font-medium">Paket</Label>
                <p className="text-violet-900 font-semibold mt-1">{selectedBooking?.package_name}</p>
              </div>

              <div>
                <Label className="text-slate-700 font-medium">Status</Label>
                <Select value={editForm.status} onValueChange={(v) => setEditForm({...editForm, status: v})}>
                  <SelectTrigger className="rounded-xl h-12 mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="pending_payment">Menunggu Pembayaran</SelectItem>
                    <SelectItem value="pending_verification">Menunggu Verifikasi</SelectItem>
                    <SelectItem value="verified">Terverifikasi</SelectItem>
                    <SelectItem value="completed">Selesai</SelectItem>
                    <SelectItem value="cancelled">Dibatalkan</SelectItem>
                    <SelectItem value="rejected">Ditolak</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-slate-700 font-medium">Tanggal Acara</Label>
                <Input
                  type="date"
                  value={editForm.wedding_date}
                  onChange={(e) => setEditForm({...editForm, wedding_date: e.target.value})}
                  className="rounded-xl h-12 mt-2"
                />
              </div>

              <div>
                <Label className="text-slate-700 font-medium">Catatan</Label>
                <Textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm({...editForm, notes: e.target.value})}
                  className="rounded-xl mt-2"
                  rows={3}
                  placeholder="Tambahkan catatan..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  onClick={handleUpdateBooking}
                  className="flex-1 rounded-full h-12 bg-violet-400 hover:bg-violet-500"
                >
                  Simpan Perubahan
                </Button>
                <Button
                  onClick={() => setShowEditDialog(false)}
                  variant="outline"
                  className="flex-1 rounded-full h-12 border-stone-200"
                >
                  Batal
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Dialog */}
        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent className="bg-white rounded-3xl max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl text-violet-900">Detail Booking</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-500 text-sm">Paket</Label>
                    <p className="text-violet-900 font-semibold">{selectedBooking.package_name}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Status</Label>
                    <div className="mt-1">{getStatusBadge(selectedBooking.status)}</div>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Customer</Label>
                    <p className="text-slate-700">{selectedBooking.customer_name}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Vendor</Label>
                    <p className="text-slate-700">{selectedBooking.mua_name}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Tanggal Acara</Label>
                    <p className="text-slate-700">{new Date(selectedBooking.wedding_date).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Total Harga</Label>
                    <p className="text-violet-900 font-bold text-xl">Rp {selectedBooking.total_price.toLocaleString('id-ID')}</p>
                  </div>
                </div>
                {selectedBooking.notes && (
                  <div>
                    <Label className="text-slate-500 text-sm">Catatan</Label>
                    <p className="text-slate-700 bg-stone-50 p-3 rounded-xl mt-1">{selectedBooking.notes}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-100">
                  <div>
                    <Label className="text-slate-500 text-sm">Dibuat</Label>
                    <p className="text-slate-600 text-sm">{new Date(selectedBooking.created_at).toLocaleDateString('id-ID')}</p>
                  </div>
                  <div>
                    <Label className="text-slate-500 text-sm">Terakhir Update</Label>
                    <p className="text-slate-600 text-sm">{new Date(selectedBooking.updated_at).toLocaleDateString('id-ID')}</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Booking</p>
              <p className="text-4xl font-bold text-violet-900 mt-2">{stats.total}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Pending</p>
              <p className="text-4xl font-bold text-blue-900 mt-2">{stats.pending}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Terverifikasi</p>
              <p className="text-4xl font-bold text-green-900 mt-2">{stats.verified}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-purple-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-purple-600 uppercase tracking-wide font-medium">Selesai</p>
              <p className="text-4xl font-bold text-purple-900 mt-2">{stats.completed}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="rounded-3xl border border-stone-100 shadow-md mb-8">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  placeholder="Cari customer, vendor, atau paket..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 rounded-xl h-12"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="rounded-xl h-12">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="all">Semua Status</SelectItem>
                  <SelectItem value="pending_payment">Menunggu Pembayaran</SelectItem>
                  <SelectItem value="pending_verification">Menunggu Verifikasi</SelectItem>
                  <SelectItem value="verified">Terverifikasi</SelectItem>
                  <SelectItem value="completed">Selesai</SelectItem>
                  <SelectItem value="cancelled">Dibatalkan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Bookings List */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">
              Daftar Booking ({filteredBookings.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {filteredBookings.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada booking ditemukan</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBookings.map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl hover:bg-stone-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-violet-900">{booking.package_name}</h3>
                        {getStatusBadge(booking.status)}
                      </div>
                      <p className="text-sm text-slate-600">Customer: {booking.customer_name}</p>
                      <p className="text-sm text-slate-600">Vendor: {booking.mua_name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Tanggal Acara: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div>
                        <p className="text-2xl font-bold text-violet-900">
                          Rp {booking.total_price.toLocaleString('id-ID')}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          Dibuat: {new Date(booking.created_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleViewDetail(booking)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0"
                        >
                          <Eye className="w-4 h-4 text-slate-600" />
                        </Button>
                        <Button
                          onClick={() => handleEdit(booking)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0"
                        >
                          <Edit className="w-4 h-4 text-violet-600" />
                        </Button>
                        <Button
                          onClick={() => handleDelete(booking.id)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
