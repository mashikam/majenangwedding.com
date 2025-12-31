import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { packagesAPI } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent } from '../components/ui/card';
import { toast } from 'sonner';
import { Search, MapPin, Star, DollarSign } from 'lucide-react';

export const Packages = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async (filters = {}) => {
    try {
      const params = { ...filters };
      if (search) params.search = search;
      if (minPrice) params.min_price = minPrice;
      if (maxPrice) params.max_price = maxPrice;

      const res = await packagesAPI.getAll(params);
      setPackages(res.data);
    } catch (error) {
      toast.error('Gagal memuat paket');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPackages();
  };

  return (
    <div className="min-h-screen bg-stone-50 py-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="text-center mb-12">
          <h1 data-testid="packages-title" className="font-serif text-5xl md:text-6xl font-medium text-violet-900 tracking-tight mb-4">
            Paket Wedding
          </h1>
          <p className="text-slate-600 text-lg">Temukan paket wedding yang sesuai dengan impian Anda</p>
        </div>

        {/* Search & Filters */}
        <form onSubmit={handleSearch} className="bg-white rounded-3xl p-6 shadow-md border border-stone-100 mb-12">
          <div className="grid md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <Input
                data-testid="search-input"
                placeholder="Cari paket atau vendor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-xl h-12"
              />
            </div>
            <Input
              data-testid="min-price-input"
              type="number"
              placeholder="Harga Min"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="rounded-xl h-12"
            />
            <Input
              data-testid="max-price-input"
              type="number"
              placeholder="Harga Max"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="rounded-xl h-12"
            />
          </div>
          <Button
            data-testid="search-button"
            type="submit"
            className="mt-4 rounded-full px-8 bg-violet-400 hover:bg-violet-500"
          >
            <Search className="w-4 h-4 mr-2" />
            Cari
          </Button>
        </form>

        {/* Packages Grid */}
        {loading ? (
          <div className="text-center py-20">
            <p className="text-slate-600">Memuat paket...</p>
          </div>
        ) : packages.length === 0 ? (
          <div data-testid="no-packages" className="text-center py-20">
            <p className="text-slate-600 text-lg">Belum ada paket tersedia</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {packages.map((pkg) => (
              <Card
                key={pkg.id}
                data-testid={`package-card-${pkg.id}`}
                onClick={() => navigate(`/packages/${pkg.id}`)}
                className="rounded-3xl border border-stone-100 shadow-sm hover:shadow-xl hover:border-pink-200 transition-all duration-300 cursor-pointer overflow-hidden group"
              >
                <div className="aspect-[4/3] bg-gradient-to-br from-violet-100 to-pink-100 relative overflow-hidden">
                  {pkg.images && pkg.images.length > 0 ? (
                    <img
                      src={`${process.env.REACT_APP_BACKEND_URL}/api/uploads/${pkg.images[0]}`}
                      alt={pkg.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-violet-300 text-6xl">💐</span>
                    </div>
                  )}
                </div>
                <CardContent className="p-6">
                  <h3 className="font-serif text-2xl font-medium text-violet-900 mb-2">{pkg.name}</h3>
                  <p className="text-slate-600 text-sm mb-4 line-clamp-2">{pkg.description}</p>
                  
                  {pkg.mua_profile && (
                    <div className="flex items-center text-sm text-slate-600 mb-2">
                      <MapPin className="w-4 h-4 mr-1" />
                      {pkg.mua_profile.business_name} • {pkg.mua_profile.location}
                    </div>
                  )}

                  {pkg.mua_profile?.rating > 0 && (
                    <div className="flex items-center text-sm text-amber-600 mb-4">
                      <Star className="w-4 h-4 mr-1 fill-amber-400" />
                      {pkg.mua_profile.rating.toFixed(1)} ({pkg.mua_profile.total_reviews} ulasan)
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-stone-100">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">Harga</p>
                      <p className="text-2xl font-bold text-violet-900">Rp {pkg.price.toLocaleString('id-ID')}</p>
                    </div>
                    <Button
                      data-testid={`view-package-${pkg.id}`}
                      className="rounded-full bg-violet-400 hover:bg-violet-500"
                    >
                      Lihat Detail
                    </Button>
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
