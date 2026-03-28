const express = require("express");
const userModel = require("./models/user");
const postModel = require("./models/post");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const path = require("path");
const cookieParser = require("cookie-parser");
const app = express();
const upload = require("./config/multer");

app.set("view engine", "ejs");
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({extended:true}));
app.use(express.static(path.join(__dirname,"public")));

const islogedin = (req, res, next) => {
    const token = req.cookies.token;

    if (!token) {
        return res.send("bro you need to be logedin first!");
    }

    try {
        const data = jwt.verify(token, "chup");
        req.user = data; 
        next(); 
    } catch (err) {
        return res.status(401).send("Invalid or expired token bro!");
    }
};

app.get("/", (req,res)=>{
    res.render("index");
})
app.get("/upload", islogedin, (req,res)=>{
    res.render("upload");
})

app.post("/upload/pic",islogedin, upload.single("image"), async (req, res)=>
{
    const user = await userModel.findOne({email: req.user.email});
    user.profilepic = req.file.filename;
    await user.save();
    res.redirect("/profile");
})

app.post("/create", (req,res)=>
{
    let {name, username, email, password, age} = req.body;
    bcrypt.genSalt(10, (err,salt)=>{
        bcrypt.hash(password, salt , async (err,hash)=>{
            const user = await userModel.create({
            name,
            username,
            password:hash,
            email,
            age,
            })
            const token = jwt.sign({email:user.email , id: user._id} , "chup");
            res.cookie("token", token);
            res.redirect("/profile");
        })
    })
    
})
app.get("/login", (req,res)=>
{
    res.render("login");
})

app.post("/logedin" , async (req,res)=>{

    let {email, password} = req.body;
    let user = await userModel.findOne({email});
    if(!user){
        res.send("user not found!");
    }
    else{
        bcrypt.compare(password , user.password , (err,result)=>
        {
            if(!result)
            {
                res.send("Incorrect password bro!");
            }
            else
            {
                const token = jwt.sign({email:user.email, id: user._id} , "chup");
                res.cookie("token", token);
                res.redirect("/profile");
            }
        })
    }

})

app.get("/logout" , (req,res)=>
{
    res.cookie("token" , "");
    res.redirect("/");
})

app.get("/profile" , islogedin , async (req,res)=>
{
    const user = await userModel.findOne({email: req.user.email});
    await user.populate("posts")
    res.render("profile" , {user});
})

app.post("/createpost",islogedin , async (req,res)=>
{
    let user = await userModel.findOne({email: req.user.email});
    const post = await postModel.create({
        user: req.user._id,
        data: req.body.data
    })
    user.posts.push(post._id);
    await user.save();
    res.redirect("/profile");
})
app.get("/like/:id", islogedin, async (req, res) => {
  const post = await postModel.findById(req.params.id);

  if (!post) return res.status(404).send("Post not found");

  const userId = req.user.id;

  // Check if already liked
  if (post.likes.includes(userId)) {
    // Unlike (remove user from array)
    post.likes = post.likes.filter(id => id.toString() !== userId.toString());
  } else {
    // Like (push user id)
    post.likes.push(userId);
  }

  await post.save();
  res.redirect("/profile");
});


app.listen(3000);