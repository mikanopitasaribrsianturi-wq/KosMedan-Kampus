
const BASE = "https://kos-medan-kampus.vercel.app/api";

export const token = () => {
  return localStorage.getItem("kmk_token");
};

export async function api(path, options = {}) {
  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),

    ...(token()
      ? { Authorization: `Bearer ${token()}` }
      : {}),

    ...options.headers,
  };

  const endpoint = `${BASE}${path.startsWith("/") ? path : `/${path}`}`;

  let res;

  try {
    res = await fetch(endpoint, {
      ...options,
      headers,
    });
  } catch (error) {
    console.error("API CONNECTION ERROR:", endpoint, error);
    throw new Error(
      "Koneksi ke server gagal. Periksa koneksi atau pengaturan CORS backend."
    );
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.message || `Permintaan gagal (${res.status}).`
    );
  }

  return data;
}

export const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
