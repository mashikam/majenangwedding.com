import React, { useState, useEffect } from 'react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { packagesAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { toast } from 'sonner';
import { Package, Search, MapPin, Eye, Edit, Trash2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export const AdminPackages = () => {
  const [packages, setPackages] = useState([]);
  const [filteredPackages, setFilteredPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [packageForm, setPackageForm] = useState({
    name: '',
    description: '',
    price: '',
    duration_hours: '',
    includes: '',
    is_active: true,
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchPackages();
  }, []);

  useEffect(() => {
    filterPackages();
  }, [packages, search]);

  const fetchPackages = async () => {
    try {
      const res = await packagesAPI.getAll();
      setPackages(res.data);
    } catch (error) {
      toast.error('Gagal memuat data paket');
    } finally {
      setLoading(false);
    }
  };

  const filterPackages = () => {
    let filtered = [...packages];

    if (search) {
      filtered = filtered.filter(
        (pkg) =>
          pkg.name.toLowerCase().includes(search.toLowerCase()) ||
          pkg.mua_profile?.business_name?.toLowerCase().includes(search.toLowerCase())
      );
    }

    setFilteredPackages(filtered);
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
    total: packages.length,
    active: packages.filter((p) => p.is_active).length,
    inactive: packages.filter((p) => !p.is_active).length,
  };

  return (
    <div className="flex min-h-screen bg-stone-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <h1 className="font-serif text-4xl font-medium text-violet-900 mb-8">Kelola Paket</h1>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Paket</p>
              <p className="text-4xl font-bold text-violet-900 mt-2">{stats.total}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Aktif</p>
              <p className="text-4xl font-bold text-green-900 mt-2">{stats.active}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-red-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-red-600 uppercase tracking-wide font-medium">Tidak Aktif</p>
              <p className="text-4xl font-bold text-red-900 mt-2">{stats.inactive}</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="rounded-3xl border border-stone-100 shadow-md mb-8">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Cari nama paket atau vendor..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 rounded-xl h-12"
              />
            </div>
          </CardContent>
        </Card>

        {/* Packages List */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">
              Daftar Paket ({filteredPackages.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {filteredPackages.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada paket ditemukan</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl hover:bg-stone-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-violet-900 text-lg">{pkg.name}</h3>
                        <Badge className={`rounded-full ${pkg.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {pkg.is_active ? 'Aktif' : 'Tidak Aktif'}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{pkg.description}</p>
                      {pkg.mua_profile && (
                        <div className="flex items-center text-sm text-slate-500">
                          <MapPin className="w-4 h-4 mr-1" />
                          <span>{pkg.mua_profile.business_name} • {pkg.mua_profile.location}</span>
                        </div>
                      )}
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div>
                        <p className="text-2xl font-bold text-violet-900">Rp {pkg.price.toLocaleString('id-ID')}</p>
                        <p className="text-xs text-slate-500">{pkg.duration_hours} jam</p>
                      </div>
                      <Button
                        onClick={() => navigate(`/packages/${pkg.id}`)}
                        variant="ghost"
                        size="sm"
                        className="rounded-full"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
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
