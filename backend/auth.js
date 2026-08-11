const router=require("express").Router(),bcrypt=require("bcryptjs"),jwt=require("jsonwebtoken"),db=require("./db");
router.post("/login",async(req,res)=>{
 try{
  const {email,password}=req.body;
  const [r]=await db.promise().query("SELECT * FROM users WHERE email=?",[email]);
  if(!r.length)return res.status(401).json({message:"Invalid email or password"});
  const u=r[0];if(!await bcrypt.compare(password,u.password_hash))return res.status(401).json({message:"Invalid email or password"});
  const token=jwt.sign({id:u.id,name:u.name,email:u.email,role:u.role,employee_id:u.employee_id},process.env.JWT_SECRET||"dev",{expiresIn:"8h"});
  res.json({token,user:{id:u.id,name:u.name,email:u.email,role:u.role,employee_id:u.employee_id}});
 }catch(e){console.error(e);res.status(500).json({message:e.message})}
});
module.exports=router;