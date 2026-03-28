const mongoose = require("mongoose");
mongoose.connect("mongodb://127.0.0.1:27017/miniproject");

const userSchema = mongoose.Schema({
    profilepic:{
        type: String,
        default: "default.jpg"
    },
    name: String,
    username: String,
    email: String,
    password: String,
    age : Number,
    posts:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"post"
        }
    ]
})

module.exports = mongoose.model("user" , userSchema);