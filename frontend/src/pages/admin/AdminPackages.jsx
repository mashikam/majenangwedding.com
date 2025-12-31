import React, { useState, useEffect } from 'react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { packagesAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Package, Search, MapPin, Eye, Edit, Trash2, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export const AdminPackages = () => {
  const [packages, setPackages] = useState([]);
  const [filteredPackages, setFilteredPackages] = useState([]);
  const [muas, setMuas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showDialog, setShowDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [isAddMode, setIsAddMode] = useState(false);
  const [packageForm, setPackageForm] = useState({
    mua_id: '',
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
    fetchMuas();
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

  const fetchMuas = async () => {
    try {
      const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_BASE}/admin/muas`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMuas(res.data);
    } catch (error) {
      console.error('Failed to fetch MUAs:', error);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;
      const token = localStorage.getItem('token');

      if (isAddMode) {
        // Create new package
        const data = {
          mua_id: packageForm.mua_id,
          name: packageForm.name,
          description: packageForm.description,
          price: parseFloat(packageForm.price),
          duration_hours: parseInt(packageForm.duration_hours),
          includes: packageForm.includes.split('\n').filter((i) => i.trim()),
        };

        await axios.post(`${API_BASE}/admin/packages`, data, {
          headers: { Authorization: `Bearer ${token}` }
        });
        toast.success('Paket berhasil dibuat');
      } else if (editingPackage) {
        // Update existing package
        const data = {
          name: packageForm.name,
          description: packageForm.description,
          price: parseFloat(packageForm.price),
          duration_hours: parseInt(packageForm.duration_hours),
          includes: packageForm.includes.split('\n').filter((i) => i.trim()),
          is_active: packageForm.is_active,
        };

        await axios.put(
          `${API_BASE}/admin/packages/${editingPackage.id}`,
          data,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('Paket berhasil diupdate');
      }

      handleCloseDialog();
      fetchPackages();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menyimpan paket');
    }
  };

  const handleAdd = () => {
    setIsAddMode(true);
    setEditingPackage(null);
    setPackageForm({
      mua_id: '',
      name: '',
      description: '',
      price: '',
      duration_hours: '',
      includes: '',
      is_active: true,
    });
    setShowDialog(true);
  };

  const handleEdit = (pkg) => {
    setIsAddMode(false);
    setEditingPackage(pkg);
    setPackageForm({
      mua_id: pkg.mua_id,
      name: pkg.name,
      description: pkg.description,
      price: pkg.price.toString(),
      duration_hours: pkg.duration_hours.toString(),
      includes: pkg.includes.join('\n'),
      is_active: pkg.is_active,
    });
    setShowDialog(true);
  };

  const handleDelete = async (packageId) => {
    if (!window.confirm('Yakin ingin menghapus paket ini?')) return;

    try {
      const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;
      const token = localStorage.getItem('token');

      await axios.delete(
        `${API_BASE}/admin/packages/${packageId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success('Paket berhasil dihapus');
      fetchPackages();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menghapus paket');
    }
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingPackage(null);
    setIsAddMode(false);
    setPackageForm({ mua_id: '', name: '', description: '', price: '', duration_hours: '', includes: '', is_active: true });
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
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-serif text-4xl font-medium text-violet-900">Kelola Paket</h1>
          <Button onClick={handleAdd} className="rounded-full bg-violet-400 hover:bg-violet-500">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Paket
          </Button>
        </div>

        {/* Add/Edit Dialog */}
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="bg-white rounded-3xl max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="font-serif text-2xl text-violet-900">
                {isAddMode ? 'Tambah Paket Baru' : 'Edit Paket'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isAddMode && (
                <div>
                  <Label htmlFor="mua" className="text-slate-700 font-medium">Pilih MUA/Vendor</Label>
                  <Select
                    value={packageForm.mua_id}
                    onValueChange={(value) => setPackageForm({ ...packageForm, mua_id: value })}
                  >
                    <SelectTrigger className="rounded-xl h-12 mt-2">
                      <SelectValue placeholder="Pilih MUA..." />
                    </SelectTrigger>
                    <SelectContent>
                      {muas.map((mua) => (
                        <SelectItem key={mua.id} value={mua.id}>
                          {mua.profile?.business_name || mua.full_name} - {mua.profile?.location || 'Lokasi belum diset'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="name" className="text-slate-700 font-medium">Nama Paket</Label>
                <Input
                  id="name"
                  value={packageForm.name}
                  onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                  required
                  className="rounded-xl h-12 mt-2"
                  placeholder="Contoh: Paket Lengkap Wedding"
                />
              </div>

              <div>
                <Label htmlFor="description" className="text-slate-700 font-medium">Deskripsi</Label>
                <Textarea
                  id="description"
                  value={packageForm.description}
                  onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })}
                  required
                  className="rounded-xl mt-2"
                  rows={4}
                  placeholder="Deskripsikan paket secara detail..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price" className="text-slate-700 font-medium">Harga (Rp)</Label>
                  <Input
                    id="price"
                    type="number"
                    value={packageForm.price}
                    onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                    required
                    className="rounded-xl h-12 mt-2"
                    placeholder="5000000"
                  />
                </div>
                <div>
                  <Label htmlFor="duration" className="text-slate-700 font-medium">Durasi (Jam)</Label>
                  <Input
                    id="duration"
                    type="number"
                    value={packageForm.duration_hours}
                    onChange={(e) => setPackageForm({ ...packageForm, duration_hours: e.target.value })}
                    required
                    className="rounded-xl h-12 mt-2"
                    placeholder="8"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="includes" className="text-slate-700 font-medium">Yang Termasuk (satu per baris)</Label>
                <Textarea
                  id="includes"
                  value={packageForm.includes}
                  onChange={(e) => setPackageForm({ ...packageForm, includes: e.target.value })}
                  required
                  className="rounded-xl mt-2"
                  rows={6}
                  placeholder="Makeup pengantin&#10;Hairdo&#10;Kostum 3 pasang&#10;Foto pre-wedding"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" className="flex-1 rounded-full h-12 bg-violet-400 hover:bg-violet-500">
                  {isAddMode ? 'Tambah Paket' : 'Update Paket'}
                </Button>
                <Button
                  type="button"
                  onClick={handleCloseDialog}
                  variant="outline"
                  className="flex-1 rounded-full h-12 border-stone-200"
                >
                  Batal
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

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
                <p className="text-slate-600 mb-4">Tidak ada paket ditemukan</p>
                <Button onClick={handleAdd} className="rounded-full bg-violet-400 hover:bg-violet-500">
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Paket Pertama
                </Button>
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
                      <p className="text-sm text-slate-600 mb-2 line-clamp-1">{pkg.description}</p>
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
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleEdit(pkg)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0"
                        >
                          <Edit className="w-4 h-4 text-violet-600" />
                        </Button>
                        <Button
                          onClick={() => handleDelete(pkg.id)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                        <Button
                          onClick={() => navigate(`/packages/${pkg.id}`)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0"
                        >
                          <Eye className="w-4 h-4 text-slate-600" />
                        </Button>
                      </div>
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
