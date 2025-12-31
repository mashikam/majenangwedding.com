import React, { useState, useEffect } from 'react';
import { MUASidebar } from '../../components/MUASidebar';
import { muaAPI, bookingsAPI, reportsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { FileText, Download, Calendar, DollarSign, TrendingUp } from 'lucide-react';

export const MUAReports = () => {
  const [profile, setProfile] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: '',
    end: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profileRes, bookingsRes] = await Promise.all([
        muaAPI.getMyProfile(),
        bookingsAPI.getAll(),
      ]);
      setProfile(profileRes.data);
      setBookings(bookingsRes.data);
    } catch (error) {
      toast.error('Gagal memuat data laporan');
    } finally {
      setLoading(false);
    }
  };

  const getFilteredBookings = () => {
    let filtered = bookings.filter((b) => b.status === 'verified');

    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter((b) => {
        const bookingDate = new Date(b.wedding_date);
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        return bookingDate >= startDate && bookingDate <= endDate;
      });
    }

    return filtered;
  };

  const calculateStats = () => {
    const filtered = getFilteredBookings();
    const totalRevenue = filtered.reduce((sum, b) => sum + b.total_price, 0);
    const avgTransaction = filtered.length > 0 ? totalRevenue / filtered.length : 0;

    return {
      totalBookings: filtered.length,
      totalRevenue,
      avgTransaction,
    };
  };

  const handleDownloadReport = async (format) => {
    if (!profile) return;

    try {
      const params = {};
      if (dateRange.start) params.start_date = dateRange.start;
      if (dateRange.end) params.end_date = dateRange.end;

      const apiCall = format === 'pdf' ? reportsAPI.getMUAPDF : reportsAPI.getMUAExcel;
      const res = await apiCall(profile.user_id, params);

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `laporan_${profile.business_name}_${new Date().toISOString().split('T')[0]}.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Laporan ${format.toUpperCase()} berhasil diunduh`);
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Gagal mengunduh laporan');
    }
  };

  if (loading) {
    return (
      <div className="flex">
        <MUASidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  const stats = calculateStats();

  return (
    <div className="flex min-h-screen bg-stone-50">
      <MUASidebar />
      <div className="flex-1 p-8">
        <h1 className="font-serif text-4xl font-medium text-violet-900 mb-8">Laporan Keuangan</h1>

        {/* Summary Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Total Transaksi</p>
                  <p className="text-4xl font-bold text-blue-900 mt-2">{stats.totalBookings}</p>
                </div>
                <FileText className="w-12 h-12 text-blue-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Pendapatan</p>
                  <p className="text-3xl font-bold text-violet-900 mt-2">
                    Rp {stats.totalRevenue.toLocaleString('id-ID')}
                  </p>
                </div>
                <DollarSign className="w-12 h-12 text-violet-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-pink-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-pink-600 uppercase tracking-wide font-medium">Rata-rata</p>
                  <p className="text-2xl font-bold text-pink-900 mt-2">
                    Rp {stats.avgTransaction.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <TrendingUp className="w-12 h-12 text-pink-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters & Download */}
        <Card className="rounded-3xl border border-stone-100 shadow-md mb-8">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-2xl text-violet-900">Filter & Download Laporan</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div>
                <Label className="text-slate-700 font-medium">Tanggal Mulai</Label>
                <Input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className="rounded-xl h-12 mt-2"
                />
              </div>
              <div>
                <Label className="text-slate-700 font-medium">Tanggal Akhir</Label>
                <Input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className="rounded-xl h-12 mt-2"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={() => handleDownloadReport('pdf')}
                className="rounded-full bg-red-500 hover:bg-red-600"
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
              <Button
                onClick={() => handleDownloadReport('excel')}
                className="rounded-full bg-green-500 hover:bg-green-600"
              >
                <Download className="w-4 h-4 mr-2" />
                Download Excel
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Transactions List */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">
              Detail Transaksi Terverifikasi ({getFilteredBookings().length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {getFilteredBookings().length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada transaksi terverifikasi dalam periode ini</p>
              </div>
            ) : (
              <div className="space-y-3">
                {getFilteredBookings().map((booking) => (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-violet-900">{booking.package_name}</h3>
                      <p className="text-sm text-slate-600">Customer: {booking.customer_name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Tanggal Acara: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-violet-900">
                        Rp {booking.total_price.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {new Date(booking.created_at).toLocaleDateString('id-ID')}
                      </p>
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
