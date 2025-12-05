// Simple demo backend with file-based JSON DB (NOT for production).
const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');

const DB_FILE = path.join(__dirname,'db.json');
function readDB(){ try{ return JSON.parse(fs.readFileSync(DB_FILE)); }catch(e){ return {users:[],games:[],requests:[]}; } }
function writeDB(db){ fs.writeFileSync(DB_FILE, JSON.stringify(db,null,2)); }

const app = express();
app.use(bodyParser.json());
app.use(express.static('public')); // serve index.html from public if deployed together

// init sample games
let db = readDB();
if(!db.games || db.games.length===0){
  db.games = [
    {id:'g1',name:'Gold Rush',img:'https://picsum.photos/seed/g1/400/300'},
    {id:'g2',name:'Bonus Hunter',img:'https://picsum.photos/seed/g2/400/300'},
    {id:'g3',name:'Neko Fortune',img:'https://picsum.photos/seed/g3/400/300'}
  ];
  writeDB(db);
}

// helper auth simple token
function findUserByToken(token){
  if(!token) return null;
  const db = readDB();
  return db.users.find(u=>u.token===token);
}

// endpoints
app.get('/api/games',(req,res)=>{
  const db = readDB();
  res.json({ok:true,games:db.games});
});

app.post('/api/register',(req,res)=>{
  const {name,phone} = req.body;
  if(!phone) return res.json({ok:false,msg:'phone required'});
  const db = readDB();
  let user = db.users.find(u=>u.phone===phone);
  if(!user){
    user = {id:uuidv4(),name:name||('User'+phone.slice(-4)),phone,token:uuidv4(),balance:100,requests:[],rounds:[]};
    db.users.push(user);
    writeDB(db);
  }
  return res.json({ok:true,token:user.token,balance:user.balance});
});

app.get('/api/me',(req,res)=>{
  const token = req.headers['x-token'];
  const user = findUserByToken(token);
  if(!user) return res.json({ok:false});
  return res.json({ok:true,token:user.token,balance:user.balance});
});

app.post('/api/play',(req,res)=>{
  const token = req.headers['x-token'];
  const user = findUserByToken(token);
  if(!user) return res.json({ok:false,msg:'login'});
  const {game_id,bet} = req.body;
  const b = Number(bet)||10;
  if(user.balance < b) return res.json({ok:false,msg:'insufficient'});
  const r = Math.random()*100;
  let mult = 0;
  if(r<60) mult = 0; else if(r<95) mult = 1.5; else mult = 10;
  const win = +(b*mult).toFixed(2);
  user.balance = +(user.balance - b + win).toFixed(2);
  user.rounds = user.rounds || [];
  user.rounds.push({time:Date.now(),game_id,bet:b,win,mult});
  const db = readDB();
  const idx = db.users.findIndex(u=>u.id===user.id);
  db.users[idx]=user;
  writeDB(db);
  const msg = mult===0 ? `Lost ₹${b}` : `Won ₹${(win-b).toFixed(2)} (Return ₹${win})`;
  res.json({ok:true,balance:user.balance,message:msg});
});

app.post('/api/withdraw',(req,res)=>{
  const token = req.headers['x-token'];
  const user = findUserByToken(token);
  if(!user) return res.json({ok:false,msg:'login'});
  const {upi,amount} = req.body;
  const amt = Number(amount)||0;
  if(amt<=0) return res.json({ok:false,msg:'invalid amount'});
  if(user.balance < amt) return res.json({ok:false,msg:'insufficient'});
  user.balance = +(user.balance - amt).toFixed(2);
  const reqObj = {id:uuidv4(),userId:user.id,upi,amount:amt,status:'pending',time:Date.now()};
  const db = readDB();
  db.requests = db.requests || [];
  db.requests.push(reqObj);
  const idx = db.users.findIndex(u=>u.id===user.id);
  db.users[idx]=user;
  writeDB(db);
  res.json({ok:true,balance:user.balance});
});

app.get('/api/requests',(req,res)=>{
  const token = req.headers['x-token'];
  const user = findUserByToken(token);
  if(!user) return res.json({ok:false,msg:'login'});
  const db = readDB();
  const requests = db.requests.filter(r=>r.userId===user.id);
  res.json({ok:true,requests});
});

// simple admin approve endpoint (no auth) - in real app protect it
app.post('/api/admin/approve',(req,res)=>{
  const {requestId} = req.body;
  const db = readDB();
  const rIdx = db.requests.findIndex(r=>r.id===requestId);
  if(rIdx===-1) return res.json({ok:false,msg:'not found'});
  db.requests[rIdx].status = 'approved';
  writeDB(db);
  res.json({ok:true});
});

// serve frontend if placed in public/
app.use('/', express.static(path.join(__dirname,'public')));

const PORT = process.env.PORT||3000;
app.listen(PORT, ()=>console.log('Server listening on',PORT));
