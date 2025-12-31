import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { Heart } from 'lucide-react';

export const Login = () => {
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await login(credentials);
      toast.success('Login berhasil!');
      if (data.user.role === 'admin') {
        navigate('/admin');
      } else if (data.user.role === 'mua') {
        navigate('/mua');
      } else {
        navigate('/customer');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login gagal');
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
          <h2 className="font-serif text-4xl md:text-5xl font-medium text-violet-900 tracking-tight">Selamat Datang</h2>
          <p className="text-slate-600 mt-2">Masuk ke akun Anda</p>
        </div>

        <div className="bg-white/80 backdrop-blur-md border border-pink-100 shadow-lg rounded-3xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
              <Input
                id="email"
                data-testid="login-email-input"
                type="email"
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="nama@email.com"
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
              <Input
                id="password"
                data-testid="login-password-input"
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                required
                className="rounded-xl border-stone-200 bg-stone-50 focus:ring-2 focus:ring-violet-200 focus:border-violet-400 h-12 mt-2"
                placeholder="Password Anda"
              />
            </div>

            <Button
              data-testid="login-submit-button"
              type="submit"
              disabled={loading}
              className="w-full rounded-full h-14 text-base bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              {loading ? 'Masuk...' : 'Masuk'}
            </Button>
          </form>

          <p className="text-center text-slate-600 mt-6">
            Belum punya akun?{' '}
            <Link to="/register" className="text-violet-600 font-semibold hover:text-violet-800">
              Daftar di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
