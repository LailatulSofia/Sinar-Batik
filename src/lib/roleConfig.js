export const ROLE_LABELS = {
  owner: 'Owner',
  manager: 'Manager',
  admin_gudang: 'Admin Gudang',
  kasir: 'Kasir',
}

export const ALL_MENUS = [
  {
    key: 'beranda',
    label: 'Beranda',
    roles: ['owner', 'manager', 'admin_gudang'],
  },
  {
    key: 'data-kain',
    label: 'Data Kain',
    roles: ['owner', 'manager', 'admin_gudang'],
  },
  {
    key: 'stok-kain',
    label: 'Stok Kain',
    roles: ['owner', 'manager', 'admin_gudang'],
  },
  {
    key: 'kain-laku',
    label: 'Kain Laku',
    roles: ['owner', 'manager'],
  },
  {
    key: 'laporan',
    label: 'Laporan',
    roles: ['owner', 'manager'],
  },
  {
    key: 'pemasok',
    label: 'Pemasok',
    roles: ['owner', 'manager'],
  },
  {
    key: 'pelanggan',
    label: 'Pelanggan',
    roles: ['owner', 'manager'],
  },
  {
    key: 'pengguna',
    label: 'Pengguna',
    roles: ['owner', 'manager'],
  },
  {
    key: 'log',
    label: 'Log Aktivitas',
    roles: ['owner', 'manager'],
  },
  {
    key: 'pengaturan',
    label: 'Pengaturan',
    roles: ['owner'],
  },
  {
    key: 'kasir',
    label: 'Tampilan Kasir',
    roles: ['owner', 'manager'],
  },
  {
    key: 'kasir-transaksi',
    label: 'Transaksi Baru',
    roles: ['kasir'],
  },
  {
    key: 'kasir-daftar',
    label: 'Daftar Transaksi',
    roles: ['kasir'],
  },
  {
    key: 'kasir-tutup',
    label: 'Tutup Shift',
    roles: ['kasir'],
  },
]

export function getMenusForRole(role) {
  return ALL_MENUS.filter((m) => m.roles.includes(role))
}

export function canAccessRoute(role, routeKey) {
  const menu = ALL_MENUS.find((m) => m.key === routeKey)
  if (!menu) return false
  return menu.roles.includes(role)
}

export function getDefaultRouteForRole(role) {
  if (role === 'kasir') return 'kasir-transaksi'
  return 'beranda'
}
