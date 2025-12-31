import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { MUASidebar } from '../../components/MUASidebar';
import { muaAPI, packagesAPI, bookingsAPI, reportsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Plus, Package, Calendar, Download, Edit, Trash2, DollarSign, User } from 'lucide-react';

export const MUADashboard = () => {
  const [profile, setProfile] = useState(null);
  const [packages, setPackages] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total_bookings: 0, total_revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [showPackageDialog, setShowPackageDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [packageForm, setPackageForm] = useState({
    name: '',
    description: '',
    price: '',
    duration_hours: '',
    includes: '',
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profileRes, packagesRes, bookingsRes] = await Promise.all([
        muaAPI.getMyProfile(),
        packagesAPI.getAll(),
        bookingsAPI.getAll(),
      ]);
      setProfile(profileRes.data);
      setPackages(packagesRes.data);
      setBookings(bookingsRes.data);

      const verifiedBookings = bookingsRes.data.filter(b => b.status === 'verified');
      setStats({
        total_bookings: bookingsRes.data.length,
        total_revenue: verifiedBookings.reduce((sum, b) => sum + b.total_price, 0),
      });
    } catch (error) {
      toast.error('Gagal memuat data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...packageForm,
        price: parseFloat(packageForm.price),
        duration_hours: parseInt(packageForm.duration_hours),
        includes: packageForm.includes.split('\n').filter(i => i.trim()),
      };

      if (editingPackage) {
        await packagesAPI.update(editingPackage.id, data);
        toast.success('Paket berhasil diupdate');
      } else {
        await packagesAPI.create(data);
        toast.success('Paket berhasil dibuat');
      }

      setShowPackageDialog(false);
      setEditingPackage(null);
      setPackageForm({ name: '', description: '', price: '', duration_hours: '', includes: '' });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menyimpan paket');
    }
  };

  const handleEditPackage = (pkg) => {
    setEditingPackage(pkg);
    setPackageForm({
      name: pkg.name,
      description: pkg.description,
      price: pkg.price.toString(),
      duration_hours: pkg.duration_hours.toString(),
      includes: pkg.includes.join('\n'),
    });
    setShowPackageDialog(true);
  };

  const handleDeletePackage = async (id) => {
    if (!window.confirm('Yakin ingin menghapus paket ini?')) return;
    try {
      await packagesAPI.delete(id);
      toast.success('Paket berhasil dihapus');
      fetchData();
    } catch (error) {
      toast.error('Gagal menghapus paket');
    }
  };

  const handleDownloadReport = async (format) => {
    try {
      const apiCall = format === 'pdf' ? reportsAPI.getMUAPDF : reportsAPI.getMUAExcel;
      const res = await apiCall(profile.user_id, {});
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laporan_${profile.business_name}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Laporan ${format.toUpperCase()} berhasil diunduh`);
    } catch (error) {
      toast.error('Gagal mengunduh laporan');
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="mb-12 flex items-center justify-between">
          <div>
            <h1 data-testid="mua-dashboard-title" className="font-serif text-5xl font-medium text-violet-900 mb-2">Dashboard MUA</h1>
            <p className="text-slate-600 text-lg">Selamat datang, {profile?.business_name}</p>
          </div>
          <Button
            data-testid="view-profile-button"
            onClick={() => navigate('/mua/profile')}
            variant="outline"
            className="rounded-full border-violet-200 hover:bg-violet-50"
          >
            <User className="w-4 h-4 mr-2" />
            Kelola Profil
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-12">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Paket</p>
                  <p data-testid="total-packages" className="text-4xl font-bold text-violet-900 mt-2">{packages.length}</p>
                </div>
                <Package className="w-12 h-12 text-violet-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-pink-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-pink-600 uppercase tracking-wide font-medium">Total Booking</p>
                  <p data-testid="total-bookings" className="text-4xl font-bold text-pink-900 mt-2">{stats.total_bookings}</p>
                </div>
                <Calendar className="w-12 h-12 text-pink-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-fuchsia-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-fuchsia-600 uppercase tracking-wide font-medium">Total Pendapatan</p>
                  <p data-testid="total-revenue" className="text-3xl font-bold text-fuchsia-900 mt-2">Rp {stats.total_revenue.toLocaleString('id-ID')}</p>
                </div>
                <DollarSign className="w-12 h-12 text-fuchsia-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex gap-4 mb-8">
          <Dialog open={showPackageDialog} onOpenChange={(open) => {
            setShowPackageDialog(open);
            if (!open) {
              setEditingPackage(null);
              setPackageForm({ name: '', description: '', price: '', duration_hours: '', includes: '' });
            }
          }}>
            <DialogTrigger asChild>
              <Button data-testid="create-package-button" className="rounded-full bg-violet-400 hover:bg-violet-500">
                <Plus className="w-4 h-4 mr-2" />
                Buat Paket Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white rounded-3xl max-w-2xl">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl text-violet-900">
                  {editingPackage ? 'Edit Paket' : 'Buat Paket Baru'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreatePackage} className="space-y-4">
                <div>
                  <Label>Nama Paket</Label>
                  <Input
                    data-testid="package-name-input"
                    value={packageForm.name}
                    onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                    required
                    className="rounded-xl h-12"
                  />
                </div>
                <div>
                  <Label>Deskripsi</Label>
                  <Textarea
                    data-testid="package-description-input"
                    value={packageForm.description}
                    onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                    required
                    className="rounded-xl"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Harga (Rp)</Label>
                    <Input
                      data-testid="package-price-input"
                      type="number"
                      value={packageForm.price}
                      onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                      required
                      className="rounded-xl h-12"
                    />
                  </div>
                  <div>
                    <Label>Durasi (Jam)</Label>
                    <Input
                      data-testid="package-duration-input"
                      type="number"
                      value={packageForm.duration_hours}
                      onChange={(e) => setPackageForm({ ...packageForm, duration_hours: e.target.value })}
                      required
                      className="rounded-xl h-12"
                    />
                  </div>
                </div>
                <div>
                  <Label>Yang Termasuk (satu per baris)</Label>
                  <Textarea
                    data-testid="package-includes-input"
                    value={packageForm.includes}
                    onChange={(e) => setPackageForm({ ...packageForm, includes: e.target.value })}
                    required
                    className="rounded-xl"
                    rows={4}
                    placeholder="Contoh:\nMakeup pengantin\nHairdo\nKostum 3 pasang"
                  />
                </div>
                <Button data-testid="submit-package-button" type="submit" className="w-full rounded-full h-12 bg-violet-400 hover:bg-violet-500">
                  {editingPackage ? 'Update Paket' : 'Buat Paket'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          <Button
            data-testid="download-pdf-button"
            onClick={() => handleDownloadReport('pdf')}
            variant="outline"
            className="rounded-full border-violet-200 hover:bg-violet-50"
          >
            <Download className="w-4 h-4 mr-2" />
            Unduh Laporan PDF
          </Button>

          <Button
            data-testid="download-excel-button"
            onClick={() => handleDownloadReport('excel')}
            variant="outline"
            className="rounded-full border-violet-200 hover:bg-violet-50"
          >
            <Download className="w-4 h-4 mr-2" />
            Unduh Laporan Excel
          </Button>
        </div>

        {/* Packages List */}
        <Card className="rounded-3xl border border-stone-100 mb-8">
          <CardHeader>
            <CardTitle className="font-serif text-3xl text-violet-900">Paket Saya</CardTitle>
          </CardHeader>
          <CardContent>
            {packages.length === 0 ? (
              <p className="text-slate-600 text-center py-8">Belum ada paket. Buat paket pertama Anda!</p>
            ) : (
              <div className="space-y-4">
                {packages.map((pkg) => (
                  <div key={pkg.id} data-testid={`package-item-${pkg.id}`} className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl">
                    <div className="flex-1">
                      <h3 className="font-semibold text-violet-900 text-lg">{pkg.name}</h3>
                      <p className="text-slate-600 text-sm">{pkg.description}</p>
                      <p className="text-violet-600 font-bold mt-2">Rp {pkg.price.toLocaleString('id-ID')}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        data-testid={`edit-package-${pkg.id}`}
                        onClick={() => handleEditPackage(pkg)}
                        variant="ghost"
                        size="sm"
                        className="rounded-full"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        data-testid={`delete-package-${pkg.id}`}
                        onClick={() => handleDeletePackage(pkg.id)}
                        variant="ghost"
                        size="sm"
                        className="rounded-full text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bookings List */}
        <Card className="rounded-3xl border border-stone-100">
          <CardHeader>
            <CardTitle className="font-serif text-3xl text-violet-900">Pesanan Masuk</CardTitle>
          </CardHeader>
          <CardContent>
            {bookings.length === 0 ? (
              <p className="text-slate-600 text-center py-8">Belum ada pesanan</p>
            ) : (
              <div className="space-y-4">
                {bookings.map((booking) => (
                  <div key={booking.id} data-testid={`booking-item-${booking.id}`} className="p-4 bg-stone-50 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-violet-900">{booking.package_name}</h3>
                      <Badge className={`rounded-full ${
                        booking.status === 'verified' ? 'bg-green-100 text-green-800' :
                        booking.status === 'pending_verification' ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {booking.status === 'verified' ? 'Terverifikasi' :
                         booking.status === 'pending_verification' ? 'Menunggu Verifikasi' :
                         'Menunggu Pembayaran'}
                      </Badge>
                    </div>
                    <p className="text-slate-600 text-sm">Customer: {booking.customer_name}</p>
                    <p className="text-slate-600 text-sm">Tanggal: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}</p>
                    <p className="text-violet-600 font-bold mt-2">Rp {booking.total_price.toLocaleString('id-ID')}</p>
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
