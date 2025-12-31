import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../../components/AdminSidebar';
import { adminAPI, bookingsAPI, reportsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { FileText, Download, Calendar, DollarSign, TrendingUp, Package, ArrowLeft } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';

export const AdminReports = () => {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [muas, setMuas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start: '',
    end: '',
  });
  const [reportType, setReportType] = useState('all');
  const [selectedMUA, setSelectedMUA] = useState('all');
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {\n      const [statsRes, bookingsRes, usersRes] = await Promise.all([\n        adminAPI.getStats(),\n        bookingsAPI.getAll(),\n        adminAPI.getUsers(),\n      ]);\n      setStats(statsRes.data);\n      setBookings(bookingsRes.data);\n      setMuas(usersRes.data.filter((u) => u.role === 'mua'));\n    } catch (error) {\n      toast.error('Gagal memuat data laporan');\n    } finally {\n      setLoading(false);\n    }\n  };

  const getFilteredBookings = () => {
    let filtered = [...bookings];

    // Filter by date range
    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter((b) => {
        const bookingDate = new Date(b.wedding_date);
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        return bookingDate >= startDate && bookingDate <= endDate;
      });
    }

    // Filter by report type
    if (reportType !== 'all') {
      if (reportType === 'verified') {
        filtered = filtered.filter((b) => b.status === 'verified');
      } else if (reportType === 'pending') {
        filtered = filtered.filter((b) => b.status === 'pending_verification');
      }
    }

    // Filter by MUA
    if (selectedMUA !== 'all') {
      filtered = filtered.filter((b) => b.mua_id === selectedMUA);
    }

    return filtered;
  };

  const calculateStats = () => {
    const filtered = getFilteredBookings();
    const verifiedBookings = filtered.filter((b) => b.status === 'verified');
    const totalRevenue = verifiedBookings.reduce((sum, b) => sum + b.total_price, 0);
    const avgTransaction = verifiedBookings.length > 0 ? totalRevenue / verifiedBookings.length : 0;

    return {
      totalBookings: filtered.length,
      verifiedBookings: verifiedBookings.length,
      totalRevenue,
      avgTransaction,
    };
  };

  const handleDownloadReport = async (format) => {
    toast.info(`Generating ${format.toUpperCase()} report...`);
    // Since we need system-wide report, we'll use a simple approach
    // In production, you'd have a dedicated endpoint for this
    toast.success(`Report generation feature coming soon!`);
  };

  if (loading) {
    return (
      <div className="flex">
        <AdminSidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  const reportStats = calculateStats();

  return (
    <div className="flex min-h-screen bg-stone-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <div className="mb-8">
          <h1 data-testid="admin-reports-title" className="font-serif text-4xl font-medium text-violet-900">
            Laporan Keuangan
          </h1>
        </div>

        {/* Summary Stats */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Total Booking</p>
                  <p data-testid="total-bookings-stat" className="text-4xl font-bold text-blue-900 mt-2">
                    {reportStats.totalBookings}
                  </p>
                </div>
                <Package className="w-12 h-12 text-blue-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Terverifikasi</p>
                  <p className="text-4xl font-bold text-green-900 mt-2">{reportStats.verifiedBookings}</p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-300" />
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Revenue</p>
                  <p className="text-3xl font-bold text-violet-900 mt-2">
                    Rp {reportStats.totalRevenue.toLocaleString('id-ID')}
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
                    Rp {reportStats.avgTransaction.toLocaleString('id-ID', { maximumFractionDigits: 0 })}
                  </p>
                </div>
                <FileText className="w-12 h-12 text-pink-300" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="rounded-3xl border border-stone-100 shadow-md mb-8">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-2xl text-violet-900">Filter Laporan</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid md:grid-cols-4 gap-6">
              <div>
                <Label className="text-slate-700 font-medium">Tanggal Mulai</Label>
                <Input
                  data-testid="start-date-input"
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                  className="rounded-xl h-12 mt-2"
                />
              </div>
              <div>
                <Label className="text-slate-700 font-medium">Tanggal Akhir</Label>
                <Input
                  data-testid="end-date-input"
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                  className="rounded-xl h-12 mt-2"
                />
              </div>
              <div>
                <Label className="text-slate-700 font-medium">Filter MUA</Label>
                <Select value={selectedMUA} onValueChange={setSelectedMUA}>
                  <SelectTrigger className="rounded-xl h-12 mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="all">Semua MUA</SelectItem>
                    {muas.map((mua) => (
                      <SelectItem key={mua.id} value={mua.id}>
                        {mua.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-700 font-medium">Tipe Laporan</Label>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger data-testid="report-type-select" className="rounded-xl h-12 mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="all">Semua Transaksi</SelectItem>
                    <SelectItem value="verified">Terverifikasi</SelectItem>
                    <SelectItem value="pending">Pending Verifikasi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <Button
                data-testid="download-pdf-report"
                onClick={() => handleDownloadReport('pdf')}
                className="rounded-full bg-red-500 hover:bg-red-600"
              >
                <Download className="w-4 h-4 mr-2" />
                Download PDF
              </Button>
              <Button
                data-testid="download-excel-report"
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
              Detail Transaksi ({getFilteredBookings().length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {getFilteredBookings().length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada transaksi dalam periode ini</p>
              </div>
            ) : (
              <div className="space-y-3">
                {getFilteredBookings().map((booking) => (
                  <div
                    key={booking.id}
                    data-testid={`transaction-item-${booking.id}`}
                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl"
                  >
                    <div className="flex-1">
                      <h3 className="font-semibold text-violet-900">{booking.package_name}</h3>
                      <p className="text-sm text-slate-600">Customer: {booking.customer_name}</p>
                      <p className="text-sm text-slate-600">Vendor: {booking.mua_name}</p>
                      <p className="text-xs text-slate-500 mt-1">
                        Tanggal: {new Date(booking.wedding_date).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-violet-900">
                        Rp {booking.total_price.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Status: {booking.status === 'verified' ? 'Terverifikasi' : 'Pending'}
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
