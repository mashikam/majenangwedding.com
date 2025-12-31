import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { packagesAPI, bookingsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { toast } from 'sonner';

export const BookingForm = () => {
  const { packageId } = useParams();
  const [pkg, setPkg] = useState(null);
  const [formData, setFormData] = useState({
    wedding_date: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPackage();
  }, [packageId]);

  const fetchPackage = async () => {
    try {
      const res = await packagesAPI.getById(packageId);
      setPkg(res.data);
    } catch (error) {
      toast.error('Gagal memuat paket');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await bookingsAPI.create({
        package_id: packageId,
        ...formData,
      });
      toast.success('Booking berhasil! Silakan lakukan pembayaran');
      navigate('/customer/orders');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Booking gagal');
    } finally {
      setLoading(false);
    }
  };

  if (!pkg) return <div className="p-8">Loading...</div>;

  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-3xl mx-auto px-6">
        <h1 className="font-serif text-4xl font-medium text-violet-900 mb-8">Booking Paket</h1>

        <div className="bg-white rounded-3xl p-8 shadow-md border border-stone-100 mb-8">
          <h2 className="font-serif text-2xl font-medium text-violet-900 mb-4">{pkg.name}</h2>
          <p className="text-slate-600 mb-4">{pkg.description}</p>
          <p className="text-3xl font-bold text-violet-900">Rp {pkg.price.toLocaleString('id-ID')}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 shadow-md border border-stone-100 space-y-6">
          <div>
            <Label htmlFor="wedding_date" className="text-slate-700 font-medium">Tanggal Acara Wedding</Label>
            <Input
              id="wedding_date"
              data-testid="wedding-date-input"
              type="date"
              value={formData.wedding_date}
              onChange={(e) => setFormData({ ...formData, wedding_date: e.target.value })}
              min={minDateStr}
              required
              className="rounded-xl border-stone-200 bg-stone-50 h-12 mt-2"
            />
            <p className="text-sm text-slate-500 mt-2">Pilih tanggal untuk acara wedding Anda</p>
          </div>

          <div>
            <Label htmlFor="notes" className="text-slate-700 font-medium">Catatan Tambahan (Opsional)</Label>
            <Textarea
              id="notes"
              data-testid="booking-notes-input"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="rounded-xl border-stone-200 bg-stone-50 mt-2"
              rows={4}
              placeholder="Tambahkan catatan atau permintaan khusus..."
            />
          </div>

          <div className="bg-amber-50 rounded-2xl p-6 border border-amber-200">
            <p className="text-amber-900 font-medium mb-2">⚠️ Penting</p>
            <ul className="text-sm text-amber-800 space-y-1">
              <li>• Pastikan tanggal yang Anda pilih belum dibooking orang lain</li>
              <li>• Setelah booking, silakan lakukan pembayaran dalam 24 jam</li>
              <li>• Upload bukti transfer untuk verifikasi admin</li>
            </ul>
          </div>

          <Button
            data-testid="submit-booking-button"
            type="submit"
            disabled={loading}
            className="w-full rounded-full h-14 text-base bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            {loading ? 'Memproses...' : 'Konfirmasi Booking'}
          </Button>
        </form>
      </div>
    </div>
  );
};
