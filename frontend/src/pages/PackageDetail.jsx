import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { packagesAPI, reviewsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { toast } from 'sonner';
import { MapPin, Star, Clock, CheckCircle, Calendar, User } from 'lucide-react';

export const PackageDetail = () => {
  const { id } = useParams();
  const [pkg, setPkg] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchPackageDetail();
  }, [id]);

  const fetchPackageDetail = async () => {
    try {
      const res = await packagesAPI.getById(id);
      setPkg(res.data);
      
      if (res.data.mua_id) {
        const reviewsRes = await reviewsAPI.getByMUA(res.data.mua_id);
        setReviews(reviewsRes.data);
      }
    } catch (error) {
      toast.error('Gagal memuat detail paket');
    } finally {
      setLoading(false);
    }
  };

  const handleBook = () => {
    if (!isAuthenticated) {
      toast.error('Silakan login terlebih dahulu');
      navigate('/login');
      return;
    }
    if (user?.role !== 'customer') {
      toast.error('Hanya customer yang dapat melakukan booking');
      return;
    }
    navigate(`/customer/booking/${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <p className="text-slate-600">Memuat...</p>
      </div>
    );
  }

  if (!pkg) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <p className="text-slate-600">Paket tidak ditemukan</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Images */}
          <div>
            <div className="aspect-square bg-gradient-to-br from-violet-100 to-pink-100 rounded-3xl overflow-hidden mb-4">
              {pkg.images && pkg.images.length > 0 ? (
                <img
                  src={`${process.env.REACT_APP_BACKEND_URL}/api/uploads/${pkg.images[0]}`}
                  alt={pkg.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-violet-300 text-8xl">💐</span>
                </div>
              )}
            </div>
          </div>

          {/* Details */}
          <div>
            <h1 data-testid="package-title" className="font-serif text-5xl font-medium text-violet-900 tracking-tight mb-4">
              {pkg.name}
            </h1>
            
            {pkg.mua_profile && (
              <div className="flex items-center text-slate-600 mb-6">
                <User className="w-5 h-5 mr-2" />
                <span className="font-medium">{pkg.mua_profile.business_name}</span>
                <MapPin className="w-5 h-5 ml-4 mr-2" />
                <span>{pkg.mua_profile.location}</span>
              </div>
            )}

            {pkg.mua_profile?.rating > 0 && (
              <div className="flex items-center text-amber-600 mb-6">
                <Star className="w-5 h-5 mr-2 fill-amber-400" />
                <span className="font-semibold">{pkg.mua_profile.rating.toFixed(1)}</span>
                <span className="text-slate-600 ml-2">({pkg.mua_profile.total_reviews} ulasan)</span>
              </div>
            )}

            <div className="bg-violet-50 rounded-2xl p-6 mb-8">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium mb-2">Harga Paket</p>
              <p data-testid="package-price" className="text-4xl font-bold text-violet-900">Rp {pkg.price.toLocaleString('id-ID')}</p>
            </div>

            <div className="mb-8">
              <h3 className="font-serif text-2xl font-medium text-violet-900 mb-4">Deskripsi</h3>
              <p className="text-slate-600 leading-relaxed">{pkg.description}</p>
            </div>

            <div className="mb-8">
              <h3 className="font-serif text-2xl font-medium text-violet-900 mb-4">Yang Termasuk</h3>
              <ul className="space-y-3">
                {pkg.includes.map((item, idx) => (
                  <li key={idx} className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-600">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center text-slate-600 mb-8">
              <Clock className="w-5 h-5 mr-2" />
              <span>Durasi: {pkg.duration_hours} jam</span>
            </div>

            <Button
              data-testid="book-package-button"
              onClick={handleBook}
              className="w-full rounded-full h-14 text-base bg-gradient-to-r from-violet-400 to-fuchsia-400 hover:from-violet-500 hover:to-fuchsia-500 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
            >
              <Calendar className="w-5 h-5 mr-2" />
              Booking Sekarang
            </Button>
          </div>
        </div>

        {/* Reviews */}
        {reviews.length > 0 && (
          <div className="mt-16">
            <h2 className="font-serif text-4xl font-medium text-violet-900 mb-8">Ulasan Pelanggan</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {reviews.map((review) => (
                <Card key={review.id} className="rounded-2xl border border-stone-100">
                  <CardContent className="p-6">
                    <div className="flex items-center mb-4">
                      <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center mr-4">
                        <User className="w-6 h-6 text-violet-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-violet-900">{review.customer_name}</p>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="text-slate-600">{review.comment}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
