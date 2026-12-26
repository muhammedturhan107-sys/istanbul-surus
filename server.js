const express=require("express");
const multer=require("multer");
const SftpClient=require("ssh2-sftp-client");
const fs=require("fs");
const path=require("path");
const net=require("net");
const app=express();
const upload=multer({dest:"/tmp/mami-sftp",limits:{files:100,fileSize:100*1024*1024}});
app.use(express.static("public"));
app.get("/health",(_,res)=>res.json({ok:true,app:"MAMI SFTP"}));
function validHost(host){
 if(!host||host.length>253||/[\\s\\/\\\\]/.test(host))return false;
 const h=host.toLowerCase();
 if(["localhost","127.0.0.1","::1","0.0.0.0"].includes(h)||h.endsWith(".local"))return false;
 if(net.isIP(h)===4){
  const a=h.split(".").map(Number);
  if(a[0]===10||a[0]===127||a[0]===0||a[0]===169&&a[1]===254||a[0]===172&&a[1]>=16&&a[1]<=31||a[0]===192&&a[1]===168)return false;
 }
 return true;
}
app.post("/api/copy",upload.array("files",100),async(req,res)=>{
 const files=req.files||[];
 const sftp=new SftpClient();
 try{
  if(!process.env.APP_ACCESS_KEY||req.get("x-app-key")!==process.env.APP_ACCESS_KEY)throw Error("Uygulama erişim anahtarı hatalı.");
  const {host,port,username,password,remoteDir,paths}=req.body;
  if(!validHost(host))throw Error("Geçerli bir genel IP veya alan adı gir.");
  if(!username||!password||!remoteDir||!remoteDir.startsWith("/"))throw Error("SFTP bilgileri eksik veya hedef yol geçersiz.");
  const names=JSON.parse(paths||"[]");
  if(names.length!==files.length)throw Error("Dosya listesi eşleşmiyor.");
  await sftp.connect({host,port:Number(port||22),username,password,readyTimeout:20000});
  const root=path.posix.normalize(remoteDir);
  if(root==="/"||root.includes("/../"))throw Error("Güvenli bir hedef klasör gir.");
  for(let i=0;i<files.length;i++){
   const rel=String(names[i]).replace(/\\/g,"/");
   if(!rel||rel.startsWith("/")||rel.split("/").some(p=>p===".."||p===""))throw Error("Geçersiz dosya yolu.");
   const dest=path.posix.join(root,rel);
   if(!dest.startsWith(root+"/"))throw Error("Hedef klasör dışına çıkılamaz.");
   const dir=path.posix.dirname(dest);
   const parts=dir.split("/").filter(Boolean);let current="";
   for(const part of parts){current+="/"+part;if(!await sftp.exists(current))await sftp.mkdir(current);}
   await sftp.put(files[i].path,dest);
  }
  res.json({ok:true,message:files.length+" dosya SFTP hedefine kopyalandı."});
 }catch(e){res.status(400).json({ok:false,message:e.message||"Aktarım başarısız."});}
 finally{try{await sftp.end();}catch{}for(const f of files){try{fs.unlinkSync(f.path)}catch{}}}
});
const port=process.env.PORT||3000;
app.listen(port,"0.0.0.0",()=>console.log("MAMI SFTP listening on "+port));
