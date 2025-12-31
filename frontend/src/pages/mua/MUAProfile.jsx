import React, { useState, useEffect } from 'react';
import { MUASidebar } from '../../components/MUASidebar';
import { muaAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { User, MapPin, Star, Save } from 'lucide-react';

export const MUAProfile = () => {
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    business_name: '',
    description: '',
    location: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await muaAPI.getMyProfile();
      setProfile(res.data);
      setFormData({
        business_name: res.data.business_name,
        description: res.data.description,
        location: res.data.location,
      });
    } catch (error) {
      toast.error('Gagal memuat profil');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await muaAPI.updateProfile(formData);
      toast.success('Profil berhasil diupdate');
      setEditing(false);
      fetchProfile();
    } catch (error) {
      toast.error('Gagal mengupdate profil');
    }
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
        <h1 data-testid="mua-profile-title" className="font-serif text-4xl font-medium text-violet-900 mb-8">
          Profil Bisnis
        </h1>

        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <div className="flex items-center justify-between">
              <CardTitle className="font-serif text-3xl text-violet-900">Informasi Bisnis</CardTitle>
              {!editing && (
                <Button
                  data-testid="edit-profile-button"
                  onClick={() => setEditing(true)}
                  className="rounded-full bg-violet-400 hover:bg-violet-500"
                >
                  Edit Profil
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-8">
            {editing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label htmlFor="business_name" className="text-slate-700 font-medium">Nama Bisnis</Label>
                  <Input
                    id="business_name"
                    data-testid="business-name-input"
                    value={formData.business_name}
                    onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                    required
                    className="rounded-xl border-stone-200 bg-stone-50 h-12 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="location" className="text-slate-700 font-medium">Lokasi</Label>
                  <Input
                    id="location"
                    data-testid="location-input"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    required
                    className="rounded-xl border-stone-200 bg-stone-50 h-12 mt-2"
                    placeholder="Contoh: Jakarta Selatan"
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-slate-700 font-medium">Deskripsi Bisnis</Label>
                  <Textarea
                    id="description"
                    data-testid="description-input"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    required
                    className="rounded-xl border-stone-200 bg-stone-50 mt-2"
                    rows={6}
                    placeholder="Ceritakan tentang bisnis MUA Anda..."
                  />
                </div>

                <div className="flex gap-4">
                  <Button
                    data-testid="save-profile-button"
                    type="submit"
                    className="flex-1 rounded-full h-12 bg-green-500 hover:bg-green-600"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Simpan Perubahan
                  </Button>
                  <Button
                    data-testid="cancel-edit-button"
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setFormData({
                        business_name: profile.business_name,
                        description: profile.description,
                        location: profile.location,
                      });
                    }}
                    variant="outline"
                    className="flex-1 rounded-full h-12 border-stone-200"
                  >
                    Batal
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 rounded-full bg-violet-100 flex items-center justify-center">
                    <User className="w-10 h-10 text-violet-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-violet-900">{profile.business_name}</h2>
                    <div className="flex items-center text-slate-600 mt-1">
                      <MapPin className="w-4 h-4 mr-1" />
                      {profile.location || 'Lokasi belum diisi'}
                    </div>
                  </div>
                </div>

                <div className="bg-violet-50 rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Rating</p>
                      <div className="flex items-center mt-2">
                        <Star className="w-6 h-6 text-amber-400 fill-amber-400 mr-2" />
                        <span className="text-3xl font-bold text-violet-900">
                          {profile.rating > 0 ? profile.rating.toFixed(1) : 'N/A'}
                        </span>
                        <span className="text-slate-600 ml-2">({profile.total_reviews} ulasan)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-violet-900 mb-2">Tentang Bisnis</h3>
                  <p className="text-slate-600 leading-relaxed">
                    {profile.description || 'Deskripsi bisnis belum diisi'}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
