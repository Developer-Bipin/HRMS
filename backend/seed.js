require("dotenv").config();
const bcrypt=require("bcryptjs"),db=require("./db");
(async()=>{
 try{
  const a=await bcrypt.hash("Admin@123",10),h=await bcrypt.hash("HR@123",10);
  await db.promise().query("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin') ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash),role='admin'",["System Admin","admin@example.com",a]);
  await db.promise().query("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'hr') ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash),role='hr'",["HR Manager","hr@example.com",h]);
  console.log("Admin: admin@example.com / Admin@123");
  console.log("HR: hr@example.com / HR@123");
  console.log("Seed completed.");
 }catch(e){console.error("Seed error:",e.message)}finally{db.end()}
})();