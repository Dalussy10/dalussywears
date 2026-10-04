require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Admin = require("./models/admin");

mongoose.connect(process.env.MONGO_URI);

async function seed() {

    const hash = await bcrypt.hash("Admin12345", 10);

    await Admin.create({

        name: "Dalussy Admin",

        email: "admin@dalussywears.com",

        password: hash

    });

    console.log("Admin created.");

    process.exit();

}

seed();