import React, { useState, useEffect } from 'react';
import { MUASidebar } from '../../components/MUASidebar';
import { packagesAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Package } from 'lucide-react';

export const MUAPackages = () => {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    duration_hours: '',
    includes: '',
  });

  useEffect(() => {
    fetchPackages();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        duration_hours: parseInt(formData.duration_hours),
        includes: formData.includes.split('\n').filter((i) => i.trim()),
      };

      if (editingPackage) {
        await packagesAPI.update(editingPackage.id, data);
        toast.success('Paket berhasil diupdate');
      } else {
        await packagesAPI.create(data);
        toast.success('Paket berhasil dibuat');
      }

      setShowDialog(false);
      setEditingPackage(null);
      setFormData({ name: '', description: '', price: '', duration_hours: '', includes: '' });
      fetchPackages();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menyimpan paket');
    }
  };

  const handleEdit = (pkg) => {
    setEditingPackage(pkg);
    setFormData({
      name: pkg.name,
      description: pkg.description,
      price: pkg.price.toString(),
      duration_hours: pkg.duration_hours.toString(),
      includes: pkg.includes.join('\n'),
    });
    setShowDialog(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Yakin ingin menghapus paket ini?')) return;
    try {
      await packagesAPI.delete(id);
      toast.success('Paket berhasil dihapus');
      fetchPackages();
    } catch (error) {
      toast.error('Gagal menghapus paket');
    }
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingPackage(null);
    setFormData({ name: '', description: '', price: '', duration_hours: '', includes: '' });
  };

  if (loading) {
    return (
      <div className="flex">
        <MUASidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-stone-50">
      <MUASidebar />
      <div className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-serif text-4xl font-medium text-violet-900">Kelola Paket</h1>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="rounded-full bg-violet-400 hover:bg-violet-500">
                <Plus className="w-4 h-4 mr-2" />
                Buat Paket Baru
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white rounded-3xl max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl text-violet-900">
                  {editingPackage ? 'Edit Paket' : 'Buat Paket Baru'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-slate-700 font-medium">Nama Paket</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="rounded-xl h-12 mt-2"
                    placeholder="Contoh: Paket Lengkap Wedding"
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-slate-700 font-medium">Deskripsi</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    className="rounded-xl mt-2"
                    rows={4}
                    placeholder="Deskripsikan paket Anda secara detail..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price" className="text-slate-700 font-medium">Harga (Rp)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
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
                      value={formData.duration_hours}
                      onChange={(e) => setFormData({ ...formData, duration_hours: e.target.value })}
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
                    value={formData.includes}
                    onChange={(e) => setFormData({ ...formData, includes: e.target.value })}
                    required
                    className="rounded-xl mt-2"
                    rows={6}
                    placeholder="Makeup pengantin\nHairdo\nKostum 3 pasang\nFoto pre-wedding"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" className="flex-1 rounded-full h-12 bg-violet-400 hover:bg-violet-500">
                    {editingPackage ? 'Update Paket' : 'Buat Paket'}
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
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total Paket</p>
              <p className="text-4xl font-bold text-violet-900 mt-2">{packages.length}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Paket Aktif</p>
              <p className="text-4xl font-bold text-green-900 mt-2">
                {packages.filter((p) => p.is_active).length}
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-pink-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-pink-600 uppercase tracking-wide font-medium">Harga Rata-rata</p>
              <p className="text-3xl font-bold text-pink-900 mt-2">
                Rp {packages.length > 0 ? Math.round(packages.reduce((sum, p) => sum + p.price, 0) / packages.length).toLocaleString('id-ID') : 0}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Packages List */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">Daftar Paket Saya</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {packages.length === 0 ? (
              <div className="text-center py-12">
                <Package className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-4">Belum ada paket. Buat paket pertama Anda!</p>
                <Button
                  onClick={() => setShowDialog(true)}
                  className="rounded-full bg-violet-400 hover:bg-violet-500"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Buat Paket
                </Button>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {packages.map((pkg) => (
                  <Card key={pkg.id} className="rounded-2xl border border-stone-100 hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <h3 className="font-serif text-xl font-semibold text-violet-900 mb-1">{pkg.name}</h3>
                          <Badge className={`rounded-full ${pkg.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {pkg.is_active ? 'Aktif' : 'Tidak Aktif'}
                          </Badge>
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
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 mb-4 line-clamp-2">{pkg.description}</p>

                      <div className="bg-violet-50 rounded-xl p-4 mb-4">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs text-violet-600 uppercase tracking-wide font-medium">Harga</span>
                          <span className="text-2xl font-bold text-violet-900">Rp {pkg.price.toLocaleString('id-ID')}</span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">Yang Termasuk:</p>
                        <ul className="space-y-1">
                          {pkg.includes.slice(0, 3).map((item, idx) => (
                            <li key={idx} className="text-sm text-slate-600 flex items-start">
                              <span className="text-violet-400 mr-2">•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                          {pkg.includes.length > 3 && (
                            <li className="text-sm text-violet-600 font-medium">
                              +{pkg.includes.length - 3} lainnya
                            </li>
                          )}
                        </ul>
                      </div>

                      <div className="mt-4 pt-4 border-t border-stone-100">
                        <p className="text-xs text-slate-500">Durasi: {pkg.duration_hours} jam</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
