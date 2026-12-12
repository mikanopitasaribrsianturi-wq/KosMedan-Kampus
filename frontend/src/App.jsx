
import React, { useEffect, useState, createContext, useContext } from "react";
import {
  Routes, Route, Link, Navigate, useNavigate, useParams
} from "react-router-dom";
import {
  ShoppingCart, Search, Menu, Plus, Minus, Trash2,
  ArrowRight, CheckCircle, LogOut, House, Receipt, Star
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { api, money } from "./api";

const Ctx = createContext(null);
const useStore = () => useContext(Ctx);
const demoImg = "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900";
const RATING_KEY = "kmk_rating_history";

const statusLabel = {
  WAITING_PAYMENT: "Menunggu pembayaran",
  PAYMENT_REVIEW: "Menunggu konfirmasi pembayaran",
  PAID: "Pembayaran berhasil",
  PROCESSING: "Pesanan sedang dikemas",
  SHIPPED: "Dalam perjalanan",
  DELIVERED: "Paket telah sampai",
  COMPLETED: "Pesanan selesai",
  CANCELLED: "Pesanan dibatalkan"
};

const paymentLabel = {
  BANK_TRANSFER: "Transfer Bank",
  E_WALLET: "E-Wallet",
  QRIS: "QRIS",
  COD: "Bayar di Tempat (COD)"
};

function getRatingHistory() {
  try {
    return JSON.parse(localStorage.getItem(RATING_KEY) || "[]");
  } catch {
    return [];
  }
}

function App() {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("kmk_user") || "null")
  );
  const [cart, setCart] = useState(() =>
    JSON.parse(localStorage.getItem("kmk_cart") || "[]")
  );
  const [toast, setToast] = useState("");

  useEffect(() => {
    localStorage.setItem("kmk_cart", JSON.stringify(cart));
  }, [cart]);

  const notify = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  };

  const logout = () => {
    localStorage.removeItem("kmk_token");
    localStorage.removeItem("kmk_user");
    setUser(null);
    notify("Kamu sudah keluar.");
  };

  const add = (product) => {
    setCart((old) => {
      const found = old.find((item) => item.id === product.id);
      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...old, { ...product, quantity: 1 }];
    });
    notify("Produk ditambahkan ke keranjang.");
  };

  return (
    <Ctx.Provider value={{ user, setUser, cart, setCart, add, logout, notify }}>
      <div className="min-h-screen bg-[#f7faf9] text-slate-800">
        <Header />
        <Routes>
          <Route path="/" element={user ? <Home /> : <Account />} />
          <Route path="/masuk" element={user ? <Navigate to="/" replace /> : <Account />} />
          <Route path="/katalog" element={<ProtectedRoute><Catalog /></ProtectedRoute>} />
          <Route path="/produk/:id" element={<ProtectedRoute><Product /></ProtectedRoute>} />
          <Route path="/keranjang" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="/akun" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/pesanan" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/pesanan-selesai" element={<ProtectedRoute><CompletedOrders /></ProtectedRoute>} />
          <Route path="/rating" element={<ProtectedRoute><RatingPage /></ProtectedRoute>} />
          <Route path="/rating/:id" element={<ProtectedRoute><RatingPage /></ProtectedRoute>} />
          <Route path="/pesanan/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
          <Route path="/chat" element={<ProtectedRoute><Chat /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        {user && <Footer />}
        {toast && <div className="toast">{toast}</div>}
      </div>
    </Ctx.Provider>
  );
}

function ProtectedRoute({ children, admin = false }) {
  const { user } = useStore();
  if (!user) return <Navigate to="/masuk" replace />;
  if (admin && user.role !== "ADMIN") return <Navigate to="/" replace />;
  return children;
}

function Header() {
  const { user, cart, logout } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/95 backdrop-blur">
      <div className="container-page flex h-[76px] items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white">
            <House size={21} />
          </div>
          <div>
            <div className="font-extrabold tracking-tight text-brand-900">
              KosMedan <span className="text-brand-600">Kampus</span>
            </div>
            <div className="text-[10px] tracking-[.18em] text-slate-400">
              LENGKAPI KOS JADI NYAMAN
            </div>
          </div>
        </Link>

        {user && (
          <nav className={`${open ? "flex" : "hidden"} absolute left-0 right-0 top-[76px] flex-col gap-5 border-b bg-white p-5 md:static md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0`}>
            <Link className="navlink" to="/">Beranda</Link>
            <Link className="navlink" to="/katalog">Katalog</Link>
            <Link className="navlink" to="/pesanan">Pesanan Saya</Link>
            <Link className="navlink" to="/pesanan-selesai">Pesanan Selesai</Link>
            <Link className="navlink" to="/rating">Rating</Link>
            <Link className="navlink" to="/chat">Chat Toko</Link>
            <Link className="navlink" to="/akun">Akun Saya</Link>
            {user.role === "ADMIN" && <Link className="navlink" to="/admin">Dashboard Admin</Link>}
            <button onClick={logout} className="flex items-center gap-2 text-sm text-rose-600 md:hidden">
              <LogOut size={17} /> Keluar
            </button>
          </nav>
        )}

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link to="/keranjang" className="relative rounded-xl p-2 hover:bg-brand-50">
                <ShoppingCart />
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand-600 px-1 text-[10px] text-white">
                  {cart.reduce((a, b) => a + b.quantity, 0)}
                </span>
              </Link>
              <span className="hidden max-w-28 truncate text-sm font-semibold sm:block">{user.name}</span>
              <button onClick={logout} title="Keluar" className="hidden p-2 sm:block">
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <Link to="/masuk" className="btn-primary !px-4 !py-2 text-sm">Masuk / Daftar</Link>
          )}
          {user && <button className="p-2 md:hidden" onClick={() => setOpen(!open)}><Menu /></button>}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="mt-20 bg-[#123d39] py-12 text-white">
      <div className="container-page grid gap-8 sm:grid-cols-3">
        <div>
          <b className="text-lg">KosMedan Kampus</b>
          <p className="mt-3 max-w-xs text-sm leading-6 text-teal-100">
            Solusi praktis untuk memenuhi kebutuhan kamar kos mahasiswa di Medan.
          </p>
        </div>
        <div>
          <b>Navigasi</b>
          <div className="mt-3 grid gap-2 text-sm text-teal-100">
            <Link to="/">Beranda</Link>
            <Link to="/katalog">Katalog Produk</Link>
            <Link to="/pesanan">Pesanan Saya</Link>
            <Link to="/pesanan-selesai">Pesanan Selesai</Link>
            <Link to="/rating">Rating</Link>
          </div>
        </div>
        <div>
          <b>Hubungi Kami</b>
          <p className="mt-3 text-sm leading-6 text-teal-100">
            Medan, Sumatera Utara<br />Layanan pelanggan KosMedan Kampus
          </p>
          <Link to="/chat" className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-300">
            Hubungi admin <ArrowRight size={15} />
          </Link>
        </div>
      </div>
      <div className="container-page mt-8 border-t border-white/15 pt-5 text-xs text-teal-100">
        © 2026 KosMedan Kampus. Semua hak dilindungi.
      </div>
    </footer>
  );
}

function SectionTitle({ eyebrow, title, desc }) {
  return (
    <div>
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="mt-2 text-2xl font-extrabold text-brand-900 md:text-3xl">{title}</h2>
      {desc && <p className="mt-2 text-sm text-slate-500">{desc}</p>}
    </div>
  );
}

function Home() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    api("/products").then(setProducts).catch(() => {});
  }, []);

  return (
    <>
      <section className="container-page grid items-center gap-8 py-12 md:grid-cols-[1fr_1.05fr] md:py-16">
        <div>
          <span className="eyebrow">DASHBOARD MAHASISWA</span>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight text-brand-900 md:text-5xl">
            Selamat Datang di KosMedan Kampus
          </h1>
          <p className="mt-5 max-w-lg leading-7 text-slate-500">
            Temukan perlengkapan kamar, alat belajar, elektronik, dan kebutuhan harian untuk anak kos di Medan.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/katalog" className="btn-primary">Jelajahi Katalog <ArrowRight size={17} /></Link>
            <Link to="/pesanan" className="btn-outline">Lihat Pesanan</Link>
          </div>
          <div className="mt-8 flex gap-8 text-sm">
            <div><b className="block text-xl text-brand-700">Mudah</b><span className="text-slate-400">Pesan online</span></div>
            <div><b className="block text-xl text-brand-700">Aman</b><span className="text-slate-400">Status transparan</span></div>
            <div><b className="block text-xl text-brand-700">Praktis</b><span className="text-slate-400">Antar ke kos</span></div>
          </div>
        </div>
        <div className="relative">
          <img className="h-[330px] w-full rounded-[28px] object-cover shadow-soft md:h-[420px]" src={demoImg} alt="Kamar kos nyaman" />
          <div className="absolute -bottom-5 left-5 rounded-2xl bg-white p-4 shadow-soft">
            <div className="text-xs text-slate-400">Belanja kebutuhan kos</div>
            <b className="text-brand-700">Lebih mudah setiap hari ✨</b>
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <SectionTitle eyebrow="PILIHAN KAMI" title="Kategori Populer" desc="Temukan kebutuhan sesuai aktivitasmu." />
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Perabot Kamar", "🛏️"],
            ["Elektronik", "💡"],
            ["Perlengkapan Belajar", "📚"],
            ["Kebutuhan Harian", "🧺"]
          ].map(([name, emoji]) => (
            <Link to="/katalog" key={name} className="card flex items-center gap-3 p-5 transition hover:-translate-y-1">
              <span className="text-3xl">{emoji}</span><b className="text-sm">{name}</b>
            </Link>
          ))}
        </div>
      </section>

      <ProductSection products={products.slice(0, 8)} title="Produk Pilihan Mahasiswa" desc="Pilihan perlengkapan yang sering dicari anak kos." />

      <div className="container-page mt-8 rounded-3xl bg-brand-50 p-8 text-center">
        <h2 className="text-2xl font-bold text-brand-900">Lengkapi kamar kosmu sekarang!</h2>
        <p className="mt-2 text-slate-500">Cari produk yang kamu butuhkan dalam satu tempat.</p>
        <Link to="/katalog" className="btn-primary mt-5 inline-flex">Mulai Belanja</Link>
      </div>
    </>
  );
}

function ProductSection({ products, title, desc }) {
  return (
    <section className="container-page py-10">
      <SectionTitle eyebrow="REKOMENDASI" title={title} desc={desc} />
      <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {!products.length && <p className="mt-5 text-sm text-slate-400">Produk belum tersedia.</p>}
    </section>
  );
}

function ProductCard({ p }) {
  const { add } = useStore();

  return (
    <div className="card overflow-hidden">
      <Link to={`/produk/${p.id}`}>
        <img
          src={p.imageUrl || demoImg}
          onError={(e) => { e.currentTarget.src = demoImg; }}
          className="h-36 w-full object-cover md:h-48"
          alt={p.name}
        />
        <div className="p-3">
          <div className="line-clamp-2 min-h-10 text-sm font-bold">{p.name}</div>
          <div className="mt-2 font-extrabold text-brand-700">{money(p.price)}</div>
          <div className="mt-1 text-xs text-slate-400">Stok: {p.stock}</div>
        </div>
      </Link>
      <div className="px-3 pb-3">
        <button onClick={() => add(p)} disabled={!p.stock} className="btn-primary w-full !py-2 text-xs disabled:opacity-40">
          <Plus size={14} /> Keranjang
        </button>
      </div>
    </div>
  );
}

function Catalog() {
  const [products, setProducts] = useState([]);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("newest");

  const load = () => {
    api(`/products?q=${encodeURIComponent(q)}&sort=${sort}`)
      .then(setProducts)
      .catch(() => setProducts([]));
  };

  useEffect(() => { load(); }, [sort]);

  return (
    <main className="container-page py-10">
      <SectionTitle eyebrow="KATALOG PRODUK" title="Temukan Kebutuhan Kosmu" desc="Pilih produk yang sesuai dengan kebutuhan dan budget kamu." />
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <div className="flex flex-1 items-center gap-2 rounded-xl border bg-white px-4">
          <Search size={18} className="text-slate-400" />
          <input
            className="w-full py-3 outline-none"
            placeholder="Cari nama produk..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
          />
        </div>
        <select className="input sm:w-52" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Terbaru</option>
          <option value="price-low">Harga terendah</option>
          <option value="price-high">Harga tertinggi</option>
        </select>
        <button className="btn-primary" onClick={load}>Cari Produk</button>
      </div>
      <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
      {!products.length && <div className="py-16 text-center text-slate-400">Produk belum ditemukan.</div>}
    </main>
  );
}

function Product() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const { add } = useStore();

  useEffect(() => {
    api(`/products/${id}`).then(setP).catch(() => setP(false));
  }, [id]);

  if (p === false) return <div className="container-page py-20">Produk tidak ditemukan.</div>;
  if (!p) return <div className="container-page py-20">Memuat produk...</div>;

  return (
    <main className="container-page py-10">
      <div className="grid gap-8 rounded-3xl bg-white p-5 shadow-soft md:grid-cols-2 md:p-8">
        <img src={p.imageUrl || demoImg} className="h-[360px] w-full rounded-2xl object-cover" alt={p.name} />
        <div>
          <div className="text-sm text-brand-600">Beranda / Katalog / {p.category?.name}</div>
          <span className="eyebrow mt-6 inline-block">{p.category?.name}</span>
          <h1 className="mt-3 text-3xl font-extrabold text-brand-900">{p.name}</h1>
          <div className="mt-4 text-2xl font-extrabold text-brand-700">{money(p.price)}</div>
          <div className="mt-3 text-sm text-slate-500">Kondisi: {p.condition} · Stok tersedia: {p.stock}</div>
          <p className="mt-6 leading-7 text-slate-600">{p.description}</p>
          <button disabled={!p.stock} onClick={() => add(p)} className="btn-primary mt-8 w-full disabled:opacity-40">
            <ShoppingCart size={18} /> Tambahkan ke Keranjang
          </button>
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold">Ulasan Produk</h2>
        {p.reviews?.length ? p.reviews.map((r) => (
          <div className="card mt-3 p-4" key={r.id}>
            <b>{r.user?.name || "Pembeli"}</b>
            <div className="my-1 text-amber-500">{"★".repeat(r.rating)}</div>
            <p className="text-sm text-slate-500">{r.comment}</p>
          </div>
        )) : <p className="mt-3 text-sm text-slate-400">Belum ada ulasan untuk produk ini.</p>}
      </section>
    </main>
  );
}

function Cart() {
  const { cart, setCart } = useStore();
  const nav = useNavigate();
  const subtotal = cart.reduce((a, p) => a + p.price * p.quantity, 0);

  const change = (id, quantity) => {
    setCart((old) => old.map((p) =>
      p.id === id ? { ...p, quantity: Math.max(1, quantity) } : p
    ));
  };

  return (
    <main className="container-page py-10">
      <SectionTitle eyebrow="KERANJANG" title="Keranjang Belanja" desc="Periksa kembali produk sebelum checkout." />
      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {cart.map((p) => (
            <div className="card flex gap-4 p-4" key={p.id}>
              <img src={p.imageUrl || demoImg} className="h-24 w-24 rounded-xl object-cover" alt={p.name} />
              <div className="min-w-0 flex-1">
                <b>{p.name}</b>
                <div className="mt-1 text-sm font-bold text-brand-700">{money(p.price)}</div>
                <div className="mt-3 flex items-center gap-3">
                  <button className="qty" onClick={() => change(p.id, p.quantity - 1)}><Minus size={14} /></button>
                  {p.quantity}
                  <button className="qty" onClick={() => change(p.id, p.quantity + 1)}><Plus size={14} /></button>
                </div>
              </div>
              <button onClick={() => setCart((old) => old.filter((x) => x.id !== p.id))} className="self-start text-rose-500">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {!cart.length && (
            <div className="card p-10 text-center text-slate-400">
              Keranjang kamu masih kosong.<br />
              <Link className="mt-3 inline-block text-brand-700" to="/katalog">Mulai belanja →</Link>
            </div>
          )}
        </div>

        <aside className="card h-fit p-5">
          <h3 className="font-bold">Ringkasan Pesanan</h3>
          <div className="mt-5 flex justify-between text-sm"><span>Subtotal</span><b>{money(subtotal)}</b></div>
          <div className="mt-3 flex justify-between text-sm"><span>Ongkos kirim</span><span>Dihitung saat checkout</span></div>
          <div className="my-4 border-t" />
          <div className="flex justify-between"><b>Total sementara</b><b className="text-brand-700">{money(subtotal)}</b></div>
          <button disabled={!cart.length} onClick={() => nav("/checkout")} className="btn-primary mt-5 w-full disabled:opacity-40">
            Lanjut ke Checkout <ArrowRight size={17} />
          </button>
        </aside>
      </div>
    </main>
  );
}

function Account() {
  const { user, setUser, notify } = useStore();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    try {
      const data = await api(`/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(form)
      });
      localStorage.setItem("kmk_token", data.token);
      localStorage.setItem("kmk_user", JSON.stringify(data.user));
      setUser(data.user);
      notify(mode === "login" ? "Berhasil masuk." : "Pendaftaran berhasil.");
      nav(data.user.role === "ADMIN" ? "/admin" : "/");
    } catch (error) {
      notify(error.message);
    }
  };

  if (user) {
    return (
      <main className="container-page max-w-xl py-14">
        <div className="card p-8">
          <span className="eyebrow">AKUN SAYA</span>
          <h1 className="mt-2 text-2xl font-bold">Halo, {user.name}</h1>
          <p className="mt-2 text-slate-500">{user.email}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn-primary" to="/pesanan">Pesanan Saya</Link>
            <Link className="btn-outline" to="/katalog">Mulai Belanja</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="container-page max-w-xl py-14">
      <form onSubmit={submit} className="card p-7">
        <span className="eyebrow">KOSMEDAN KAMPUS</span>
        <h1 className="mt-2 text-2xl font-extrabold">{mode === "login" ? "Masuk ke akun" : "Buat akun baru"}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {mode === "login" ? "Masuk untuk melanjutkan pemesanan kebutuhan kos." : "Daftarkan akunmu untuk mulai berbelanja."}
        </p>
        {mode === "register" && <Field label="Nama lengkap" value={form.name} onChange={(v) => setForm({ ...form, name: v })} />}
        <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
        {mode === "register" && <Field label="Nomor telepon" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />}
        <Field label="Password (minimal 8 karakter)" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} />
        <button className="btn-primary mt-6 w-full">{mode === "login" ? "Masuk" : "Daftar"}</button>
        <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="mt-4 w-full text-sm text-brand-700">
          {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
        </button>
      </form>
    </main>
  );
}

function Field({ label, value, onChange, type = "text" }) {
  return (
    <label className="mt-4 block text-sm font-semibold">
      {label}
      <input
        required
        type={type}
        minLength={type === "password" ? 8 : undefined}
        className="input mt-2 w-full font-normal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function Checkout() {
  const { cart, user, notify, setCart } = useStore();
  const nav = useNavigate();
  const [loading, setLoading] = useState(false);
  const [f, setF] = useState({
    recipient: user?.name || "",
    phone: "",
    addressLine: "",
    city: "Medan",
    notes: "",
    paymentMethod: "BANK_TRANSFER",
    shippingMethod: "Kurir ke alamat kos"
  });

  const total = cart.reduce((a, p) => a + p.price * p.quantity, 0);
  const shipping = f.shippingMethod === "Ambil di toko" ? 0 : 10000;

  const submit = async (e) => {
    e.preventDefault();
    if (!cart.length) return notify("Keranjang masih kosong.");

    try {
      setLoading(true);
      const order = await api("/orders", {
        method: "POST",
        body: JSON.stringify({
          items: cart.map((p) => ({ productId: p.id, quantity: p.quantity })),
          address: {
            recipient: f.recipient,
            phone: f.phone,
            addressLine: f.addressLine,
            city: f.city,
            notes: f.notes
          },
          paymentMethod: f.paymentMethod,
          shippingMethod: f.shippingMethod
        })
      });
      setCart([]);
      nav(`/pesanan/${order.id}`);
    } catch (error) {
      notify(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container-page py-10">
      <SectionTitle eyebrow="CHECKOUT PEMBELIAN" title="Selesaikan Pesananmu" />
      <form onSubmit={submit} className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <section className="card p-5">
            <h3 className="mb-4 font-bold">Alamat Pengiriman</h3>
            <Field label="Nama penerima" value={f.recipient} onChange={(v) => setF({ ...f, recipient: v })} />
            <Field label="Nomor HP / WhatsApp" value={f.phone} onChange={(v) => setF({ ...f, phone: v })} />
            <Field label="Alamat lengkap kos" value={f.addressLine} onChange={(v) => setF({ ...f, addressLine: v })} />
            <Field label="Kota" value={f.city} onChange={(v) => setF({ ...f, city: v })} />
            <Field label="Catatan (opsional)" value={f.notes} onChange={(v) => setF({ ...f, notes: v })} />
          </section>

          <section className="card p-5">
            <h3 className="mb-4 font-bold">Metode Pengiriman</h3>
            {["Kurir ke alamat kos", "Ambil di toko"].map((x) => (
              <label key={x} className="mb-3 flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm">
                <input type="radio" checked={f.shippingMethod === x} onChange={() => setF({ ...f, shippingMethod: x })} />
                {x}
                {x.startsWith("Kurir") && <span className="ml-auto">Rp10.000</span>}
              </label>
            ))}
          </section>

          <section className="card p-5">
            <h3 className="mb-4 font-bold">Metode Pembayaran</h3>
            {[
              ["BANK_TRANSFER", "Transfer bank"],
              ["E_WALLET", "E-Wallet (simulasi)"],
              ["QRIS", "QRIS (simulasi)"],
              ["COD", "Bayar di tempat (COD)"]
            ].map(([value, label]) => (
              <label key={value} className="mb-3 flex cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm">
                <input type="radio" checked={f.paymentMethod === value} onChange={() => setF({ ...f, paymentMethod: value })} />
                {label}
              </label>
            ))}
            <p className="mt-3 text-xs text-slate-500">
              Pembayaran QRIS, transfer bank, dan E-Wallet hanya simulasi untuk demonstrasi tugas. Tidak ada uang sungguhan yang ditransfer.
            </p>
          </section>
        </div>

        <aside className="card h-fit p-5">
          <h3 className="font-bold">Ringkasan Pesanan</h3>
          {cart.map((p) => (
            <div key={p.id} className="mt-3 flex justify-between gap-3 text-sm">
              <span>{p.name} × {p.quantity}</span>
              <b>{money(p.price * p.quantity)}</b>
            </div>
          ))}
          <div className="my-4 border-t" />
          <div className="flex justify-between text-sm"><span>Subtotal</span><b>{money(total)}</b></div>
          <div className="mt-2 flex justify-between text-sm"><span>Ongkir</span><b>{money(shipping)}</b></div>
          <div className="my-4 border-t" />
          <div className="flex justify-between"><b>Total Bayar</b><b className="text-brand-700">{money(total + shipping)}</b></div>
          <button disabled={!cart.length || loading} className="btn-primary mt-5 w-full disabled:opacity-40">
            {loading ? "Membuat pesanan..." : "Buat Pesanan"}
          </button>
        </aside>
      </form>
    </main>
  );
}

/* =========================
   PESANAN SAYA
========================= */

function Orders() {
  const { user, notify } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const data = await api("/orders/mine/list");
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch (error) {
      notify(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const activeOrders = orders.filter((order) => order.status !== "COMPLETED");

  return (
    <main className="container-page py-10">
      <SectionTitle
        eyebrow="RIWAYAT"
        title="Pesanan Saya"
        desc="Klik Lihat Detail Pesanan untuk melihat pembayaran dan melacak paketmu."
      />

      <div className="mt-7 space-y-4">
        {loading && <div className="card p-8 text-center text-slate-400">Memuat pesanan...</div>}

        {!loading && activeOrders.map((o) => (
          <div className="card p-5" key={o.id}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400">{o.orderNumber}</div>
                <b className="mt-1 block">
                  {o.items?.length || 0} jenis produk · {new Date(o.createdAt).toLocaleDateString("id-ID")}
                </b>
                <span className="mt-2 inline-block rounded-full bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
                  {statusLabel[o.status] || o.status}
                </span>
              </div>
              <b className="text-brand-700">{money(o.total)}</b>
            </div>

            <div className="mt-4 space-y-2 border-t pt-4">
              {(o.items || []).map((item) => (
                <div key={item.id} className="flex justify-between gap-3 text-sm">
                  <span>{item.name} × {item.quantity}</span>
                  <b>{money(item.price * item.quantity)}</b>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <Link to={`/pesanan/${o.id}`} className="btn-outline">
                <Receipt size={16} /> Lihat Detail Pesanan
              </Link>
            </div>
          </div>
        ))}

        {!loading && !activeOrders.length && (
          <div className="card p-10 text-center text-slate-400">
            Belum ada pesanan aktif.
            <div className="mt-4">
              <Link to="/katalog" className="btn-primary inline-flex">Mulai Belanja</Link>
            </div>
          </div>
        )}

        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <div>
            <b className="text-brand-900">Pesanan yang sudah selesai?</b>
            <p className="mt-1 text-sm text-slate-500">Lihat pesanan selesai dan berikan rating produk.</p>
          </div>
          <Link to="/pesanan-selesai" className="btn-outline">
            Lihat Pesanan Selesai <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </main>
  );
}

/* =========================
   PESANAN SELESAI
========================= */

function CompletedOrders() {
  const { user } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState(getRatingHistory());

  const load = async () => {
    try {
      const data = await api("/orders/mine/list");
      const list = Array.isArray(data) ? data : data.orders || [];
      setOrders(list.filter((order) => order.status === "COMPLETED"));
    } catch (error) {
      console.error(error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  useEffect(() => {
    setHistory(getRatingHistory());
  }, []);

  return (
    <main className="container-page py-10">
      <SectionTitle
        eyebrow="RIWAYAT SELESAI"
        title="Pesanan Selesai"
        desc="Daftar pesanan yang sudah kamu terima dan konfirmasi. Berikan rating untuk produk yang dibeli."
      />

      <div className="mt-7 space-y-4">
        {loading && <div className="card p-8 text-center text-slate-400">Memuat pesanan selesai...</div>}

        {!loading && orders.map((o) => (
          <div className="card p-5" key={o.id}>
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <b>{o.orderNumber}</b>
                <p className="mt-2 text-sm text-slate-500">
                  {o.items?.length || 0} jenis produk · {new Date(o.createdAt).toLocaleDateString("id-ID")}
                </p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle size={14} /> Pesanan Selesai
                </span>
              </div>
              <b className="text-brand-700">{money(o.total)}</b>
            </div>

            <div className="mt-4 space-y-2 border-t pt-4">
              {(o.items || []).map((item) => {
                const rated = history.some((r) => r.productId === item.productId);
                return (
                  <div key={item.id} className="flex flex-wrap justify-between gap-2 text-sm">
                    <span>{item.name} × {item.quantity}</span>
                    {rated && <span className="font-semibold text-emerald-700">✓ Sudah diberi rating</span>}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/pesanan/${o.id}`} className="btn-outline">Lihat Detail</Link>
              <Link to={`/rating/${o.id}`} className="btn-primary">
                <Star size={16} /> Beri Rating
              </Link>
            </div>
          </div>
        ))}

        {!loading && !orders.length && (
          <div className="card p-10 text-center text-slate-400">
            <CheckCircle className="mx-auto mb-3" size={35} />
            Belum ada pesanan selesai.
            <p className="mt-2 text-sm">
              Pesanan akan muncul di sini setelah kamu menyelesaikan pesanan.
            </p>
            <Link to="/pesanan" className="btn-primary mt-4 inline-flex">Kembali ke Pesanan Saya</Link>
          </div>
        )}
      </div>

      <div className="mt-8">
        <RatingHistory history={history} />
      </div>
    </main>
  );
}

/* =========================
   HALAMAN RATING DAN RIWAYAT
========================= */

function RatingPage() {
  const { user } = useStore();
  const { id } = useParams();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState(getRatingHistory());

  const load = async () => {
    try {
      setLoading(true);
      const data = await api("/orders/mine/list");
      setOrders(Array.isArray(data) ? data : data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const refreshHistory = () => setHistory(getRatingHistory());

  useEffect(() => {
    if (user) load();
  }, [user]);

  const eligibleOrders = orders.filter(
    (order) => order.status === "COMPLETED" && (!id || order.id === id)
  );

  return (
    <main className="container-page py-10">
      <SectionTitle
        eyebrow="PENILAIAN PRODUK"
        title="Rating dan Ulasan"
        desc="Berikan penilaian untuk produk yang sudah kamu terima dan selesaikan."
      />

      <div className="mt-7 space-y-5">
        {loading && <div className="card p-8 text-center text-slate-400">Memuat pesanan...</div>}

        {!loading && eligibleOrders.map((order) => (
          <div className="card p-5" key={order.id}>
            <div className="mb-4">
              <b>{order.orderNumber}</b>
              <p className="mt-1 text-sm text-slate-500">{order.items?.length || 0} jenis produk</p>
            </div>
            <ReviewForm
              order={order}
              onDone={load}
              onRatingSaved={refreshHistory}
            />
          </div>
        ))}

        {!loading && !eligibleOrders.length && (
          <div className="card p-10 text-center text-slate-400">
            <Star className="mx-auto mb-3" size={35} />
            Belum ada pesanan selesai yang bisa diberi rating.
            <p className="mt-2 text-sm">Selesaikan pesanan terlebih dahulu.</p>
            <Link to="/pesanan-selesai" className="btn-primary mt-4 inline-flex">
              Lihat Pesanan Selesai
            </Link>
          </div>
        )}
      </div>

      <div className="mt-10">
        <RatingHistory history={history} />
      </div>
    </main>
  );
}

function RatingHistory({ history }) {
  return (
    <section className="card p-5">
      <div className="flex items-center gap-2">
        <Receipt className="text-brand-700" />
        <div>
          <h2 className="text-xl font-extrabold text-brand-900">Riwayat Rating Saya</h2>
          <p className="mt-1 text-sm text-slate-500">Bukti penilaian produk yang sudah kamu kirim.</p>
        </div>
      </div>

      {!history.length ? (
        <div className="mt-5 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">
          Belum ada riwayat rating. Rating yang berhasil dikirim akan muncul di sini.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {history.map((item) => (
            <div key={item.id} className="rounded-xl border border-emerald-100 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <b className="text-brand-900">{item.productName}</b>
                  <p className="mt-1 text-xs text-slate-400">Pesanan: {item.orderNumber}</p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle size={13} className="mr-1 inline" /> Terkirim
                </span>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xl text-amber-400">
                {"★".repeat(item.rating)}
                <span className="ml-2 text-xs text-slate-500">{item.rating}/5</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{item.comment || "Tidak ada komentar."}</p>
              <p className="mt-3 border-t pt-3 text-xs text-slate-400">
                Dikirim pada: {new Date(item.createdAt).toLocaleString("id-ID")}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* =========================
   DETAIL PESANAN
========================= */

function OrderDetail() {
  const { id } = useParams();
  const { user, notify } = useStore();
  const nav = useNavigate();
  const [o, setO] = useState(null);
  const [proof, setProof] = useState(null);
  const [loading, setLoading] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const load = async () => {
    try {
      const data = await api(`/orders/${id}`);
      setO(data.order || data);
    } catch (error) {
      notify(error.message);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [id, user]);

  const upload = async () => {
    if (!proof) return notify("Pilih bukti transfer terlebih dahulu.");
    const fd = new FormData();
    fd.append("proof", proof);

    try {
      setLoading(true);
      await api(`/orders/${id}/payment-proof`, { method: "POST", body: fd });
      notify("Bukti transfer berhasil diunggah.");
      setProof(null);
      await load();
    } catch (error) {
      notify(error.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmPayment = async () => {
    if (o.paymentMethod === "BANK_TRANSFER" && !o.paymentProofUrl) {
      return notify("Unggah bukti transfer terlebih dahulu.");
    }

    if (!window.confirm("Konfirmasi pembayaran simulasi? Status pesanan akan berubah menjadi LUNAS.")) return;

    try {
      setLoading(true);
      await api(`/orders/${id}/simulate-payment`, { method: "POST" });
      notify("Pembayaran simulasi berhasil! Bukti pembayaran sudah tersedia.");
      await load();
    } catch (error) {
      notify(error.message);
    } finally {
      setLoading(false);
    }
  };

  const finishOrder = async () => {
    const confirmed = window.confirm(
      "Apakah kamu yakin paket sudah diterima dengan baik dan ingin menyelesaikan pesanan?"
    );
    if (!confirmed) return;

    try {
      setFinishing(true);
      await api(`/orders/${id}/received`, { method: "POST" });
      notify("Pesanan berhasil diselesaikan!");
      await load();
      nav("/pesanan-selesai");
    } catch (error) {
      notify(error.message || "Gagal menyelesaikan pesanan.");
    } finally {
      setFinishing(false);
    }
  };

  if (!o) return <main className="container-page py-16">Memuat detail pesanan...</main>;

  const tracking = o.trackingUpdates || [];
  const canPay = ["WAITING_PAYMENT", "PAYMENT_REVIEW"].includes(o.status);
  const paid = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED", "COMPLETED"].includes(o.status);
  const paymentVerified = o.paymentStatus === "VERIFIED";
  const showReceipt = paymentVerified && o.paymentMethod !== "COD";
  const qrValue = `KOSMEDAN-KAMPUS-DEMO|ORDER:${o.orderNumber}|TOTAL:${o.total}`;
  const paidTracking = tracking.find((item) => item.status === "PAID");
  const paidDate = paidTracking?.createdAt || o.updatedAt || o.createdAt;
  const transactionNumber = `SIM-${o.orderNumber}`;

  return (
    <main className="container-page py-10">
      <span className="eyebrow">DETAIL PESANAN</span>
      <h1 className="mt-2 text-2xl font-extrabold">{o.orderNumber}</h1>
      <div className="mt-2 inline-block rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700">
        {statusLabel[o.status] || o.status}
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="space-y-5">

          {canPay && o.paymentMethod !== "COD" && (
            <div className="card border border-brand-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">💳 Pembayaran Pesanan</h2>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Belum lunas</span>
              </div>
              <p className="mt-2 text-sm text-slate-500">
                Selesaikan pembayaran simulasi berikut. Ini bukan transaksi uang sungguhan.
              </p>

              {o.paymentMethod === "QRIS" && (
                <div className="mt-5 rounded-2xl bg-slate-50 p-5 text-center">
                  <h3 className="font-bold">Pembayaran QRIS Demo</h3>
                  <p className="mt-1 text-xs text-slate-500">Kode QR demonstrasi untuk tugas.</p>
                  <div className="mx-auto mt-4 inline-block rounded-xl bg-white p-4 shadow-sm">
                    <QRCodeSVG value={qrValue} size={210} level="H" includeMargin />
                  </div>
                  <div className="mt-4 text-sm text-slate-500">Total pembayaran</div>
                  <div className="mt-1 text-2xl font-extrabold text-brand-700">{money(o.total)}</div>
                  <p className="mt-3 text-xs text-rose-600">QR ini hanya kode demonstrasi, bukan QRIS aktif.</p>
                  <button onClick={confirmPayment} disabled={loading} className="btn-primary mt-5 w-full disabled:opacity-40">
                    {loading ? "Memproses..." : "Saya Sudah Bayar (Simulasi)"}
                  </button>
                </div>
              )}

              {o.paymentMethod === "BANK_TRANSFER" && (
                <div className="mt-5 rounded-2xl bg-slate-50 p-5">
                  <h3 className="font-bold">Transfer Bank Demo</h3>
                  <div className="mt-4 rounded-xl border bg-white p-4">
                    <p className="text-xs text-slate-400">Nama bank</p>
                    <b className="text-lg">BANK DEMO KOSMEDAN</b>
                    <p className="mt-3 text-xs text-slate-400">Nomor rekening demo</p>
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-xl tracking-wider text-brand-700">1234567890</b>
                      <button type="button" className="text-xs text-brand-700 underline" onClick={() => navigator.clipboard?.writeText("1234567890")}>Salin</button>
                    </div>
                    <p className="mt-3 text-xs text-slate-400">Atas nama</p>
                    <b>KosMedan Kampus (Demo)</b>
                    <div className="mt-4 border-t pt-3">
                      <p className="text-xs text-slate-400">Jumlah transfer</p>
                      <b className="text-xl text-brand-700">{money(o.total)}</b>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-rose-600">Informasi rekening di atas hanya data simulasi.</p>
                  <label className="mt-5 block text-sm font-semibold">
                    Unggah bukti transfer simulasi
                    <input type="file" accept="image/*,.pdf" className="input mt-2 w-full" onChange={(e) => setProof(e.target.files?.[0] || null)} />
                  </label>
                  <button onClick={upload} disabled={loading || !proof} className="btn-outline mt-3 w-full disabled:opacity-40">
                    {loading ? "Mengunggah..." : "Unggah Bukti Transfer"}
                  </button>
                  {o.paymentProofUrl && (
                    <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                      <CheckCircle className="mr-1 inline" size={16} /> Bukti transfer sudah diunggah.
                    </div>
                  )}
                  <button onClick={confirmPayment} disabled={loading || !o.paymentProofUrl} className="btn-primary mt-3 w-full disabled:opacity-40">
                    {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
                  </button>
                </div>
              )}

              {o.paymentMethod === "E_WALLET" && (
                <div className="mt-5 rounded-2xl bg-slate-50 p-5">
                  <h3 className="font-bold">E-Wallet Demo</h3>
                  <div className="mt-4 rounded-xl border bg-white p-4">
                    <p className="text-xs text-slate-400">Nomor akun demo</p>
                    <b className="text-xl text-brand-700">0812-0000-0000</b>
                    <p className="mt-3 text-xs text-slate-400">Nama penerima</p>
                    <b>KosMedan Kampus (Demo)</b>
                    <p className="mt-3 text-xs text-slate-400">Jumlah pembayaran</p>
                    <b className="text-xl text-brand-700">{money(o.total)}</b>
                  </div>
                  <p className="mt-3 text-xs text-rose-600">Nomor E-Wallet ini hanya untuk simulasi.</p>
                  <button onClick={confirmPayment} disabled={loading} className="btn-primary mt-5 w-full disabled:opacity-40">
                    {loading ? "Memproses..." : "Saya Sudah Bayar (Simulasi)"}
                  </button>
                </div>
              )}
            </div>
          )}

          {o.paymentMethod === "COD" && !paid && (
            <div className="card bg-amber-50 p-5">
              <h3 className="font-bold">Pembayaran COD</h3>
              <p className="mt-2 text-sm text-slate-600">Pembayaran dilakukan saat barang diterima. Admin dapat melanjutkan proses pesanan.</p>
            </div>
          )}

          {showReceipt && (
            <div className="card overflow-hidden border border-emerald-200">
              <div className="bg-emerald-600 p-5 text-white">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-white/20"><CheckCircle size={28} /></div>
                  <div>
                    <h2 className="text-xl font-extrabold">Pembayaran Berhasil!</h2>
                    <p className="mt-1 text-sm text-emerald-50">Terima kasih telah melakukan pembayaran.</p>
                  </div>
                </div>
              </div>
              <div className="p-5">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">BUKTI PEMBAYARAN</p>
                    <h3 className="mt-1 text-lg font-extrabold text-brand-900">KosMedan Kampus</h3>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-4 py-2 text-sm font-extrabold text-emerald-700">LUNAS</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-400">Total dibayarkan</p>
                  <p className="mt-1 text-3xl font-extrabold text-brand-700">{money(o.total)}</p>
                </div>
                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Nomor pesanan</span><b>{o.orderNumber}</b></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Nomor transaksi</span><b>{transactionNumber}</b></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Nama pelanggan</span><b>{o.address?.recipient || user?.name || "-"}</b></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Metode pembayaran</span><b>{paymentLabel[o.paymentMethod] || o.paymentMethod}</b></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Tanggal pembayaran</span><b>{new Date(paidDate).toLocaleString("id-ID")}</b></div>
                  <div className="flex justify-between gap-4"><span className="text-slate-500">Status pembayaran</span><b className="text-emerald-700">LUNAS / VERIFIED</b></div>
                </div>
                <div className="my-5 border-t border-dashed" />
                <p className="text-center text-xs leading-5 text-slate-400">
                  Ini merupakan bukti pembayaran simulasi untuk demonstrasi proyek KosMedan Kampus.
                </p>
                <Link to="/pesanan-selesai" className="btn-primary mt-5 w-full">
                  <CheckCircle size={17} /> Ke Pesanan Selesai
                </Link>
              </div>
            </div>
          )}

          {paid && (
            <div className="card border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex items-center gap-2 font-bold text-emerald-800">
                <CheckCircle /> Pembayaran berhasil!
              </div>
              <p className="mt-2 text-sm text-emerald-700">
                Pembayaran pesanan ini telah dikonfirmasi oleh sistem simulasi. Pesanan dapat diproses oleh admin.
              </p>
            </div>
          )}

          <div className="card p-5">
            <h2 className="text-lg font-bold">📍 Lacak Paket Saya</h2>
            <p className="mt-1 text-sm text-slate-500">Pantau perkembangan dan lokasi pesananmu.</p>
            <div className="mt-5">
              {tracking.length ? [...tracking]
                .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
                .map((item, index, arr) => (
                  <div className="relative flex gap-4 pb-6" key={item.id}>
                    <div className="flex flex-col items-center">
                      <div className="z-10 grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-white"><CheckCircle size={18} /></div>
                      {index !== arr.length - 1 && <div className="absolute left-[17px] top-9 h-full w-0.5 bg-brand-200" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <b className="text-sm">{statusLabel[item.status] || item.status}</b>
                      <p className="mt-1 text-sm font-semibold text-brand-700">📍 {item.location}</p>
                      {item.note && <p className="mt-1 text-sm text-slate-500">{item.note}</p>}
                      <p className="mt-2 text-xs text-slate-400">{new Date(item.createdAt).toLocaleString("id-ID")}</p>
                    </div>
                  </div>
                )) : <p className="py-5 text-sm text-slate-400">Belum ada pembaruan lokasi paket.</p>}
            </div>

            {o.status === "DELIVERED" && (
              <div className="mt-4 border-t border-emerald-200 pt-5">
                <div className="rounded-xl bg-emerald-50 p-4">
                  <h3 className="font-bold text-emerald-800">
                    <CheckCircle className="mr-2 inline" size={18} /> Paket sudah sampai!
                  </h3>
                  <p className="mt-2 text-sm text-emerald-700">
                    Jika barang sudah kamu terima dengan baik, tekan tombol di bawah untuk menyelesaikan pesanan.
                  </p>
                  <button onClick={finishOrder} disabled={finishing} className="btn-primary mt-4 w-full justify-center disabled:opacity-50">
                    <CheckCircle size={17} />
                    {finishing ? "Menyelesaikan Pesanan..." : "Pesanan Selesai"}
                  </button>
                </div>
              </div>
            )}

            {o.status === "COMPLETED" && (
              <div className="mt-4 border-t pt-5">
                <div className="rounded-xl bg-emerald-50 p-4">
                  <h3 className="font-bold text-emerald-800">
                    <CheckCircle className="mr-2 inline" /> Pesanan berhasil diselesaikan!
                  </h3>
                  <p className="mt-2 text-sm text-emerald-700">
                    Pesanan ini sudah masuk ke halaman Pesanan Selesai. Kamu bisa memberikan rating dari halaman tersebut.
                  </p>
                  <Link to="/pesanan-selesai" className="btn-primary mt-4 inline-flex w-full justify-center">
                    Ke Pesanan Selesai
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h3 className="font-bold">Rincian Produk</h3>
            {(o.items || []).map((item) => (
              <div className="mt-4 flex justify-between gap-3 text-sm" key={item.id}>
                <span>{item.name} × {item.quantity}</span>
                <b>{money(item.price * item.quantity)}</b>
              </div>
            ))}
          </div>

          <div className="card p-5">
            <h3 className="font-bold">Alamat Pengiriman</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {o.address?.recipient} · {o.address?.phone}<br />
              {o.address?.addressLine}, {o.address?.city}
            </p>
          </div>

          <Link to="/pesanan-selesai" className="btn-primary flex w-full justify-center">
            <CheckCircle size={17} /> Ke Pesanan Selesai
          </Link>
        </section>

        <aside className="card h-fit p-5">
          <h3 className="font-bold">Ringkasan Pesanan</h3>
          <div className="mt-4 flex justify-between text-sm"><span>Subtotal</span><b>{money(o.subtotal)}</b></div>
          <div className="mt-2 flex justify-between text-sm"><span>Ongkir</span><b>{money(o.shippingCost)}</b></div>
          <div className="my-4 border-t" />
          <div className="flex justify-between"><b>Total</b><b className="text-brand-700">{money(o.total)}</b></div>
          <div className="mt-4 rounded-xl bg-brand-50 p-3 text-sm">
            Status pembayaran: <b>{o.paymentStatus}</b>
          </div>
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
            Metode pembayaran: <b>{paymentLabel[o.paymentMethod] || o.paymentMethod}</b>
          </div>
          <Link to="/pesanan-selesai" className="btn-primary mt-4 w-full">
            Ke Pesanan Selesai
          </Link>
        </aside>
      </div>
    </main>
  );
}

/* =========================
   FORM RATING + BUKTI TERKIRIM
========================= */

function ReviewForm({ order, onDone, onRatingSaved }) {
  const { user, notify } = useStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [productId, setProductId] = useState(order.items?.[0]?.productId || "");
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    setProductId(order.items?.[0]?.productId || "");
  }, [order.id]);

  const submit = async () => {
    if (!productId) return notify("Pilih produk terlebih dahulu.");

    const selectedProduct = (order.items || []).find((item) => item.productId === productId);
    if (!selectedProduct) return notify("Produk tidak ditemukan.");

    try {
      setLoading(true);

      await api("/reviews", {
        method: "POST",
        body: JSON.stringify({ productId, rating, comment })
      });

      const newRating = {
        id: `${order.id}-${productId}`,
        orderId: order.id,
        orderNumber: order.orderNumber,
        productId,
        productName: selectedProduct.name,
        userName: user?.name || "Pembeli",
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString()
      };

      const oldHistory = getRatingHistory();
      const updatedHistory = [
        newRating,
        ...oldHistory.filter((item) => item.productId !== productId)
      ];

      localStorage.setItem(RATING_KEY, JSON.stringify(updatedHistory));
      setReceipt(newRating);
      setComment("");
      if (onRatingSaved) onRatingSaved();
      if (onDone) await onDone();
      notify("Rating berhasil dikirim!");
    } catch (error) {
      notify(error.message || "Gagal mengirim rating.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {receipt && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200">
          <div className="bg-emerald-600 p-5 text-white">
            <div className="flex items-center gap-3">
              <CheckCircle size={34} />
              <div>
                <h3 className="text-lg font-extrabold">Rating Berhasil Terkirim!</h3>
                <p className="text-sm text-emerald-50">Terima kasih sudah memberikan penilaian.</p>
              </div>
            </div>
          </div>
          <div className="space-y-3 bg-white p-5">
            <div className="text-center">
              <p className="text-xs font-bold tracking-wider text-slate-400">BUKTI PENGIRIMAN RATING</p>
              <h3 className="mt-1 text-lg font-extrabold text-brand-900">KosMedan Kampus</h3>
              <span className="mt-2 inline-flex rounded-full bg-emerald-100 px-4 py-2 text-xs font-bold text-emerald-700">
                <CheckCircle size={14} className="mr-1 inline" /> BERHASIL TERKIRIM
              </span>
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between gap-3"><span className="text-slate-500">Nama pembeli</span><b>{receipt.userName}</b></div>
              <div className="mt-3 flex justify-between gap-3"><span className="text-slate-500">Nomor pesanan</span><b>{receipt.orderNumber}</b></div>
              <div className="mt-3 flex justify-between gap-3"><span className="text-slate-500">Produk</span><b className="text-right">{receipt.productName}</b></div>
              <div className="mt-3 flex justify-between gap-3"><span className="text-slate-500">Tanggal</span><b>{new Date(receipt.createdAt).toLocaleString("id-ID")}</b></div>
              <div className="mt-3 border-t pt-3">
                <p className="text-slate-500">Penilaian</p>
                <div className="mt-1 text-2xl text-amber-400">
                  {"★".repeat(receipt.rating)}
                  <span className="ml-2 text-sm text-slate-500">{receipt.rating}/5</span>
                </div>
              </div>
              <div className="mt-3">
                <p className="text-slate-500">Ulasan</p>
                <p className="mt-1 font-medium">{receipt.comment || "Tidak ada komentar."}</p>
              </div>
            </div>
            <p className="text-center text-xs text-slate-400">
              Bukti ini tersimpan di Riwayat Rating pada browser ini.
            </p>
            <button type="button" onClick={() => setReceipt(null)} className="btn-outline w-full">
              Beri Rating Produk Lain
            </button>
          </div>
        </div>
      )}

      <div className="card border border-amber-100 p-5">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Star className="text-amber-400" /> Berikan Rating Produk
        </h3>
        <p className="mt-1 text-sm text-slate-500">Bagikan pengalaman belanjamu.</p>

        <label className="mt-4 block text-sm font-semibold">
          Pilih produk
          <select className="input mt-2 w-full" value={productId} onChange={(e) => setProductId(e.target.value)}>
            {(order.items || []).map((item) => (
              <option key={item.id} value={item.productId}>{item.name}</option>
            ))}
          </select>
        </label>

        <p className="mt-5 text-sm font-semibold">Penilaian kamu</p>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((number) => (
            <button
              type="button"
              key={number}
              onClick={() => setRating(number)}
              className={`text-3xl ${number <= rating ? "text-amber-400" : "text-slate-200"}`}
            >
              ★
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">{rating} dari 5 bintang</p>

        <textarea
          className="input mt-4 w-full"
          rows="4"
          placeholder="Bagaimana kualitas produk yang kamu terima?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <button onClick={submit} disabled={loading} className="btn-primary mt-4 w-full disabled:opacity-50">
          {loading ? "Mengirim..." : "Kirim Rating dan Ulasan"}
        </button>
      </div>
    </div>
  );
}

/* =========================
   DASHBOARD ADMIN
========================= */

function Admin() {
  const { user, notify } = useStore();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState("orders");
  const [tracking, setTracking] = useState({});
  const [loadingId, setLoadingId] = useState("");

  const load = async () => {
    try {
      const data = await api("/admin/orders");
      setOrders(data);
    } catch (error) {
      notify(error.message);
    }
  };

  useEffect(() => {
    if (user?.role === "ADMIN") {
      load();
      api("/products").then(setProducts).catch(() => {});
    }
  }, [user]);

  const updateTracking = async (order, status) => {
    const form = tracking[order.id] || {};
    if (!form.location?.trim()) return notify("Isi lokasi paket terlebih dahulu.");

    try {
      setLoadingId(order.id);
      await api(`/admin/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          location: form.location,
          note: form.note || ""
        })
      });
      notify("Lokasi dan status paket berhasil diperbarui.");
      setTracking((old) => ({ ...old, [order.id]: { location: "", note: "" } }));
      await load();
    } catch (error) {
      notify(error.message);
    } finally {
      setLoadingId("");
    }
  };

  return (
    <main className="container-page py-10">
      <SectionTitle eyebrow="PANEL ADMIN" title="Dashboard Pengelolaan" desc="Kelola pesanan dan lokasi pengiriman pelanggan." />

      <div className="mt-6 flex flex-wrap gap-2">
        <button onClick={() => setTab("orders")} className={tab === "orders" ? "btn-primary" : "btn-outline"}>
          Pesanan ({orders.length})
        </button>
        <button onClick={() => setTab("products")} className={tab === "products" ? "btn-primary" : "btn-outline"}>
          Produk ({products.length})
        </button>
      </div>

      {tab === "orders" ? (
        <div className="mt-5 space-y-5">
          {orders.map((order) => {
            const form = tracking[order.id] || { location: "", note: "" };
            let nextStatus = null;

            if (order.status === "PAID") nextStatus = "PROCESSING";
            else if (order.status === "WAITING_PAYMENT" && order.paymentMethod === "COD") nextStatus = "PROCESSING";
            else if (order.status === "PROCESSING") nextStatus = "SHIPPED";
            else if (order.status === "SHIPPED") nextStatus = "DELIVERED";

            const nextLabel = {
              PROCESSING: "Mulai proses pengemasan",
              SHIPPED: "Kirim paket",
              DELIVERED: "Tandai paket sudah sampai"
            };

            return (
              <div className="card p-5" key={order.id}>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <b>{order.orderNumber}</b>
                    <p className="mt-1 text-sm text-slate-500">{order.user?.name} · {order.user?.email}</p>
                    <p className="mt-1 text-xs text-slate-500">{order.address?.addressLine}, {order.address?.city}</p>
                  </div>
                  <b className="text-brand-700">{money(order.total)}</b>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-brand-50 px-3 py-2 text-brand-700">
                    {statusLabel[order.status] || order.status}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-2">Pembayaran: {order.paymentStatus}</span>
                </div>

                {order.paymentProofUrl && (
                  <a className="mt-3 inline-block text-sm text-brand-700 underline" href={order.paymentProofUrl} target="_blank" rel="noreferrer">
                    Lihat bukti pembayaran
                  </a>
                )}

                {order.paymentStatus === "PENDING_VERIFICATION" && (
                  <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
                    Bukti transfer telah diunggah. Pelanggan perlu menekan tombol konfirmasi pembayaran simulasi pada halaman pesanan.
                  </p>
                )}

                {nextStatus && (
                  <div className="mt-5 rounded-xl border border-brand-100 p-4">
                    <h3 className="font-bold">📍 Perbarui Lokasi Paket</h3>
                    <p className="mt-1 text-xs text-slate-500">Isi lokasi terbaru sebelum memperbarui status.</p>
                    <label className="mt-3 block text-sm font-semibold">
                      Lokasi paket
                      <input
                        className="input mt-2 w-full"
                        placeholder="Contoh: Medan, Sumatera Utara"
                        value={form.location}
                        onChange={(e) => setTracking((old) => ({
                          ...old,
                          [order.id]: { ...form, location: e.target.value }
                        }))}
                      />
                    </label>
                    <label className="mt-3 block text-sm font-semibold">
                      Keterangan
                      <textarea
                        className="input mt-2 w-full"
                        rows="2"
                        placeholder="Contoh: Paket sedang dibawa kurir."
                        value={form.note}
                        onChange={(e) => setTracking((old) => ({
                          ...old,
                          [order.id]: { ...form, note: e.target.value }
                        }))}
                      />
                    </label>
                    <button
                      disabled={loadingId === order.id}
                      onClick={() => updateTracking(order, nextStatus)}
                      className="btn-primary mt-4 w-full"
                    >
                      {loadingId === order.id ? "Menyimpan..." : nextLabel[nextStatus]}
                    </button>
                  </div>
                )}

                {order.status === "DELIVERED" && (
                  <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                    Paket sudah ditandai sampai. Menunggu pembeli mengonfirmasi penerimaan.
                  </p>
                )}
                {order.status === "COMPLETED" && (
                  <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                    Pesanan telah selesai.
                  </p>
                )}

                <div className="mt-4 border-t pt-4">
                  <b className="text-sm">Riwayat pelacakan</b>
                  {(order.trackingUpdates || []).map((item) => (
                    <div className="mt-3 border-l-2 border-brand-300 pl-3" key={item.id}>
                      <p className="text-sm font-semibold">{statusLabel[item.status] || item.status}</p>
                      <p className="text-sm text-brand-700">📍 {item.location}</p>
                      {item.note && <p className="text-xs text-slate-500">{item.note}</p>}
                      <p className="text-xs text-slate-400">{new Date(item.createdAt).toLocaleString("id-ID")}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          {!orders.length && <div className="card p-8 text-center text-slate-400">Belum ada pesanan masuk.</div>}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>
      )}
    </main>
  );
}

/* =========================
   CHAT TOKO
========================= */

function Chat() {
  const { user, notify } = useStore();
  const [convos, setConvos] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [active, setActive] = useState(null);
  const [sending, setSending] = useState(false);

  const load = async () => {
    try {
      const data = await api("/chat");
      setConvos(data);
      if (!active && user?.role !== "ADMIN" && data.length) {
        setActive(data[0].id);
      }
    } catch (error) {
      notify(error.message);
    }
  };

  useEffect(() => {
    if (user) load();
  }, [user]);

  const send = async () => {
    if (!messageText.trim()) return;

    try {
      setSending(true);
      if (user.role === "ADMIN" && active) {
        await api(`/chat/${active}/reply`, {
          method: "POST",
          body: JSON.stringify({ content: messageText })
        });
      } else {
        const result = await api("/chat", {
          method: "POST",
          body: JSON.stringify({
            content: messageText,
            ...(active ? { conversationId: active } : {})
          })
        });
        if (result.conversationId) setActive(result.conversationId);
      }
      setMessageText("");
      await load();
    } catch (error) {
      notify(error.message);
    } finally {
      setSending(false);
    }
  };

  const current = convos.find((c) => c.id === active);

  return (
    <main className="container-page py-10">
      <SectionTitle eyebrow="PUSAT BANTUAN" title="Chat dengan Toko" />
      <div className="card mt-7 grid min-h-[420px] overflow-hidden md:grid-cols-[280px_1fr]">
        <aside className="border-r p-4">
          <b className="text-sm">Percakapan</b>
          {convos.map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c.id)}
              className={`mt-3 block w-full rounded-xl p-3 text-left text-sm ${active === c.id ? "bg-brand-50" : "bg-slate-50"}`}
            >
              <b>{c.user?.name || "Bantuan KosMedan"}</b>
              <div className="truncate text-xs text-slate-400">
                {c.messages?.at(-1)?.content || "Belum ada pesan"}
              </div>
            </button>
          ))}
        </aside>

        <section className="flex flex-col p-4">
          <div className="flex-1 space-y-3">
            {(current?.messages || []).map((m) => (
              <div
                key={m.id}
                className={`max-w-[80%] rounded-xl p-3 text-sm ${
                  m.sender === (user.role === "ADMIN" ? "ADMIN" : "USER")
                    ? "ml-auto bg-brand-600 text-white"
                    : "bg-slate-100"
                }`}
              >
                {m.content}
              </div>
            ))}
            {!active && (
              <p className="mt-10 text-center text-sm text-slate-400">
                Mulai percakapan dengan admin KosMedan Kampus.
              </p>
            )}
          </div>
          <div className="mt-5 flex gap-2">
            <input
              className="input flex-1"
              placeholder="Tulis pesan..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button onClick={send} disabled={sending} className="btn-primary disabled:opacity-50">
              {sending ? "Mengirim..." : "Kirim"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

export default App;
