const mongoose=require('mongoose');
const bcrypt=require('bcryptjs');
const User=require('../models/User');

const ensureAdminAccount=async()=>{
    const {ADMIN_EMAIL,ADMIN_PASSWORD,ADMIN_NAME='Administrator'}=process.env;
    if(!ADMIN_EMAIL || !ADMIN_PASSWORD){
        console.warn('Admin account not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD.');
        return;
    }
    const email=ADMIN_EMAIL.trim().toLowerCase();
    let admin=await User.findOne({email});
    if(!admin){
        admin=await User.create({
            name:ADMIN_NAME.trim(),
            email,
            password:await bcrypt.hash(ADMIN_PASSWORD,10),
            role:'admin'
        });
    }else if(admin.role!=='admin'){
        admin.role='admin';
        await admin.save();
    }
    await User.updateMany({ _id: { $ne: admin._id }, role: 'admin' }, { $set: { role: 'user' } });
    console.log('Configured admin account is ready.');
};

const connectDb=async()=>{
    try{
await mongoose.connect(process.env.MONGO_URL)
console.log("Database connected successfully");
await ensureAdminAccount();


    }catch(err){
console.log("Error connecting to database",err);
    }
}


module.exports=connectDb;
