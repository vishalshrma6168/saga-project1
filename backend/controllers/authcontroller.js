const User=require("../models/User");
const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");

const dotenv=require("dotenv");
dotenv.config();




// generate jwt
const generateToken=(userId)=>{
    return jwt.sign(
        {id:userId},
        process.env.JWT_SECRET,
        {expiresIn:"1d"}
    )
}

// register user

exports.registerUser=async(req,res)=>{
try{
const {name,email,password}=req.body;
if(!name ||!email ||!password){
    return res.status(400).json({
        message:"all fields are required"
    })
}
if(password.length<6){
     return res.status(400).json({
        message:"password must be at least 6 char"
    })
}
const existingUser=await User.findOne({
    email:email.trim().toLowerCase()
})

if(existingUser){
     return res.status(400).json({
        message:"email already registered"
    })
}

const hashPassword=await bcrypt.hash(password,10)

const user=await User.create({
    name,
    email,
    password:hashPassword
})


res.status(201).json({
    message:"registration sucessful",
    token:generateToken(user._id),
    user:{
        id:user._id,
        name:user.name,
        email:user.email,
        role:user.role
    }

})



}catch(err){
res.status(500).json({
    message:err.message
})
}




}

// login user

exports.loginUser=async(req,res)=>{
    try{
const {email,password}=req.body;
if(typeof email!=="string" || typeof password!=="string" || !email.trim() || !password){
    return res.status(400).json({
        message:"email and password required"
    })
}

const user=await User.findOne({
    email:email.trim().toLowerCase()
})

if (!user){
     return res.status(401).json({
        message:"invalid email or password"
    })
}
const isMatch=await bcrypt.compare(password,user.password)

if(!isMatch){
     return res.status(401).json({
        message:"invalid email or password"
    })
}
res.status(200).json({
    message:"login successfull",
    token:generateToken(user._id),
    user:{
        id:user._id,
        name:user.name,
        email:user.email,
        role:user.role
    }
})
    }catch(err){
res.status(500).json({
    message:err.message
})
    }
}
