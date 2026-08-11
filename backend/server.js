require("dotenv").config();
const express=require("express"),cors=require("cors"),path=require("path"),fs=require("fs"),bcrypt=require("bcryptjs"),jwt=require("jsonwebtoken"),multer=require("multer"),db=require("./db");
const app=express(),PORT=process.env.PORT||5000,uploadDir=path.join(__dirname,"uploads");
fs.mkdirSync(uploadDir,{recursive:true});
app.use(cors());app.use(express.json());app.use(express.urlencoded({extended:true}));
function auth(req,res,next){try{const t=(req.headers.authorization||"").replace("Bearer ","");req.user=jwt.verify(t,process.env.JWT_SECRET||"dev");next()}catch(e){res.status(401).json({message:"Login required"})}}
function allow(...roles){return(req,res,next)=>roles.includes(req.user.role)?next():res.status(403).json({message:"Access denied"})}
const storage=multer.diskStorage({destination:uploadDir,filename:(r,f,cb)=>cb(null,Date.now()+"-"+f.originalname.replace(/[^a-zA-Z0-9._-]/g,"_"))});
const upload=multer({storage,limits:{fileSize:5*1024*1024}});
app.use("/api/auth",require("./auth"));
app.get("/",(q,s)=>s.send("HRMS Backend Running"));
app.get("/api/test",async(q,s)=>{try{await db.promise().query("SELECT 1");s.json({success:true,message:"API and MySQL working"})}catch(e){s.status(500).json({message:e.message})}});
app.get("/api/employees",auth,async(req,res)=>{try{let r;if(req.user.role==="employee")[r]=await db.promise().query("SELECT * FROM employees WHERE id=?",[req.user.employee_id]);else [r]=await db.promise().query("SELECT * FROM employees ORDER BY id DESC");res.json(r)}catch(e){res.status(500).json({message:e.message})}});
app.get("/api/employees/:id",auth,async(req,res)=>{try{let id=+req.params.id;if(req.user.role==="employee"&&req.user.employee_id!==id)return res.status(403).json({message:"Access denied"});const [e]=await db.promise().query("SELECT * FROM employees WHERE id=?",[id]);const [d]=await db.promise().query("SELECT * FROM documents WHERE employee_id=? ORDER BY id DESC",[id]);res.json({employee:e[0],documents:d})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/employees",auth,allow("admin","hr"),async(req,res)=>{
 const c=await db.promise().getConnection();try{const x=req.body;if(!x.full_name||!x.email)return res.status(400).json({message:"Name and email required"});await c.beginTransaction();
 const code="EMP"+Date.now().toString().slice(-8);const [r]=await c.query(`INSERT INTO employees(employee_code,full_name,email,phone,dob,gender,address,designation,department,joining_date,bank_name,account_number,ifsc,pf_number,status,created_by) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,[code,x.full_name,x.email,x.phone||null,x.dob||null,x.gender||null,x.address||null,x.designation||null,x.department||null,x.joining_date||null,x.bank_name||null,x.account_number||null,x.ifsc||null,x.pf_number||null,"documents_pending",req.user.id]);
 const h=await bcrypt.hash("Welcome@123",10);await c.query("INSERT INTO users(name,email,password_hash,role,employee_id) VALUES(?,?,?,'employee',?)",[x.full_name,x.email,h,r.insertId]);await c.commit();res.json({message:"Employee created",employee_id:r.insertId,employee_code:code,password:"Welcome@123"})}catch(e){await c.rollback();res.status(500).json({message:e.message})}finally{c.release()}
});
app.post("/api/documents/upload",auth,upload.single("document"),async(req,res)=>{try{let id=+req.body.employee_id;if(req.user.role==="employee"&&req.user.employee_id!==id)return res.status(403).json({message:"Access denied"});if(!req.file)return res.status(400).json({message:"Select a file"});await db.promise().query("INSERT INTO documents(employee_id,document_type,original_name,stored_name) VALUES(?,?,?,?)",[id,req.body.document_type,req.file.originalname,req.file.filename]);await db.promise().query("UPDATE employees SET status='verification_pending' WHERE id=?",[id]);res.json({message:"Document uploaded"})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/documents/:id/verify",auth,allow("admin","hr"),async(req,res)=>{try{const action=req.body.action;const [d]=await db.promise().query("SELECT employee_id FROM documents WHERE id=?",[req.params.id]);if(!d.length)return res.status(404).json({message:"Document not found"});await db.promise().query("UPDATE documents SET status=?,rejection_reason=?,verified_by=?,verified_at=NOW() WHERE id=?",[action,action==="rejected"?req.body.reason:null,req.user.id,req.params.id]);const [all]=await db.promise().query("SELECT status FROM documents WHERE employee_id=?",[d[0].employee_id]);let status=all.some(x=>x.status==="rejected")?"rejected":all.length&&all.every(x=>x.status==="verified")?"approval_pending":"verification_pending";await db.promise().query("UPDATE employees SET status=? WHERE id=?",[status,d[0].employee_id]);res.json({message:"Document "+action})}catch(e){res.status(500).json({message:e.message})}});
app.post("/api/employees/:id/decision",auth,allow("admin","hr"),async(req,res)=>{try{let id=+req.params.id;if(req.body.action==="approved"){const [d]=await db.promise().query("SELECT status FROM documents WHERE employee_id=?",[id]);if(!d.length||d.some(x=>x.status!=="verified"))return res.status(400).json({message:"Verify all documents first"})}const status=req.body.action==="approved"?"approved":"rejected";await db.promise().query("UPDATE employees SET status=?,rejection_reason=? WHERE id=?",[status,req.body.remarks||null,id]);await db.promise().query("INSERT INTO approvals(employee_id,action,remarks,acted_by) VALUES(?,?,?,?)",[id,req.body.action,req.body.remarks||null,req.user.id]);res.json({message:"Employee "+status})}catch(e){res.status(500).json({message:e.message})}});
// DELETE EMPLOYEE - ADMIN ONLY
app.delete("/api/employees/:id", auth, allow("admin"), async (req, res) => {
    const connection = await db.promise().getConnection();

    try {
        const employeeId = Number(req.params.id);

        if (!employeeId) {
            return res.status(400).json({
                message: "Invalid employee ID"
            });
        }

        await connection.beginTransaction();

        // Get employee information first
        const [employees] = await connection.query(
            "SELECT * FROM employees WHERE id = ?",
            [employeeId]
        );

        if (!employees.length) {
            await connection.rollback();

            return res.status(404).json({
                message: "Employee not found"
            });
        }

        // Delete employee login
        await connection.query(
            "DELETE FROM users WHERE employee_id = ?",
            [employeeId]
        );

        // Documents and approvals are automatically deleted
        // because of ON DELETE CASCADE.

        // Delete employee
        await connection.query(
            "DELETE FROM employees WHERE id = ?",
            [employeeId]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "Employee and all related data deleted successfully"
        });

    } catch (error) {

        await connection.rollback();

        console.error("Delete employee error:", error);

        res.status(500).json({
            message: "Unable to delete employee"
        });

    } finally {
        connection.release();
    }
});
app.listen(PORT,()=>{console.log("================================");console.log("HRMS SERVER: http://localhost:"+PORT);console.log("================================");db.getConnection((e,c)=>{if(e)console.log("❌ MySQL:",e.message);else{console.log("✅ MySQL Connected");c.release()}})});