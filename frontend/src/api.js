const BASE=import.meta.env.VITE_API_URL||"http://localhost:4000/api";
export const token=()=>localStorage.getItem("kmk_token");
export async function api(path,options={}){
 const headers={...(options.body instanceof FormData?{}:{"Content-Type":"application/json"}),...(token()?{Authorization:`Bearer ${token()}`}:{}) ,...options.headers};
 const res=await fetch(`${BASE}${path}`,{...options,headers});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(data.message||"Permintaan gagal.");
 return data;
}
export const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n||0);
