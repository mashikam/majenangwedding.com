import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminSidebar } from '../../components/AdminSidebar';
import { adminAPI } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog';
import { Label } from '../../components/ui/label';
import { toast } from 'sonner';
import { Users, Search, Filter, Plus, Edit, Trash2 } from 'lucide-react';
import axios from 'axios';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';

export const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [showDialog, setShowDialog] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    phone: '',
    password: '',
    role: 'customer',
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [users, search, roleFilter]);

  const fetchUsers = async () => {
    try {
      const res = await adminAPI.getUsers();
      setUsers(res.data);
    } catch (error) {
      toast.error('Gagal memuat data user');
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];

    // Filter by search
    if (search) {
      filtered = filtered.filter(
        (user) =>
          user.full_name.toLowerCase().includes(search.toLowerCase()) ||
          user.email.toLowerCase().includes(search.toLowerCase())
      );
    }

    // Filter by role
    if (roleFilter !== 'all') {
      filtered = filtered.filter((user) => user.role === roleFilter);
    }

    setFilteredUsers(filtered);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;
      
      if (editingUser) {
        // Update user - need to use axios directly since adminAPI doesn't have update user
        const token = localStorage.getItem('token');
        const updateData = {
          full_name: formData.full_name,
          phone: formData.phone,
        };
        
        await axios.put(
          `${API_BASE}/admin/users/${editingUser.id}`,
          updateData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        toast.success('User berhasil diupdate');
      } else {
        // Create new user
        await axios.post(
          `${API_BASE}/auth/register`,
          formData
        );
        toast.success('User berhasil dibuat');
      }

      setShowDialog(false);
      setEditingUser(null);
      setFormData({ email: '', full_name: '', phone: '', password: '', role: 'customer' });
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menyimpan user');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      full_name: user.full_name,
      phone: user.phone,
      password: '',
      role: user.role,
    });
    setShowDialog(true);
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Yakin ingin menghapus user ini?')) return;
    
    try {
      const API_BASE = `${process.env.REACT_APP_BACKEND_URL}/api`;
      const token = localStorage.getItem('token');
      
      await axios.delete(
        `${API_BASE}/admin/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success('User berhasil dihapus');
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal menghapus user');
    }
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingUser(null);
    setFormData({ email: '', full_name: '', phone: '', password: '', role: 'customer' });
  };

  const getRoleBadge = (role) => {
    const variants = {
      admin: 'bg-purple-100 text-purple-800',
      mua: 'bg-blue-100 text-blue-800',
      customer: 'bg-green-100 text-green-800',
    };

    const labels = {
      admin: 'Admin',
      mua: 'MUA/Vendor',
      customer: 'Customer',
    };

    return (
      <Badge className={`${variants[role]} rounded-full px-3 py-1`}>
        {labels[role]}
      </Badge>
    );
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
    total: users.length,
    admin: users.filter((u) => u.role === 'admin').length,
    mua: users.filter((u) => u.role === 'mua').length,
    customer: users.filter((u) => u.role === 'customer').length,
  };

  return (
    <div className="flex min-h-screen bg-stone-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <div className="mb-8 flex items-center justify-between">
          <h1 data-testid="user-management-title" className="font-serif text-4xl font-medium text-violet-900">
            Manajemen User
          </h1>
          <Dialog open={showDialog} onOpenChange={setShowDialog}>
            <DialogTrigger asChild>
              <Button className="rounded-full bg-violet-400 hover:bg-violet-500">
                <Plus className="w-4 h-4 mr-2" />
                Tambah User
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-white rounded-3xl max-w-lg">
              <DialogHeader>
                <DialogTitle className="font-serif text-2xl text-violet-900">
                  {editingUser ? 'Edit User' : 'Tambah User Baru'}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="full_name" className="text-slate-700 font-medium">Nama Lengkap</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    required
                    className="rounded-xl h-12 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="email" className="text-slate-700 font-medium">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    disabled={editingUser}
                    className="rounded-xl h-12 mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="phone" className="text-slate-700 font-medium">No. Telepon</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                    className="rounded-xl h-12 mt-2"
                  />
                </div>

                {!editingUser && (
                  <>
                    <div>
                      <Label htmlFor="password" className="text-slate-700 font-medium">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        className="rounded-xl h-12 mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="role" className="text-slate-700 font-medium">Role</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                      >
                        <SelectTrigger className="rounded-xl h-12 mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="customer">Customer</SelectItem>
                          <SelectItem value="mua">MUA/Vendor</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                )}

                <div className="flex gap-3 pt-4">
                  <Button type="submit" className="flex-1 rounded-full h-12 bg-violet-400 hover:bg-violet-500">
                    {editingUser ? 'Update User' : 'Tambah User'}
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

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-violet-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-violet-600 uppercase tracking-wide font-medium">Total User</p>
              <p className="text-4xl font-bold text-violet-900 mt-2">{stats.total}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-green-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-green-600 uppercase tracking-wide font-medium">Customer</p>
              <p className="text-4xl font-bold text-green-900 mt-2">{stats.customer}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-blue-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-blue-600 uppercase tracking-wide font-medium">MUA/Vendor</p>
              <p className="text-4xl font-bold text-blue-900 mt-2">{stats.mua}</p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border border-stone-100 bg-gradient-to-br from-purple-50 to-white">
            <CardContent className="p-6">
              <p className="text-sm text-purple-600 uppercase tracking-wide font-medium">Admin</p>
              <p className="text-4xl font-bold text-purple-900 mt-2">{stats.admin}</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="rounded-3xl border border-stone-100 shadow-md mb-8">
          <CardContent className="p-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  data-testid="search-user-input"
                  placeholder="Cari nama atau email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 rounded-xl h-12"
                />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger data-testid="role-filter-select" className="rounded-xl h-12">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="all">Semua Role</SelectItem>
                  <SelectItem value="customer">Customer</SelectItem>
                  <SelectItem value="mua">MUA/Vendor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="rounded-3xl border border-stone-100 shadow-md">
          <CardHeader className="border-b border-stone-100">
            <CardTitle className="font-serif text-3xl text-violet-900">
              Daftar User ({filteredUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {filteredUsers.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">Tidak ada user ditemukan</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    data-testid={`user-item-${user.id}`}
                    className="flex items-center justify-between p-4 bg-stone-50 rounded-2xl hover:bg-stone-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-violet-900">{user.full_name}</h3>
                        {getRoleBadge(user.role)}
                      </div>
                      <p className="text-sm text-slate-600">{user.email}</p>
                      <p className="text-sm text-slate-500">{user.phone}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right mr-4">
                        <p className="text-xs text-slate-500">
                          Terdaftar: {new Date(user.created_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          onClick={() => handleEdit(user)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0"
                        >
                          <Edit className="w-4 h-4 text-violet-600" />
                        </Button>
                        <Button
                          onClick={() => handleDelete(user.id)}
                          variant="ghost"
                          size="sm"
                          className="rounded-full h-9 w-9 p-0 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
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
