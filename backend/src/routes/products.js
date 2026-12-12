import {Router} from "express";
import {prisma} from "../lib/prisma.js";
const router=Router();
router.get("/categories",async(req,res,next)=>{try{res.json(await prisma.category.findMany({orderBy:{name:"asc"}}))}catch(e){next(e)}});
router.get("/",async(req,res,next)=>{try{
 const {q,category,sort="newest"}=req.query;
 const where={isActive:true,...(category?{category:{slug:category}}:{}),...(q?{OR:[{name:{contains:q,mode:"insensitive"}},{description:{contains:q,mode:"insensitive"}}]}:{})};
 const orderBy=sort==="price-low"?{price:"asc"}:sort==="price-high"?{price:"desc"}:{createdAt:"desc"};
 res.json(await prisma.product.findMany({where,orderBy,include:{category:true}}));
}catch(e){next(e)}});
router.get("/:id",async(req,res,next)=>{try{
 const p=await prisma.product.findFirst({where:{OR:[{id:req.params.id},{slug:req.params.id}],isActive:true},include:{category:true,reviews:{include:{user:{select:{name:true}}},orderBy:{createdAt:"desc"}}}});
 if(!p)return res.status(404).json({message:"Produk tidak ditemukan."});res.json(p);
}catch(e){next(e)}});
export default router;
