import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();
async function main() {
  const adminPass = await bcrypt.hash("Admin123!", 10);
  const userPass = await bcrypt.hash("User123!", 10);
  await prisma.user.upsert({where:{email:"admin@kosmedan.test"},update:{},create:{name:"Admin KosMedan",email:"admin@kosmedan.test",passwordHash:adminPass,role:"ADMIN"}});
  await prisma.user.upsert({where:{email:"mahasiswa@kosmedan.test"},update:{},create:{name:"Mahasiswa Demo",email:"mahasiswa@kosmedan.test",passwordHash:userPass}});
  const data = [
    ["Perabot Kamar","perabot-kamar"],["Elektronik","elektronik"],["Perlengkapan Belajar","perlengkapan-belajar"],["Kebutuhan Harian","kebutuhan-harian"]
  ];
  for (const [name,slug] of data) await prisma.category.upsert({where:{slug},update:{},create:{name,slug}});
  const categories = await prisma.category.findMany();
  const products = [
    ["Rak Buku Minimalis 4 Tingkat","rak-buku-minimalis-4-tingkat",85000,12,"Perabot Kamar","Rak buku praktis untuk menyimpan buku dan perlengkapan anak kos.","https://images.unsplash.com/photo-1594620302200-9a762244a156?w=800"],
    ["Lampu Belajar LED Adjustable","lampu-belajar-led-adjustable",45000,20,"Elektronik","Lampu belajar hemat energi dengan posisi yang dapat diatur.","https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800"],
    ["Set Handuk Microfiber Lembut","set-handuk-microfiber",39000,18,"Kebutuhan Harian","Handuk lembut dan cepat menyerap air.","https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?w=800"],
    ["Meja Lipat Belajar Minimalis","meja-lipat-belajar-minimalis",65000,10,"Perlengkapan Belajar","Meja lipat ringkas untuk belajar di kamar kos.","https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800"],
    ["Organizer Meja Plastik Sekat","organizer-meja-plastik",24000,25,"Perlengkapan Belajar","Organizer untuk alat tulis dan barang kecil.","https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=800"],
    ["Bantal Kepala Dacron Premium","bantal-kepala-dacron",35000,15,"Perabot Kamar","Bantal nyaman untuk istirahat.","https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800"],
    ["Kipas Angin Mini USB","kipas-angin-mini-usb",55000,14,"Elektronik","Kipas mini untuk meja belajar atau kamar.","https://images.unsplash.com/photo-1581272481166-3c9c7b5d9b5f?w=800"],
    ["Stop Kontak 4 Lubang","stop-kontak-4-lubang",32000,30,"Elektronik","Stop kontak dengan empat lubang untuk kebutuhan kamar.","https://images.unsplash.com/photo-1558008258-3256797b43f3?w=800"]
  ];
  for (const [name,slug,price,stock,cat,description,imageUrl] of products) {
    const category = categories.find(c=>c.name===cat);
    await prisma.product.upsert({where:{slug},update:{},create:{name,slug,price,stock,description,imageUrl,categoryId:category.id}});
  }
}
main().then(()=>console.log("Seed berhasil")).catch(e=>{console.error(e);process.exit(1)}).finally(()=>prisma.$disconnect());
