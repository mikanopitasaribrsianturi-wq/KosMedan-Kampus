
const BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");

export const token = () => {
  return localStorage.getItem("kmk_token");
};

export async function api(path, options = {}) {
  try {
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

    const res = await fetch(endpoint, {
      ...options,
      headers,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(
        data.message || `Permintaan gagal (${res.status}).`
      );
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server. Periksa alamat backend API."
      );
    }

    throw error;
  }
}

export const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n || 0);
