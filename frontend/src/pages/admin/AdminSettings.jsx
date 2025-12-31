import React, { useState, useEffect } from 'react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { bankAccountsAPI } from '../../utils/api';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { toast } from 'sonner';
import { Plus, Edit, CreditCard, Trash2 } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';

export const AdminSettings = () => {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [formData, setFormData] = useState({
    bank_name: '',
    account_number: '',
    account_holder: 'Walidy Rahman Hakim',
  });

  useEffect(() => {
    fetchBankAccounts();
  }, []);

  const fetchBankAccounts = async () => {
    try {
      const res = await bankAccountsAPI.getAll();
      setBankAccounts(res.data);
    } catch (error) {
      toast.error('Gagal memuat data rekening');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingAccount) {
        await bankAccountsAPI.update(editingAccount.id, formData);
        toast.success('Rekening berhasil diupdate');
      } else {
        await bankAccountsAPI.create(formData);
        toast.success('Rekening berhasil ditambahkan');
      }

      setShowDialog(false);
      setEditingAccount(null);
      setFormData({ bank_name: '', account_number: '', account_holder: 'Walidy Rahman Hakim' });
      fetchBankAccounts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menyimpan rekening');
    }
  };

  const handleEdit = (account) => {
    setEditingAccount(account);
    setFormData({
      bank_name: account.bank_name,
      account_number: account.account_number,
      account_holder: account.account_holder,
    });
    setShowDialog(true);
  };

  const handleToggleStatus = async (account) => {
    try {
      await bankAccountsAPI.update(account.id, { is_active: !account.is_active });
      toast.success(`Rekening ${!account.is_active ? 'diaktifkan' : 'dinonaktifkan'}`);
      fetchBankAccounts();
    } catch (error) {
      toast.error('Gagal mengubah status rekening');
    }
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingAccount(null);
    setFormData({ bank_name: '', account_number: '', account_holder: 'Walidy Rahman Hakim' });
  };

  if (loading) {
    return (
      <div className="flex">
        <AdminSidebar />
        <div className="flex-1 p-8">Loading...</div>
      </div>
    );
  }

  const activeAccounts = bankAccounts.filter((a) => a.is_active).length;

  return (
    <div className="flex min-h-screen bg-stone-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-serif text-4xl font-medium text-violet-900 mb-2">Pengaturan Sistem</h1>
            <p className="text-slate-600">Kelola rekening pembayaran dan konfigurasi sistem</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">Total Rekening</p>
              <p className="text-4xl font-bold text-blue-900 mt-2">{bankAccounts.length}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Rekening Aktif</p>
              <p className="text-4xl font-bold text-green-900 mt-2">{activeAccounts}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-red-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-red-600 uppercase tracking-wide font-medium">Tidak Aktif</p>
              <p className="text-4xl font-bold text-red-900 mt-2">{bankAccounts.length - activeAccounts}</p>
            </CardContent>
          </Card>
        </div>

        {/* Bank Accounts Section */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <div className="flex items-center justify-between">
              <CardTitle className="font-serif text-3xl text-violet-900">Rekening Pembayaran Manual</CardTitle>
              <Dialog open={showDialog} onOpenChange={setShowDialog}>
                <DialogTrigger asChild>
                  <Button className="rounded-full bg-violet-400 hover:bg-violet-500">
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Rekening
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white rounded-3xl max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="font-serif text-2xl text-violet-900">
                      {editingAccount ? 'Edit Rekening' : 'Tambah Rekening Baru'}
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="bank_name" className="text-slate-700 font-medium">Nama Bank</Label>
                      <Select
                        value={formData.bank_name}
                        onValueChange={(value) => setFormData({ ...formData, bank_name: value })}
                      >
                        <SelectTrigger className="rounded-xl h-12 mt-2">
                          <SelectValue placeholder="Pilih bank..." />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="Bank Mandiri">Bank Mandiri</SelectItem>
                          <SelectItem value="Bank BRI">Bank BRI</SelectItem>
                          <SelectItem value="Bank BCA">Bank BCA</SelectItem>
                          <SelectItem value="Bank BNI">Bank BNI</SelectItem>
                          <SelectItem value="Bank Muamalat">Bank Muamalat</SelectItem>
                          <SelectItem value="Bank BSI">Bank BSI</SelectItem>
                          <SelectItem value="Bank Syariah Indonesia">Bank Syariah Indonesia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="account_number" className="text-slate-700 font-medium">Nomor Rekening</Label>
                      <Input
                        id="account_number"
                        value={formData.account_number}
                        onChange={(e) => setFormData({ ...formData, account_number: e.target.value })}
                        required
                        className="rounded-xl h-12 mt-2"
                        placeholder="1234567890"
                      />
                    </div>

                    <div>
                      <Label htmlFor="account_holder" className="text-slate-700 font-medium">Atas Nama</Label>
                      <Input
                        id="account_holder"
                        value={formData.account_holder}
                        onChange={(e) => setFormData({ ...formData, account_holder: e.target.value })}
                        required
                        className="rounded-xl h-12 mt-2"
                        placeholder="Nama pemilik rekening"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button type="submit" className="flex-1 rounded-full h-12 bg-violet-400 hover:bg-violet-500">
                        {editingAccount ? 'Update Rekening' : 'Tambah Rekening'}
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
          </CardHeader>
          <CardContent className="p-6">
            {bankAccounts.length === 0 ? (
              <div className="text-center py-12">
                <CreditCard className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600 mb-4">Belum ada rekening pembayaran</p>
                <Button
                  onClick={() => setShowDialog(true)}
                  className="rounded-full bg-violet-400 hover:bg-violet-500"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Tambah Rekening
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {bankAccounts.map((account) => (
                  <Card key={account.id} className="rounded-2xl border border-stone-100">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-full bg-violet-100 flex items-center justify-center">
                            <CreditCard className="w-6 h-6 text-violet-600" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <h3 className="font-semibold text-violet-900 text-lg">{account.bank_name}</h3>
                              <Badge
                                className={`rounded-full ${
                                  account.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}
                              >
                                {account.is_active ? 'Aktif' : 'Tidak Aktif'}
                              </Badge>
                            </div>
                            <p className="text-slate-600 font-mono">{account.account_number}</p>
                            <p className="text-sm text-slate-500">a.n. {account.account_holder}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleEdit(account)}
                            variant="ghost"
                            size="sm"
                            className="rounded-full"
                          >
                            <Edit className="w-4 h-4 text-violet-600" />
                          </Button>
                          <Button
                            onClick={() => handleToggleStatus(account)}
                            variant="ghost"
                            size="sm"
                            className="rounded-full"
                          >
                            {account.is_active ? (
                              <span className="text-red-600 text-sm">Nonaktifkan</span>
                            ) : (
                              <span className="text-green-600 text-sm">Aktifkan</span>
                            )}
                          </Button>
                        </div>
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
