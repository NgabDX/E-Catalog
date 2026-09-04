# E-Catalog Dupa Harum Abu Dingin (Bali Bagus) - Fase 1, Fase 2, Fase 3 & Fase 4 (Track B)

Web application e-catalog spesifik untuk bisnis dupa dengan keunggulan teknologi **Abu Dingin**. Dibangun menggunakan **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Prisma**, **Supabase PostgreSQL**, **Supabase Storage**, dan **Supabase Auth**.

Sistem dirancang dengan estetika visual editorial Bali Bagus (*Warm Charcoal* & *Rice Paper Canvas*, tipografi Fraunces & Inter, serta sistem tombol pill `#9C4A22`).

---

##  Ringkasan Fitur Fase 1, Fase 2 & Fase 3

### 1. Sisi Publik & Katalog (Fase 1)
- **Landing Page Beranda (`/`)**: Hero section bernuansa Bali, produk dupa unggulan, 3 pilar keunggulan abu dingin, dan cara pesan ringkas.
- **Katalog Lengkap (`/katalog`)**: Grid produk dupa, live search, filter kategori aroma, filter ketersediaan stok, sorting harga/nama, pagination, dan empty state ramah pengguna. URL filter tersimpan di search params sehingga dapat dibagikan.
- **Halaman Detail Produk (`/produk/[slug]`)**:
  - Galeri foto produk dengan thumbnail interaktif dan foto utama.
  - Deskripsi lengkap, profil aroma (*Top note, Middle note, Base note*), serta saran penggunaan.
  - Pilihan varian ukuran & kemasan (Isi 20, 35, 50, 100 batang dsb).
  - Harga dan stok aktual yang otomatis berubah saat memilih varian.
  - Indikator stok tersedia vs stok habis.
  - Tombol WhatsApp kontekstual dinamis:
    - Jika varian dipilih & stok ada: *"Halo, saya ingin memesan: Produk: ... Ukuran: ... Harga: ... Mohon info lebih lanjut."*
    - Jika varian habis: *"Halo, saya ingin bertanya stok: Produk: ... Ukuran: ... Apakah stok tersedia kembali?"*
  - **Sticky Chat Bar di Mobile** agar selalu mudah dijangkau saat scrolling.
  - Rekomendasi dupa terkait dari kategori yang sama.
- **Halaman Statis Sederhana**:
  - **Cara Pesan (`/cara-pesan`)**: Edukasi 4 langkah mudah memesan dupa via WhatsApp.
  - **FAQ (`/faq`)**: Pertanyaan umum seputar dupa abu dingin, keamanan asap, pengiriman, dsb.
  - **Kontak (`/kontak`)**: Informasi alamat workshop Bali, jam operasional, dan direct link ke customer service WhatsApp.

---

### 2. Sisi Akun Pelanggan & Pesan Ulang / Reorder (Fase 2)
- **Autentikasi Pelanggan**:
  - **Daftar Akun Baru (`/register`)**: Nama lengkap, email, nomor WhatsApp, dan password.
  - **Masuk Akun (`/login`)**: Login pelanggan dengan proteksi role dan server session Supabase Auth.
  - **Logout Pelanggan**: Aksi keluar aman dengan pembersihan session cookies.
- **Portal Akun Pelanggan (`/account`)**:
  - Dashboard ringkasan profil, alamat pengiriman utama, dan pesanan terbaru.
- **Kelola Profil (`/account/profile`)**:
  - Mengubah nama lengkap dan nomor WhatsApp aktif. Email tetap terkunci demi keamanan.
- **Buku Alamat Pengiriman Multi-Alamat (`/account/addresses`)**:
  - Daftar alamat pengiriman yang tersimpan (Rumah, Kantor, dsb).
  - **Tambah Alamat (`/account/addresses/new`)**: Nama penerima, no. telp, alamat lengkap, kota, provinsi, kode pos, dan catatan kurir.
  - **Ubah Alamat (`/account/addresses/[id]/edit`)**: Edit alamat dengan validasi kepemilikan.
  - **Jadikan Alamat Utama**: Set primary address dengan 1 klik.
  - **Hapus Alamat**: Soft-delete yang aman tanpa merusak riwayat transaksi terdahulu.
- **Riwayat Pesanan (`/account/orders`)**:
  - Daftar riwayat transaksi pelanggan lengkap dengan nomor pesanan (`DHAD-YYYY-0001`), tanggal, jumlah item, total biaya, dan status (*Menunggu Konfirmasi, Sudah Dibayar, Sedang Diproses, Selesai, Dibatalkan*).
- **Detail Pesanan (`/account/orders/[id]`)**:
  - Rincian item yang dibeli berbasis **snapshot** (nama produk, varian, SKU, harga saat dipesan).
  - Snapshot alamat tujuan pengiriman saat pesanan dibuat.
  - Catatan pelanggan & rincian kalkulasi biaya (subtotal, ongkir, diskon, total).
  - Tombol aksi cepat **Pesan Ulang (Reorder)**.
- **Fitur Pesan Ulang / Reorder Terverifikasi (`/account/orders/[id]/reorder`)**:
  - **Validasi Live Status & Stok**:
    - Memeriksa apakah produk dan varian masih aktif dan stoknya mencukupi.
    - Menandai jika terjadi perubahan harga dibanding transaksi lampau.
    - Menandai jika stok habis atau varian sudah dinonaktifkan, dengan saran varian alternatif.
  - **Generator Pesan Reorder WhatsApp**:
    - Menghasilkan format pesan WhatsApp lengkap dengan nomor pesanan referensi, rincian varian & kuantitas, estimasi harga baru, dan snapshot alamat pengiriman agar admin langsung dapat memproses pesanan ulang tanpa tanya ulang detail pengiriman.

---

### 3. Sisi Administrator & Order Management Terstruktur (Fase 3)
- **Proteksi & Otentikasi Admin (`/admin/login`)**: Menggunakan Supabase Auth dengan verifikasi role admin ganda di server.
- **Dashboard Ringkasan (`/admin`)**: Statistik produk aktif, nonaktif, total kategori, pesanan masuk, dan pelanggan terdaftar.
- **Katalog Produk Admin (`/admin/products`)**:
  - Tambah, edit, upload multi-gambar ke Supabase Storage, soft deactivate, dan preview produk nonaktif (`?preview=admin`).
- **Kategori Aroma (`/admin/categories`)**: Manajemen kategori dupa (Cendana, Gaharu, dsb).
- **Direktori Pelanggan (`/admin/customers`)**:
  - Daftar seluruh pelanggan terdaftar beserta nomor kontak WhatsApp.
  - Halaman detail pelanggan (`/admin/customers/[id]`) menampilkan histori transaksi spesifik pelanggan dan alamat tersimpan.
- **Daftar Pesanan Admin Lanjutan (`/admin/orders`)**:
  - **Multi-Field Search**: Pencarian real-time berdasarkan nomor pesanan, nama pelanggan, email, atau nomor WhatsApp.
  - **Filter Status Lengkap**: Menyaring berdasarkan status (`all`, `pending`, `paid`, `processing`, `shipped`, `completed`, `cancelled`).
  - **Filter Rentang Tanggal**: Menyaring pesanan berdasarkan tanggal mulai dan tanggal akhir.
  - **Sorting Fleksibel**: Urutkan berdasarkan Terbaru, Terlama, Total Tertinggi, atau Total Terendah.
  - **Paginasi Server-Side**: Mengelola volume pesanan tinggi dengan navigasi halaman yang cepat.
  - **Aksi Cepat & Indikator Status**: Tombol lihat detail dan edit pesanan pending langsung dari tabel.
- **Detail Pesanan Lengkap & Audit Trail (`/admin/orders/[id]`)**:
  - **Kartu Identitas Pelanggan**: Nama, email, nomor WhatsApp dengan tombol direct chat WhatsApp.
  - **Snapshot Alamat Pengiriman**: Alamat lengkap transaksi tersimpan permanen.
  - **Snapshot Item & SKU**: Daftar varian yang dibeli, SKU, kuantitas, harga satuan, dan line total.
  - **Kalkulasi Finansial**: Subtotal, ongkir, diskon, dan grand total.
  - **Kartu Informasi Pembayaran**: Metode bayar, nomor referensi/rekening, catatan transfer, nama admin verifikator, dan timestamp verifikasi.
  - **Kartu Informasi Pengiriman**: Kurir logistik, nomor resi/tracking, dan timestamp pengiriman.
  - **Catatan Internal Admin**: Form pencatatan memo internal toko yang bersifat rahasia (tidak tampil ke pelanggan).
  - **Audit Timeline Status (`OrderStatusHistory`)**: Kronologi perubahan status pesanan secara mendalam, mencatat status asal, status tujuan, catatan keterangan, nama staf pengubah, dan waktu perubahan.
- **Edit Pesanan Pending (`/admin/orders/[id]/edit`)**:
  - Khusus pesanan berstatus *Menunggu Konfirmasi (pending)*, admin dapat merevisi kuantitas produk, harga kesepakatan khusus, ongkos kirim, diskon, catatan, maupun alamat pengiriman.
  - **Strict Lock Protection**: Pesanan yang sudah berstatus *paid*, *processing*, *shipped*, *completed*, atau *cancelled* terkunci otomatis dan ditolak oleh server jika dicoba diedit.
- **Pencatatan Pesanan Masuk Manual (`/admin/orders/new`)**:
  - Admin mencatat transaksi manual / kesepakatan chat WhatsApp dengan kalkulasi subtotal otomatis, snapshot alamat, dan pemilihan varian langsung.

---

##  Batasan & Keputusan Arsitektur Fase 3

### 1. Aturan Status Pesanan & Matriks Transisi
Status pesanan bergerak searah secara terstruktur untuk menjaga akurasi pembukuan dan operasional toko dupa:

| Status Asal (`from`) | Status Tujuan yang Diizinkan (`to`) | Aksi / Keterangan |
|---|---|---|
| `pending` (Menunggu Konfirmasi) | `paid`, `cancelled` | Verifikasi pembayaran manual atau batalkan pesanan. |
| `paid` (Pembayaran Dikonfirmasi) | `processing`, `cancelled` | Masuk proses penyiapan gudang atau batalkan pesanan. |
| `processing` (Sedang Diproses) | `shipped`, `completed`, `cancelled` | Input ekspedisi & resi, selesaikan, atau batalkan pesanan. |
| `shipped` (Dikirim) | `completed` | Konfirmasi paket telah sampai ke tangan pelanggan. |
| `completed` (Selesai) | *(Terkunci Permanen)* | **Terminal Lock**: Tidak dapat diubah kembali ke status mana pun. |
| `cancelled` (Dibatalkan) | *(Terkunci Permanen)* | **Terminal Lock**: Tidak dapat diubah kembali ke status mana pun. |

> [!IMPORTANT]
> **Prinsip Terminal Lock**:
> - Status `completed` dan `cancelled` dikunci permanen di tingkat skema, validator, dan server action.
> - Jika terjadi kesalahan setelah status `completed` atau `cancelled`, sistem **tidak melakukan rollback status**. Admin diarahkan untuk menangani secara manual atau membuat pesanan baru melalui menu Order Capture.
> - Pesanan berstatus `shipped` tidak dapat dibatalkan di sistem untuk menghindari inkonsistensi paket yang telah berada di kurir logistik; penanganan retur barang dilakukan secara manual.

### 2. Kebijakan Stok Default (Inventory Rules)
Sistem inventori varian dupa terikat langsung pada siklus status pesanan secara atomik (`prisma.$transaction`):
1. **Saat Status `pending`**:
   - Stok varian **TIDAK berkurang**. Pelanggan baru mengajukan rincian pesanan dan admin belum mengonfirmasi pelunasan transfer/tunai.
2. **Saat Status Berubah ke `paid` (Verifikasi Pembayaran Manual)**:
   - Sistem memeriksa stok live setiap varian.
   - **Jika stok kurang**: Verifikasi pembayaran langsung **DITOLAK**, status tetap `pending`, dan admin menerima notifikasi peringatan.
   - **Jika stok cukup**: Kuantitas varian otomatis dipotong (`decrement`), dan tercatat log mutasi inventori di tabel `StockMovement` bertipe `deduction`.
3. **Saat Status Berubah ke `cancelled` (Pembatalan Pesanan)**:
   - **Pembatalan dari `pending`**: Tidak ada pengembalian stok (karena belum pernah dipotong).
   - **Pembatalan dari `paid` atau `processing`**: Seluruh stok item pesanan **otomatis dikembalikan ke gudang (+Qty)**, dan dicatat mutasi di `StockMovement` bertipe `restock`.
   - **Jaminan Stok Non-Negatif**: Kalkulasi restock menggunakan `Math.max(0, currentStock + quantity)` untuk mencegah nilai minus pada inventori.

### 3. Keamanan & Privasi Data (Zero Leakage)
- Catatan internal admin (`admin_note`) di-strip di tingkat server dan tidak pernah dikirimkan ke client pelanggan.
- Query riwayat pesanan pelanggan selalu diisolasi berdasarkan `customer_id` dari sesi Supabase Auth yang aktif.
- Resi pengiriman dan nama ekspedisi otomatis tampil di dashboard pelanggan saat pesanan telah dikirim (`shipped`) atau selesai (`completed`).
- **Tanpa Payment Gateway Eksternal**: Mempertahankan keaslian model bisnis e-catalog dupa yang ramping berbasis konfirmasi WhatsApp personal dan transfer manual.


---

##  Panduan Instalasi & Menjalankan Project

### 1. Setup Environment Variables
Salin template `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```

Pastikan variabel database dan Supabase terisi:
```env
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres"

NEXT_PUBLIC_SUPABASE_URL="https://[ref].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="[anon-key]"
SUPABASE_SERVICE_ROLE_KEY="[service-role-key]"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
WHATSAPP_NUMBER="6281234567890"

ADMIN_EMAIL="admin@balibagus.com"
ADMIN_PASSWORD="PasswordAdmin123!"
```

### 2. Sinkronisasi Database (Prisma)
Jalankan sinkronisasi schema:
```bash
npx prisma db push
```

### 3. Generate Prisma Client
```bash
npx prisma generate
```

### 4. Seeding Data Awal (Fase 1 & Fase 2)
Jalankan script seed:
```bash
npm run seed
```
*Script ini otomatis mengisi kategori, contoh produk dupa abu dingin, profil admin, akun demo pelanggan, alamat contoh, dan 1 pesanan contoh untuk pengujian Reorder.*

### 5. Menjalankan Server Development
```bash
npm run dev
```
Buka browser di `http://localhost:3000`.

### 6. Membangun untuk Production (Build Check)
```bash
npm run build
npm run start
```

---

## Akun Uji Coba Default

### 1. Akun Administrator
- **URL Login**: `http://localhost:3000/admin/login`
- **Email**: `admin@balibagus.com`
- **Password**: `PasswordAdmin123!`
- **Akses**: Kelola katalog, kategori, daftar pelanggan, dan buat pesanan manual.

### 2. Akun Demo Pelanggan (Customer)
- **URL Login**: `http://localhost:3000/login`
- **Email**: `customer@balibagus.com`
- **Password**: `PasswordCustomer123!`
- **Akses**: Profil, buku alamat, dan riwayat pesanan (tersedia pesanan `DHAD-2026-0001` untuk uji coba tombol Reorder via WhatsApp).

---

## Panduan Operasional & Alur Kerja Fase 2

### 1. Cara Register Customer Baru
1. Buka browser dan akses halaman **`/register`** atau klik tautan **"Daftar Akun"** di menu navigasi atas.
2. Isi formulir pendaftaran:
   - **Nama Lengkap**: Minimal 2 karakter (cth: *I Wayan Sudarsana*).
   - **Email**: Alamat email aktif (cth: *wayan@example.com*).
   - **Nomor WhatsApp**: Minimal 9 digit angka (cth: *081234567890*).
   - **Kata Sandi**: Minimal 6 karakter.
   - **Konfirmasi Kata Sandi**: Harus sama persis dengan kata sandi.
3. Klik tombol **"Daftar Akun Sekarang"**.
4. Sistem akan membuat akun di Supabase Auth dan entri profil dengan `role = customer`.
5. Setelah berhasil, Anda akan diarahkan ke halaman login atau portal akun pelanggan di `/account`.

### 2. Cara Login Customer
1. Buka halaman **`/login`** atau klik tautan **"Masuk"** di navbar.
2. Masukkan email terdaftar dan kata sandi Anda.
3. Klik tombol **"Masuk ke Akun Saya"**.
4. Sistem akan memverifikasi kredensial serta memastikan role Anda adalah `customer`.
5. Setelah berhasil, Anda akan otomatis dialihkan ke dashboard akun di **`/account`**.
   > *Catatan*: Jika akun yang digunakan memiliki role `admin`, sistem akan menolak akses di portal customer dan meminta login melalui portal admin di `/admin/login`.

### 3. Cara Admin Membuat Pesanan (Order Capture)
1. Masuk sebagai admin di **`/admin/login`** menggunakan email & password admin.
2. Buka menu **"Pesanan"** (`/admin/orders`) di sidebar lalu klik tombol **"Buat Pesanan Baru"** (atau akses langsung ke **`/admin/orders/new`**). Anda juga dapat membuka detail customer di **`/admin/customers/[id]`** lalu klik **"Buat Pesanan Baru"**.
3. Pilih **Pelanggan Terdaftar** dari dropdown pemilih pelanggan.
4. Pilih **Alamat Pengiriman**:
   - Anda dapat memilih alamat tersimpan milik customer (data akan otomatis terisi), atau mengisi alamat snapshot transaksi secara manual.
5. Tambahkan **Item Produk & Varian**:
   - Pilih produk dupa dan varian kemasan yang disepakati.
   - Harga varian otomatis terisi (dapat di-override jika ada kesepakatan harga khusus).
   - Isi kuantitas (`quantity`).
6. Atur **Biaya & Catatan**:
   - Isi ongkos kirim dan potongan diskon (jika ada). Subtotal dan Total akhir otomatis dihitung secara real-time.
   - Isi status pesanan (*pending, paid, processing, completed*).
   - Isi catatan pelanggan atau catatan internal admin.
7. Klik **"Simpan & Terbitkan Pesanan"**.
8. Nomor pesanan unik berformat `DHAD-YYYY-XXXX` akan diterbitkan dan pesanan langsung tersimpan serta muncul di akun customer tersebut.

### 4. Cara Customer Melihat Riwayat Pesanan
1. Pastikan Anda telah login sebagai customer.
2. Buka menu akun dan pilih **"Riwayat Pesanan"** di navigasi samping atau akses URL **`/account/orders`**.
3. Halaman akan menampilkan daftar seluruh transaksi pemesanan Anda dari yang paling baru:
   - Nomor pesanan (`DHAD-2026-0001`).
   - Tanggal pemesanan.
   - Status pesanan (*Menunggu Konfirmasi, Sudah Dibayar, Sedang Diproses, Selesai, Dibatalkan*).
   - Ringkasan produk dan varian yang dibeli berserta line total.
   - Total nominal pembayaran.
4. Klik tombol **"Lihat Detail"** untuk membuka rincian lengkap di **`/account/orders/[id]`**, yang mencakup:
   - Snapshot alamat pengiriman transaksi.
   - Rincian kalkulasi biaya (subtotal, ongkir, diskon, total).
   - Catatan khusus pesanan jika ada.

5. Setelah pesanan dikirim atau selesai, Anda dapat melihat nama kurir pengiriman dan nomor resi paket langsung pada halaman detail pesanan.

### 5. Cara Customer Melakukan Reorder / Pesan Ulang
1. Buka halaman **`/account/orders`** atau halaman detail pesanan **`/account/orders/[id]`**.
2. Klik tombol hijau **"Pesan Lagi"** atau **"Pesan Ulang Pesanan Ini"** yang mengarah ke **`/account/orders/[id]/reorder`**.
3. Sistem secara otomatis menjalankan **Live Product & Stock Validation**:
   - **Item Tersedia**: Produk & varian masih aktif dan stok mencukupi.
   - **Item Stok Kurang**: Jika stok gudang saat ini kurang dari kuantitas pesanan terdahulu.
   - **Item Tidak Tersedia / Habis**: Jika produk/varian sudah dinonaktifkan atau stok habis. Menampilkan rekomendasi hingga 3 produk dupa serupa dari kategori yang sama.
   - **Catatan Harga**: Menampilkan perbandingan harga lama vs harga terkini jika terjadi kenaikan/penurunan harga.
4. Klik tombol hijau **"Kirim Rincian Pesan Ulang ke WhatsApp"**.
5. Sistem akan membuka aplikasi WhatsApp (`wa.me`) dengan pesan otomatis terformat rapi sesuai template resmi:
   - Mencantumkan nomor pesanan lama sebagai referensi.
   - Rincian item yang siap dipesan.
   - Daftar item yang tidak tersedia / perlu diganti (jika ada).
6. Admin Bali Bagus akan segera menerima pesan dan mengonfirmasi ketersediaan serta nominal total terbaru.

### 6. Cara Mengelola Pesanan Admin (`/admin/orders` & `/admin/orders/[id]`)
1. **Mencari & Menyaring Pesanan**:
   - Buka **`/admin/orders`**.
   - **Pencarian**: Ketik nomor pesanan (`DHAD-2026-XXXX`), nama pelanggan, email, atau no WhatsApp pada kolom *Search*.
   - **Filter Status**: Pilih status spesifik (*Semua, Menunggu Konfirmasi, Sudah Dibayar, Sedang Diproses, Dikirim, Selesai, Dibatalkan*).
   - **Filter Tanggal**: Masukkan tanggal mulai (*Dari*) dan tanggal akhir (*Sampai*) untuk audit laporan per periode.
   - **Sorting & Paginasi**: Urutkan dari yang terbaru, terlama, total tertinggi, atau terendah. Gunakan navigasi halaman di bagian bawah.
2. **Melihat Detail & Audit Trail**:
   - Klik **"Lihat Detail"** pada baris pesanan untuk membuka **`/admin/orders/[id]`**.
   - Periksa kartu identitas pelanggan, rincian snapshot produk & varian dupa, dan snapshot alamat pengiriman.
   - Pantau visualisasi **Audit Timeline (`OrderStatusHistory`)** untuk melihat setiap riwayat mutasi status dari awal dibuat.
3. **Menambahkan Catatan Internal Toko**:
   - Pada kartu *Catatan Pesanan*, isi kolom **Catatan Internal Admin (Memo Rahasia)** lalu klik *Simpan Catatan*.
   - Catatan ini tersimpan aman di database dan **100% tersembunyi** dari tampilan pelanggan.

### 7. Cara Verifikasi Pembayaran Manual (Pending ➔ Paid)
1. Masuk ke **`/admin/orders`** dan buka pesanan berstatus *Menunggu Konfirmasi (pending)*.
2. Klik tombol hijau **"Verifikasi Pembayaran"** di bagian atas atau pada kartu *Informasi Pembayaran Manual*.
3. Modal verifikasi pembayaran akan muncul:
   - **Metode Pembayaran**: Pilih bank/metode umum (*Transfer Bank BCA, Mandiri, BRI, BNI, QRIS Manual, Tunai, COD*) atau pilih *Metode Lainnya* untuk input manual.
   - **Nomor Referensi**: Masukkan kode transaksi, ID transfer mutasi bank, atau 4 digit terakhir rekening pengirim.
   - **Catatan Pembayaran**: Tambahkan memo pemeriksaan mutasi bank (opsional).
4. Klik tombol **"Konfirmasi Pembayaran Lunas"**.
5. Sistem secara otomatis menjalankan transaksi atomik (`$transaction`):
   - **Pengecekan Stok**: Memverifikasi ketersediaan stok live gudang. Jika stok tidak mencukupi, verifikasi ditolak dan pesanan tetap `pending`.
   - **Perubahan Status**: Mengubah status pesanan menjadi `paid`.
   - **Pemotongan Stok**: Memotong kuantitas varian live di gudang (`decrement: qty`).
   - **Audit Log**: Mencatat mutasi inventori di tabel `StockMovement` (type: `deduction`) dan riwayat status di `OrderStatusHistory`.
   - **Proteksi**: Pesanan yang sudah `paid` tidak dapat diverifikasi ulang.

### 8. Cara Membatalkan Pesanan & Kebijakan Restock (Cancel Order)
1. Buka pesanan berstatus **`pending`**, **`paid`**, atau **`processing`** di **`/admin/orders/[id]`**.
   > *Catatan*: Pesanan berstatus `shipped`, `completed`, atau `cancelled` **tidak dapat dibatalkan**.
2. Klik tombol merah **"Batalkan"** atau **"Batalkan (Restock)"**.
3. Modal pembatalan pesanan akan muncul:
   - **Pilih Alasan Pembatalan**:
     - *Customer membatalkan*
     - *Stok tidak tersedia*
     - *Pembayaran tidak dikonfirmasi*
     - *Alamat tidak valid*
     - *Lainnya* (membuka input teks khusus)
   - **Catatan Tambahan (Opsional)**: Catat kronologi percakapan WhatsApp atau detail alasan pembatalan.
4. Klik tombol **"Lanjutkan Pembatalan"**.
5. **Confirmation Dialog Step**:
   - Sistem menampilkan layar konfirmasi peringatan permanen berisi ringkasan nomor order, alasan, dan dampak stok.
   - Klik **"Ya, Konfirmasi Batalkan Pesanan"**.
6. Sistem secara atomik:
   - Mengubah status pesanan menjadi `cancelled` dan mengisi timestamp `cancelled_at`.
   - **Logika Restock Otomatis**:
     - Jika status asal `pending`: Stok tidak direstock (karena belum dipotong).
     - Jika status asal `paid` atau `processing`: Seluruh item produk otomatis **dikembalikan ke stok gudang (+Qty)** dan tercatat di `StockMovement` (type: `restock`).
     - Menjamin kuantitas stok varian tidak pernah menjadi minus (`Math.max(0, stock)`).
   - Mencatat alasan dan riwayat pembatalan pada `OrderStatusHistory`.

### 9. Cara Admin Menginput Resi & Mengirim Pesanan (Processing ➔ Shipped)
1. Buka pesanan berstatus *Sedang Diproses (processing)* di **`/admin/orders/[id]`**.
2. Klik tombol biru **"Kirim Pesanan (Input Resi)"**.
3. Modal pengiriman akan terbuka:
   - Pilih / ketik nama **Kurir Pengiriman** (cth: *JNE Regular, J&T Express, SiCepat, GoSend*).
   - Masukkan **Nomor Resi / AWB** (cth: *JNE8877665544*).
   - Masukkan catatan serah terima kurir opsional.
4. Klik **"Simpan & Tandai Dikirim"**.
5. Status pesanan beralih ke `shipped`, nomor resi & kurir tercatat, dan otomatis tampil di dashboard pelanggan.

### 10. Cara Admin Mengedit Rincian Pesanan Pending
1. Buka daftar pesanan di **`/admin/orders`** atau detail pesanan di **`/admin/orders/[id]`**.
2. Pada pesanan berstatus *pending*, klik tombol **"Edit Pesanan"** (mengarah ke **`/admin/orders/[id]/edit`**).
3. Anda dapat:
   - Mengubah kuantitas item produk yang dipesan.
   - Menambah varian dupa baru ke dalam pesanan.
   - Menghapus item tertentu.
   - Menyesuaikan harga khusus kesepakatan (*price override*).
   - Mengubah ongkos kirim dan diskon.
   - Memperbarui snapshot nama penerima, nomor telepon, dan alamat pengiriman.
4. Klik tombol **"Simpan Perubahan Pesanan"**.
5. Sistem memperbarui snapshot item dan mencatat perubahan pada audit timeline.
   > **Perlindungan Keamanan**: Halaman edit hanya dapat diakses saat status pesanan masih `pending`. Jika pesanan sudah dibayar atau diproses, tombol edit hilang dan server akan menolak mutasi demi integritas pembukuan toko.

---

##  Fitur Fase 4: Payment Gateway & Otomatisasi Lanjutan (Track A & Track B)

Fase 4 dibangun dengan prinsip **pematangan sistem**, mengintegrasikan fleksibilitas pembayaran modern dan otomatisasi operasional tanpa merusak model bisnis semi-manual toko dupa Bali Bagus.

###  Track Fase 4 yang Dipakai
Sistem ini mengadopsi pendekatan **Modular Hybrid (Track A + Track B)** yang terintegrasi secara harmonis:
- **Track A (Payment Gateway & Payment Link)**: Menyediakan alur pembayaran online mandiri melalui tautan unik `/pay/[token]`, verifikasi webhook otomatis multi-provider (Midtrans/Xendit/Mock Sandbox), proteksi amount mismatch, idempotensi, dashboard pembayaran `/admin/payments`, dan jaminan kepatuhan PCI tanpa menyimpan data kartu.
- **Track B (Otomatisasi Operasional & CMS)**: Menyediakan analitik event internal tanpa pihak ketiga, low stock alert dengan ambang batas kustom per varian, pending order follow-up & auto-cancel bergaransi restock aman, CMS halaman statis & FAQ dengan graceful fallback, serta laporan penjualan komprehensif dengan ekspor CSV.

---

### 1. Track A: Payment Gateway & Payment Link

#### A. Alur Pembuatan & Pembayaran Payment Link
1. Admin membuka halaman detail pesanan di `/admin/orders/[id]`.
2. Pada bagian **Pembayaran Online (Payment Link)**, pilih masa berlaku (contoh: 24 jam) lalu klik **"Buat Payment Link"**.
3. Sistem menghasilkan token kriptografis 64-karakter unguessable dan tautan aman: `/pay/[token]`.
4. Jika sebelumnya ada payment link aktif untuk pesanan tersebut, link lama otomatis dibatalkan (*auto-supersede*).
5. Admin dapat menyalin tautan atau mengeklik tombol **"Kirim via WhatsApp"** untuk mengirimkan pesan pembayaran otomatis ke nomor pelanggan.
6. Pelanggan membuka `/pay/[token]`, memeriksa rincian pesanan, batas waktu, dan melakukan pembayaran via sandbox gateway.
7. Begitu terbayar, status link berubah menjadi `used`, status pesanan menjadi `paid`, stok berkurang secara atomik, dan timeline `OrderStatusHistory` tercatat.

#### B. Proteksi Keamanan & Edge Cases Track A
- **Link Expired**: Link yang melewati `expired_at` ditolak dengan pesan informatif dan tombol hubungi admin.
- **Double Payment Protection**: Pesanan yang telah berstatus `paid` tidak dapat dibayar ulang.
- **Amount Mismatch Protection**: Jika total tagihan diubah admin setelah link dibuat, link lama otomatis di-mark expired dan menolak pembayaran yang nominalnya tidak cocok.
- **No Card Data Stored**: Sistem tidak pernah meminta, menerima, atau menyimpan nomor kartu kredit/CVV. Semua proses transaksi diisolasi oleh payment gateway.

#### C. Dashboard Pembayaran Admin (`/admin/payments`)
- Rekapitulasi seluruh transaksi pembayaran online.
- Filter status lengkap: `unpaid`, `pending_payment`, `paid`, `expired`, `failed`, `cancelled`, `refunded`, `needs_review`.
- Pencarian berdasarkan nomor pesanan, nama pelanggan, atau provider payment ID.
- Kartu indikator warning mencolok bila ada transaksi yang ditandai **needs_review**.

---

### 2. Track B: Otomatisasi Operasional, Low Stock & CMS

#### A. Event Tracking & Analitik Internal
- Model database `AnalyticsEvent` (`analytics_events`) mencatat 7 event minimum: `page_view`, `product_view`, `catalog_view`, `chat_click`, `register`, `login`, `reorder_click`, `order_created`.
- Fungsi `trackAnalyticsEvent` berjalan non-blocking (asinkron) dan secara ketat menyaring data sensitif (*password, token, secret, kartu kredit*).
- Dashboard ringkasan analitik internal tersedia di `/admin/analytics`.

#### B. Low Stock Alert & Ambang Batas Kustom
- Kolom `low_stock_threshold` pada tabel `ProductVariant` (default: 0 = tidak ada alert).
- Jika `stock <= low_stock_threshold` (dan `threshold > 0`), sistem memicu:
  - Badge amber **"Stok Menipis"** pada baris produk di `/admin/products`.
  - Filter toggle **"Stok Menipis"** di tabel inventaris produk admin.
  - Banner peringatan dinamis di formulir tambah/edit produk (`ProductForm`).
  - Halaman terpusat **Daftar Stok Menipis** di [`/admin/low-stock`](file:///admin/low-stock).
  - Peringatan di kartu dashboard admin [`/admin`](file:///admin).
- **Zero-Disruption**: Produk tidak pernah dinonaktifkan secara otomatis saat stok menipis; katalog publik tetap bersih dan beroperasi normal.

#### C. Pending Order Follow-up & Safe Auto-Cancel
- Mendeteksi pesanan berstatus `pending` yang belum dibayar melewati batas waktu (default: > 24 jam dan > 72 jam).
- Admin dapat mengeklik tombol direct WhatsApp untuk menindaklanjuti kendala transfer pelanggan.
- **Safe Auto-Cancel**: Fitur pembatalan otomatis dapat diaktifkan melalui `/admin/settings`.
  - Hanya membatalkan pesanan `pending` (tidak pernah membatalkan pesanan `paid` atau `processing`).
  - Mengembalikan stok secara atomik (*restock*) jika stok sudah terpotong.
  - Mencatat alasan resmi: `"Auto-cancel: pesanan pending melewati batas waktu."` pada pesanan dan `OrderStatusHistory`.

#### D. CMS Halaman Statis & FAQ Sederhana
- **Admin Pages (`/admin/content/pages` & `/admin/content/pages/[id]/edit`)**:
  - Mengelola konten halaman statis publik tanpa perlu melakukan deploy ulang kode sumber.
  - Form editor dilengkapi tab Tulis / Pratinjau markdown, auto-slug generator, dan status Tayang (`published`) / Konsep (`draft`).
- **Admin FAQ (`/admin/content/faqs`)**:
  - Menambah, mengubah pertanyaan/jawaban, mengatur nomor urut tampilan, serta toggle switch aktif/nonaktif secara instan.
- **Halaman Publik yang Terhubung ke CMS**:
  - [`/cara-pesan`](/cara-pesan) - Panduan berbelanja dupa via WhatsApp.
  - [`/faq`](/faq) - Tanya jawab umum seputar dupa abu dingin.
  - [`/kontak`](/kontak) - Alamat toko, kontak CS, dan jam operasional.
  - [`/tentang-kami`](/tentang-kami) (alias: `/about`) - Sejarah wewangian tradisi Bali dan komitmen bahan alami.
  - [`/kebijakan-pengiriman`](/kebijakan-pengiriman) - Proteksi packing anti-patah, kurir rekanan, dan garansi unboxing.
- **Graceful Static Fallback**: Apabila database CMS belum diisi atau halaman berstatus draft, seluruh halaman publik otomatis menyajikan konten editorial default berkualitas tinggi tanpa menimbulkan blank screen atau error 500.

---

###  Cara Setup Environment (.env.local)

Salin konfigurasi berikut ke file `.env` atau `.env.local`:

```env
# 1. Database Connection (PostgreSQL / Supabase)
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require"
DIRECT_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require"

# 2. Supabase Auth & Storage API
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_ANON_KEY"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"

# 3. Store Identity & Customer Service Defaults
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
WHATSAPP_NUMBER="6281234567890"

# 4. Payment Gateway Sandbox & Webhooks (Track A)
PAYMENT_PROVIDER_ACTIVE="mock"               # "mock" | "midtrans" | "xendit"
PAYMENT_GATEWAY_WEBHOOK_SECRET="sandbox_secret_key_dupa_2026"
MIDTRANS_SERVER_KEY="SB-Mid-server-YOUR_KEY"
MIDTRANS_CLIENT_KEY="SB-Mid-client-YOUR_KEY"
XENDIT_SECRET_KEY="xnd_development_YOUR_KEY"
XENDIT_WEBHOOK_VERIFICATION_TOKEN="YOUR_XENDIT_TOKEN"

# 5. Automation & Operational Settings (Track B Fallback)
PENDING_FOLLOWUP_HOURS=24
AUTO_CANCEL_PENDING_ENABLED=false
AUTO_CANCEL_PENDING_HOURS=72
LOW_STOCK_DEFAULT_THRESHOLD=5
```

Jalankan sinkronisasi database:
```bash
npx prisma generate
npx prisma db push
```

---

### Cara Menangani Webhook Lokal (Track A)

Endpoint webhook resmi:
```
POST /api/webhooks/payment/[provider]
```
Contoh: `/api/webhooks/payment/midtrans`, `/api/webhooks/payment/xendit`, atau `/api/webhooks/payment/mock`.

#### Langkah Pengujian Webhook Lokal:
1. **Menggunakan Webhook Tunneling (Opsional untuk Gateway Nyata)**:
   ```bash
   npx ngrok http 3000
   # Gunakan URL Forwarding ngrok: https://xxxx.ngrok-free.app/api/webhooks/payment/midtrans
   ```
2. **Pengujian Otomatis Tanpa Internet**:
   Sistem telah dilengkapi modul simulasi webhook lengkap di `scripts/test-webhook-handler.ts`. Modul ini menguji:
   - Verifikasi tanda tangan kriptografis HMAC / Signature key.
   - Penolakan signature invalid dengan status `401 Unauthorized`.
   - Idempotensi: pengiriman payload berulang tidak memicu pemotongan stok ganda.
   - Penanganan selisih nominal (*Amount Mismatch*): otomatis di-flag sebagai `needs_review`.
   - Mutasi status pesanan dan pencatatan audit log `PaymentWebhookEvent`.

---

### Panduan Penggunaan Harian Admin (Track B)

1. **Mengelola Halaman CMS**:
   - Buka menu **Konten & FAQ** (`/admin/content/pages`).
   - Klik **Edit** pada halaman yang ingin diubah, atau klik **Tambah Halaman Baru**.
   - Masukkan judul, isi konten, periksa tampilan di tab **Pratinjau**, lalu simpan.
2. **Mengelola Tanya Jawab (FAQ)**:
   - Buka tab **Tanya Jawab (FAQ)** di `/admin/content/faqs`.
   - Klik switch status pada kartu FAQ untuk langsung mengaktifkan atau menonaktifkannya dari pandangan publik.
3. **Mengatur Ambang Batas Stok Menipis**:
   - Buka formulir edit produk dupa.
   - Pada setiap varian, isi nilai **Batas Min. (Alert)**. Jika diisi `0`, sistem tidak akan menampilkan peringatan stok untuk varian tersebut.
   - Buka menu **Stok Menipis** (`/admin/low-stock`) untuk melihat seluruh varian yang memerlukan restock.
4. **Menindaklanjuti Pesanan Pending**:
   - Periksa kartu peringatan di `/admin`.
   - Klik tombol chat WhatsApp untuk menghubungi pembeli secara ramah.
   - Konfigurasikan batas jam follow-up atau auto-cancel melalui menu **Pengaturan Toko** (`/admin/settings`).

---

### Panduan Rollback Jika Terjadi Kendala Operasional

Jika terjadi gangguan tak terduga, gunakan prosedur mitigasi berikut tanpa perlu downtime sistem:
1. **Kendala Payment Gateway**:
   - Ubah `PAYMENT_PROVIDER_ACTIVE="mock"` di `.env` agar transaksi beralih ke simulasi aman.
   - Pada pesanan terkait, admin dapat membatalkan payment link aktif dengan 1 klik via tombol **Batalkan Link** di `/admin/orders/[id]`, lalu kembali menggunakan verifikasi manual rekening bank Fase 3.
2. **Kendala Otomatisasi Auto-Cancel**:
   - Buka `/admin/settings`, nonaktifkan toggle **Auto-Cancel Pesanan Pending**, lalu klik Simpan. Semua pesanan pending akan tetap aman dan tidak akan dibatalkan otomatis.
3. **Kendala Konten CMS**:
   - Ubah status halaman CMS menjadi `draft` atau hapus baris halaman di `/admin/content/pages`.
   - Halaman publik (`/cara-pesan`, `/faq`, `/kontak`, `/tentang-kami`, `/kebijakan-pengiriman`) akan secara otomatis kembali (*fallback*) ke teks editorial bawaan sistem yang stabil.
4. **Rollback Mutasi Stok Database**:
   - Seluruh mutasi stok tercatat dalam tabel `StockMovement`. Admin dapat memeriksa riwayat pergerakan stok atau melakukan restock manual melalui tombol edit kuantitas varian produk.

---

##  Panduan Menjalankan Automated Test Suite Lengkap

Proyek ini telah diverifikasi dengan test suite komprehensif (100% Pass):

```bash
# 1. Validasi Schema Prisma
npx prisma validate

# 2. Test Suite Track A: Payment Link & Halaman Bayar (37 Tests)
npx tsx scripts/test-payment-link.ts

# 3. Test Suite Track A: Webhook Handler, Signature & Idempotency (42 Tests)
npx tsx scripts/test-webhook-handler.ts

# 4. Test Suite Track A: Admin Payments Dashboard (23 Tests)
npx tsx scripts/test-admin-payments.ts

# 5. Test Suite Track B: Event Tracking Analitik Internal (10 Tests)
npx tsx scripts/test-event-tracking.ts

# 6. Test Suite Track B: Pending Follow-up & Safe Auto-Cancel (25 Tests)
npx tsx scripts/test-pending-followup.ts

# 7. Test Suite Track B: Low Stock Alert & Custom Threshold (13 Tests)
npx tsx scripts/test-low-stock.ts

# 8. Test Suite Track B: Simple CMS Pages & FAQs (16 Tests)
npx tsx scripts/test-cms.ts

# 9. Test Suite Integrasi Penuh Fase 4 Track B (36 Tests)
npx tsx scripts/test-fase4.ts

# 10. Regresi Fase 3: Order Workflow, Status Lock, Manual Payment (84 Tests)
npx tsx scripts/test-fase3.ts

# 11. Regresi Fase 1 & 2: Publik Katalog, WhatsApp Chat, Customer Auth, Reorder (52 Tests)
npx tsx scripts/test-fase2.ts

# 12. Verifikasi Kompilasi Produksi Next.js 15 (33 Routes)
npm run build
```


