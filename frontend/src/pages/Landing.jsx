import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Heart, Star, Calendar, Shield, ChevronRight } from 'lucide-react';

export const Landing = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-pink-100 via-stone-50 to-violet-100 py-20 md:py-32 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <h1 data-testid="hero-title" className="font-serif text-5xl md:text-7xl font-medium text-violet-900 tracking-tight leading-tight">
                Pernikahan Impian Dimulai di Sini
              </h1>
              <p className="text-slate-600 text-lg md:text-xl leading-relaxed">
                Temukan Make Up Artist dan vendor wedding terbaik untuk momen spesial Anda. 
                Booking mudah, harga transparan, layanan terpercaya di Majenang.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  data-testid="browse-packages-button"
                  onClick={() => navigate('/packages')}
                  className="rounded-full px-8 py-6 text-base bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                >
                  Lihat Paket Wedding
                  <ChevronRight className="ml-2 w-5 h-5" />
                </Button>
                <Button
                  data-testid="register-as-vendor-button"
                  onClick={() => navigate('/register')}
                  variant="outline"
                  className="rounded-full px-8 py-6 text-base bg-white text-violet-800 border-2 border-pink-200 hover:bg-pink-50"
                >
                  Daftar Sebagai Vendor
                </Button>
              </div>
            </div>
            <div className="relative hidden md:block">
              <img
                src="https://images.unsplash.com/photo-1631337045757-922b96f63220?w=800&q=80"
                alt="Romantic couple"
                className="rounded-3xl shadow-2xl w-full h-[500px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="text-center mb-16">
            <h2 className="font-serif text-4xl md:text-5xl font-medium text-violet-900 tracking-tight mb-4">
              Kenapa Pilih Majenang Wedding Planner?
            </h2>
            <p className="text-slate-600 text-lg">Platform marketplace wedding terpercaya di Indonesia</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div data-testid="feature-card-1" className="bg-white rounded-3xl p-8 border border-stone-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="w-16 h-16 rounded-full bg-violet-100 flex items-center justify-center mb-6">
                <Star className="w-8 h-8 text-violet-600" />
              </div>
              <h3 className="font-serif text-2xl font-medium text-violet-900 mb-4">Vendor Terpilih</h3>
              <p className="text-slate-600 leading-relaxed">
                Semua vendor telah terverifikasi dan memiliki portofolio profesional untuk memastikan kualitas terbaik.
              </p>
            </div>

            <div data-testid="feature-card-2" className="bg-white rounded-3xl p-8 border border-stone-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="w-16 h-16 rounded-full bg-pink-100 flex items-center justify-center mb-6">
                <Calendar className="w-8 h-8 text-pink-600" />
              </div>
              <h3 className="font-serif text-2xl font-medium text-violet-900 mb-4">Booking Mudah</h3>
              <p className="text-slate-600 leading-relaxed">
                Sistem booking online yang simple dengan pengecekan ketersediaan jadwal secara real-time.
              </p>
            </div>

            <div data-testid="feature-card-3" className="bg-white rounded-3xl p-8 border border-stone-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="w-16 h-16 rounded-full bg-fuchsia-100 flex items-center justify-center mb-6">
                <Shield className="w-8 h-8 text-fuchsia-600" />
              </div>
              <h3 className="font-serif text-2xl font-medium text-violet-900 mb-4">Aman & Transparan</h3>
              <p className="text-slate-600 leading-relaxed">
                Pembayaran terverifikasi dan harga transparan. Tidak ada biaya tersembunyi.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-violet-100 to-pink-100">
        <div className="max-w-4xl mx-auto px-6 md:px-12 text-center">
          <Heart className="w-16 h-16 text-violet-400 fill-violet-400 mx-auto mb-6" />
          <h2 className="font-serif text-4xl md:text-5xl font-medium text-violet-900 tracking-tight mb-6">
            Siap Merencanakan Pernikahan Impian?
          </h2>
          <p className="text-slate-600 text-lg mb-8">
            Bergabung dengan ribuan pasangan yang telah mempercayai Majenang Wedding Planner untuk hari spesial mereka.
          </p>
          <Button
            data-testid="cta-register-button"
            onClick={() => navigate('/register')}
            className="rounded-full px-12 py-7 text-lg bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
          >
            Mulai Sekarang - Gratis!
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-violet-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-6 md:px-12 text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <img 
              src="https://customer-assets.emergentagent.com/job_wedvendo/artifacts/frktgf8i_WPMSlogo.png" 
              alt="Majenang Wedding Planner" 
              className="h-10 w-auto object-contain brightness-0 invert"
            />
            <span className="font-serif text-2xl font-semibold">Majenang Wedding Planner</span>
          </div>
          <p className="text-violet-200">
            © 2025 Majenang Wedding Planner. Marketplace Wedding Terpercaya.
          </p>
        </div>
      </footer>
    </div>
  );
};
