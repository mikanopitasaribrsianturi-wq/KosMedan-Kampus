import {Router} from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {prisma} from "../lib/prisma.js";
const router=Router();
const sign=u=>jwt.sign({id:u.id,name:u.name,email:u.email,role:u.role},process.env.JWT_SECRET,{expiresIn:"7d"});
router.post("/register",async(req,res,next)=>{try{
 const {name,email,password,phone}=req.body;
 if(!name||!email||!password||password.length<8) return res.status(400).json({message:"Nama, email, dan password minimal 8 karakter wajib diisi."});
 const exists=await prisma.user.findUnique({where:{email}});
 if(exists)return res.status(409).json({message:"Email sudah terdaftar."});
 const user=await prisma.user.create({data:{name,email,passwordHash:await bcrypt.hash(password,10),phone}});
 res.status(201).json({token:sign(user),user:{id:user.id,name:user.name,email:user.email,role:user.role}});
}catch(e){next(e)}});
router.post("/login",async(req,res,next)=>{try{
 const {email,password}=req.body; const user=await prisma.user.findUnique({where:{email}});
 if(!user||!await bcrypt.compare(password||"",user.passwordHash))return res.status(401).json({message:"Email atau password salah."});
 res.json({token:sign(user),user:{id:user.id,name:user.name,email:user.email,role:user.role}});
}catch(e){next(e)}});
export default router;
