const express = require("express");
const router = express.Router();

const Product = require("../models/Product");
const adminAuth = require("../middleware/adminAuth");

router.get("/products", adminAuth, async (req, res) => {

    try {

        const search = req.query.search || "";

        let filter = {};

        if (search) {

           filter.$or = [

    {
        name: {
            $regex: search,
            $options: "i"
        }
    },

    {
        category: {
            $regex: search,
            $options: "i"
        }
    },

    {
        brand: {
            $regex: search,
            $options: "i"
        }
    },

    {
        description: {
            $regex: search,
            $options: "i"
        }
    }

];

        }

        const products = await Product
            .find(filter)
            .sort({ createdAt: -1 });

        res.render("admin/products", {
            products,
            search,
            activePage: "products",
            admin: req.session.admin
        });

    } catch (error) {

        console.log(error);

        res.render("admin/products", {
            products: [],
            search: "",
            activePage: "products",
            admin: req.session.admin
        });

    }

});

module.exports = router;