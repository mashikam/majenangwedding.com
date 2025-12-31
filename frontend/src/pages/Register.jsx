import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { Heart } from 'lucide-react';

export const Register = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    phone: '',
    role: 'customer',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(formData);
      toast.success('Registrasi berhasil!');
      if (formData.role === 'admin') {
        navigate('/admin');
      } else if (formData.role === 'mua') {
        navigate('/mua');
      } else {
        navigate('/customer');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registrasi gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-stone-50 to-violet-100 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex flex-col items-center mb-6">
            <img 
              src="https://customer-assets.emergentagent.com/job_wedvendo/artifacts/frktgf8i_WPMSlogo.png" 
              alt="Majenang Wedding Planner" 
              className="h-16 w-auto object-contain mb-2"
            />
            <span className="font-serif text-2xl font-semibold text-violet-900">Majenang Wedding Planner</span>
          </Link>
          <h2 className="font-serif text-4xl md:text-5xl font-medium text-violet-900 tracking-tight">Daftar Akun</h2>
          <p className="text-slate-600 mt-2">Bergabung dengan marketplace wedding terbaik</p>
        </div>

        <div className="bg-white/80 backdrop-blur-md border border-pink-100 shadow-lg rounded-3xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="full_name" className="text-slate-700 font-medium">Nama Lengkap</Label>
              <Input
                id="full_name"
                data-testid="register-fullname-input"
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="Masukkan nama lengkap"
              />
            </div>

            <div>
              <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
              <Input
                id="email"
                data-testid="register-email-input"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="nama@email.com"
              />
            </div>

            <div>
              <Label htmlFor="phone" className="text-slate-700 font-medium">No. Telepon</Label>
              <Input
                id="phone"
                data-testid="register-phone-input"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="081234567890"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
              <Input
                id="password"
                data-testid="register-password-input"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="Minimal 6 karakter"
              />
            </div>

            <div>
              <Label htmlFor="role" className="text-slate-700 font-medium">Daftar Sebagai</Label>
              <Select value={formData.role} onValueChange={(value) => setFormData({ ...formData, role: value })}>
                <SelectTrigger data-testid="register-role-select" className="rounded-xl border-stone-200 bg-stone-50 h-12 mt-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="customer">Customer (Calon Pengantin)</SelectItem>
                  <SelectItem value="mua">MUA/Vendor</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              data-testid="register-submit-button"
              type="submit"
              disabled={loading}
              className="w-full rounded-full h-14 text-base bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              {loading ? 'Mendaftar...' : 'Daftar Sekarang'}
            </Button>
          </form>

          <p className="text-center text-slate-600 mt-6">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-violet-600 font-semibold hover:text-violet-800">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
