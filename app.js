
require("dotenv").config();
const express = require("express")
const bodyParser = require('body-parser')
const path = require('path')
const ejs = require('ejs')
const multer = require('multer')
const crypto = require("crypto");
const mongoose = require("mongoose");
const app = express()

app.set('view engine', 'ejs')
app.use(express.urlencoded({ extended: true }))
app.use(express.static(path.join(__dirname, 'public')))

   mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB Successfully"))
    .catch((err) => console.log(err));

const upload = multer({
    dest: "public/uploads/"
});


const session = require("express-session");
const MongoStore = require("connect-mongo").default;
app.use(

    session({

        secret: process.env.SESSION_SECRET || "dalussy_secret_key",

        resave: false,

        saveUninitialized: false,

        store: MongoStore.create({

            mongoUrl: process.env.MONGO_URI

        }),

        cookie: {

            maxAge: 1000 * 60 * 60 * 24 // 1 day

        }

    })

);
app.use((req, res, next) => {
    res.locals.admin = req.session.admin || null;
    next();

});

app.use(async (req, res, next) => {

    res.locals.wishlistCount = 0;
    if (req.session.user) {
        try {
            const user = await User.findById(req.session.user.id);
            if (user) {
                res.locals.wishlistCount = user.wishlist.length;
            }
        } catch (err) {
            console.log(err);
        }
    }
    next();
});

app.use((req, res, next) => {

    res.locals.user = req.session.user || null;

    res.locals.admin = req.session.admin || null;

    res.locals.cartCount =
        req.session.cart?.length || 0;

    next();

});


app.use("/admin", require("./routes/admin"));
const userAuth = require("./middleware/userAuth");
const adminAuth = require("./middleware/adminAuth");
const Product = require("./models/Product");

app.get("/admin/add-product", (req, res) => {
    res.render("admin/add-products", {
        activePage: "add-product"
    });
});


app.get("/", async (req, res) => {
    try {

        const featuredProducts = await Product.find()
            .sort({ createdAt: -1 })
            .limit(8);

        res.render("shop/home", {
            title: "Dalussy Wears",
            featuredProducts
        });

    } catch (err) {

        console.log(err);

        res.render("shop/home", {
            title: "Dalussy Wears",
            featuredProducts: []
        });

    }
});

// Edit Page
app.get("/admin/edit-products/:id", async (req, res) => {

    const product = await Product.findById(req.params.id);

    res.render("admin/edit-products", {
        product
    });

});

// Update Product
app.post("/admin/update-product/:id", upload.single("image"), async (req, res) => {

    // Update logic here

});

// Delete Product
app.post("/admin/delete-product/:id", async (req, res) => {

    await Product.findByIdAndDelete(req.params.id);

    res.redirect("/admin/products");

});

app.get("/shop", async (req, res) => {

    try {

        const search = req.query.search || "";
        const selectedCategory = req.query.category || "";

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
                    description: {
                        $regex: search,
                        $options: "i"
                    }
                },

                {
                    brand: {
                        $regex: search,
                        $options: "i"
                    }
                }

            ];

        }

        if (selectedCategory) {

            filter.category = selectedCategory;

        }

        const products = await Product.find(filter);

        const categories = await Product.distinct("category");

        res.render("shop/shop", {

            title: "Shop",

            products,

            categories,

            selectedCategory,

            search

        });

    } catch (err) {

        console.log(err);

        res.redirect("/");

    }

});

app.get("/product/:id", async (req, res) => {

    try {

        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {

            return res.status(404).send("Product not found");

        }

        const product = await Product.findById(req.params.id);

        if (!product) {

            return res.status(404).send("Product not found");

        }

        let isWishlisted = false;

        if (req.session.user) {

            const user = await User.findById(req.session.user.id);

            if (user) {

                isWishlisted = user.wishlist.some(

                    id => id.toString() === product._id.toString()

                );

            }

        }

        const reviews = await Review.find({ product: product._id });

        const reviewCount = reviews.length;

        const averageRating =
            reviewCount > 0
                ? (
                    reviews.reduce((sum, review) => sum + review.rating, 0) /
                    reviewCount
                ).toFixed(1)
                : 0;

        const relatedProducts = await Product.find({

            category: product.category,

            _id: { $ne: product._id }

        }).limit(4);

        res.render("shop/product", {
            title: product.name,
            product,
            relatedProducts,
            isWishlisted,
            reviews,
            reviewCount,
            averageRating
        });

    } catch (err) {

        console.log(err);

        res.redirect("/shop");

    }

});

const Cart = require("./models/Cart");


app.post("/cart/add/:id", async (req, res) => {

    try {

        if (!req.session.cart) {

            req.session.cart = [];
        }

        const existingItem = req.session.cart.find(
            item => item.productId === req.params.id
        );

        if (existingItem) {

            existingItem.quantity += 1;

        } else {

            req.session.cart.push({

                productId: req.params.id,
                quantity: 1

            });

        }

        res.redirect("/cart");

    } catch (err) {

        console.log(err);

        res.redirect("/shop");

    }

});

app.get("/cart", async (req, res) => {

    try {

        const cart = req.session.cart || [];

        let products = [];

        let subtotal = 0;

        for (const item of cart) {

            const product = await Product.findById(item.productId);

            if (product) {

                const total = product.price * item.quantity;

                subtotal += total;

                products.push({

                    ...product.toObject(),

                    quantity: item.quantity,

                    total

                });

            }

        }

        const delivery = 3000;

        const grandTotal = subtotal + delivery;

        res.render("shop/cart", {

            title: "Shopping Cart",

            products,

            subtotal,

            delivery,

            grandTotal

        });

    } catch (err) {

        console.log(err);

        res.redirect("/shop");

    }

});

app.post("/cart/remove/:id", (req, res) => {

    req.session.cart = req.session.cart.filter(

        item => item.productId !== req.params.id

    );

    res.redirect("/cart");

});

// app.use((req, res, next) => {

//     res.locals.user = req.session.user || null;

//     res.locals.cartCount = req.session.cart
//         ? req.session.cart.length
//         : 0;

//     res.locals.wishlistCount = 0;

//     next();

// });

app.get("/checkout", async (req, res) => {

    try {

        const cart = req.session.cart || [];

        let products = [];
        let subtotal = 0;

        for (const item of cart) {

            const product = await Product.findById(item.productId);

            if (product) {

                const total = product.price * item.quantity;

                subtotal += total;

                products.push({
                    ...product.toObject(),
                    quantity: item.quantity,
                    total
                });
            }
        }

        const shippingFee = 3000;

        const discount =
            req.session.coupon?.discount || 0;

        const grandTotal =
            subtotal +
            shippingFee -
            discount;

        res.render("shop/checkout", {
            title: "Checkout",
            products,
            subtotal,
            shippingFee,
            discount,
            grandTotal
        });
    } catch (err) {

        console.log(err);
        res.redirect("/cart");

    }

});

app.post("/checkout", async (req, res) => {

    try {

        const cart = req.session.cart || [];

        if (cart.length === 0) {
            return res.redirect("/cart");
        }

        let items = [];
        let subtotal = 0;

        for (const item of cart) {

            const product =
                await Product.findById(item.productId);

            if (product) {

                const total =
                    product.price * item.quantity;

                subtotal += total;

                items.push({

                    productId: product._id,

                    name: product.name,

                    image: product.image,

                    price: product.price,

                    quantity: item.quantity,

                    total

                });

            }

        }

        const deliveryFee = 3000;

        const discount =
            req.session.coupon?.discount || 0;

        const grandTotal =
            subtotal +
            deliveryFee -
            discount;

        const orderNumber =
            Math.floor(
                100000 + Math.random() * 900000
            );

        const order =
            await Order.create({

                orderNumber,

                customerName:
                    req.body.customerName,

                email:
                    req.body.email,

                phone:
                    req.body.phone,

                address:
                    req.body.address,

                items,

                subtotal,

                deliveryFee,

                discount,

                couponCode:
                    req.session.coupon?.code || null,

                total: grandTotal,

                paymentMethod:
                    req.body.paymentMethod,

                paymentStatus: "Pending",

                status: "Processing"

            });

        req.session.cart = [];

        delete req.session.coupon;

        res.redirect(
            `/order-success/${order._id}`
        );

    } catch (err) {

        console.log(err);

        res.redirect("/checkout");

    }

});

app.get("/payment-success/:orderId", async (req, res) => {

    try {

        const order = await Order.findById(req.params.orderId);

        if (!order) {
            return res.redirect("/");
        }

        // Clear cart after successful payment
        req.session.cart = [];

        res.render("shop/payment-success", {
            title: "Payment Successful",
            order
        });

    } catch (err) {

        console.log(err);
        res.redirect("/");

    }

});

app.get("/payment-failed", (req, res) => {

    res.render("shop/payment-failed", {
        title: "Payment Failed"
    });

});

app.get("/order-tracking/:id", async (req, res) => {

    try {

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.redirect("/");
        }

        res.render("shop/order-tracking", {
            title: "Track Order",
            order
        });

    } catch (err) {

        console.log(err);
        res.redirect("/");

    }

});

app.get("/my-orders", userAuth, async (req, res) => {

    try {

        // const orders = await Order.find({
        //     email: req.session.user.email
        // });

        // Later this will come from logged in user
        const email = req.query.email;

        const orders = await Order.find({
            email
        }).sort({
            createdAt: -1
        });

        res.render("shop/my-orders", {
            title: "My Orders",
            orders
        });

    } catch (err) {

        console.log(err);

        res.render("shop/my-orders", {
            title: "My Orders",
            orders: []
        });

    }

});

app.get("/order-success/:id", async (req, res) => {

    try {

        const order =
            await Order.findById(
                req.params.id
            );

        if (!order) {

            return res.redirect("/");

        }

        res.render(
            "shop/order-success",
            {
                title: "Order Success",
                order
            }
        );

    } catch (err) {

        console.log(err);

        res.redirect("/");

    }

});

app.get("/account", userAuth, (req, res) => {

    // Later replace with logged-in user data
    const user = {
        name: "John Doe",
        email: "john@example.com",
        phone: "08012345678"
    };

    res.render("shop/account", {
        title: "My Account",
        user
    });

});

app.get("/wishlist", userAuth, async (req, res) => {

    try {

        const user = await User.findById(req.session.user.id)
            .populate("wishlist");

        res.render("shop/wishlist", {

            title: "My Wishlist",

            products: user.wishlist,


        });

    } catch (err) {

        console.log(err);

        res.render("shop/wishlist", {

            title: "My Wishlist",

            products: []

        });

    }

});

app.post("/wishlist/add/:id", userAuth, async (req, res) => {

    try {

        const user = await User.findById(req.session.user.id);

        if (!user.wishlist.includes(req.params.id)) {

            user.wishlist.push(req.params.id);

            await user.save();

        }

        res.redirect("/wishlist");

    } catch (err) {

        console.log(err);

        res.redirect("/shop");

    }

});

app.post("/wishlist/remove/:id", userAuth, async (req, res) => {

    try {

        const user = await User.findById(req.session.user.id);

        user.wishlist = user.wishlist.filter(

            id => id.toString() !== req.params.id

        );

        await user.save();

        res.redirect("/wishlist");

    } catch (err) {

        console.log(err);

        res.redirect("/wishlist");

    }

});

const Address = require("./models/address");

app.get("/addresses", userAuth, async (req, res) => {

    try {

        // Later use logged-in user email
        const email = req.query.email;

        const addresses = await Address.find({ email });

        res.render("shop/addresses", {
            title: "Saved Addresses",
            addresses
        });

    } catch (err) {

        console.log(err);

        res.render("shop/addresses", {
            title: "Saved Addresses",
            addresses: []
        });

    }

});

app.post("/addresses/add", async (req, res) => {

    try {

        await Address.create({

            customerName: req.body.customerName,
            email: req.body.email,
            phone: req.body.phone,
            address: req.body.address,
            city: req.body.city,
            state: req.body.state,
            country: req.body.country

        });

        res.redirect("back");

    } catch (err) {

        console.log(err);
        res.redirect("/addresses");

    }

});

app.post("/addresses/delete/:id", async (req, res) => {

    try {

        await Address.findByIdAndDelete(req.params.id);

        res.redirect("/addresses");

    } catch (err) {

        console.log(err);
        res.redirect("/addresses");

    }

});

const User = require("./models/user");

app.get("/account/settings", async (req, res) => {

    try {

        // Replace later with authenticated user
        const user = await User.findOne();

        res.render("shop/account-settings", {
            title: "Account Settings",
            user
        });

    } catch (err) {

        console.log(err);
        res.redirect("/account");

    }

});

app.post("/account/settings/profile", async (req, res) => {

    try {

        await User.findByIdAndUpdate(req.body.userId, {

            name: req.body.name,
            email: req.body.email,
            phone: req.body.phone

        });

        res.redirect("/account/settings");

    } catch (err) {

        console.log(err);
        res.redirect("/account/settings");

    }

});

app.post("/account/settings/password", async (req, res) => {

    try {

        const user = await User.findById(req.body.userId);

        const match = await bcrypt.compare(
            req.body.currentPassword,
            user.password
        );

        if (!match) {
            return res.redirect("/account/settings");
        }

        const hashedPassword =
            await bcrypt.hash(req.body.newPassword, 10);

        user.password = hashedPassword;

        await user.save();

        res.redirect("/account/settings");

    } catch (err) {

        console.log(err);
        res.redirect("/account/settings");

    }

});

app.post("/account/delete", async (req, res) => {

    try {

        await User.findByIdAndDelete(req.body.userId);

        req.session.destroy();

        res.redirect("/");

    } catch (err) {

        console.log(err);
        res.redirect("/account/settings");

    }

});

app.get("/register", (req, res) => {

    res.render("auth/register");

});


app.post("/register", async (req, res) => {

    try {

        const existingUser =
            await User.findOne({
                email: req.body.email
            });

        if (existingUser) {
            return res.redirect("/register");
        }

        const hashedPassword =
            await bcrypt.hash(req.body.password, 10);

        const user =
            await User.create({

                name: req.body.name,
                email: req.body.email,
                password: hashedPassword

            });

        req.session.user = {

            id: user._id,
            name: user.name,
            email: user.email

        };

        res.redirect("/account");

    } catch (err) {

        console.log(err);
        res.redirect("/register");

    }

});

app.get("/login", (req, res) => {

    res.render("auth/login");

});

app.post("/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {

            return res.render("auth/login", {
                error: "Invalid email or password"
            });

        }

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {

            return res.render("auth/login", {
                error: "Invalid email or password"
            });

        }

        req.session.user = {

            id: user._id, 
            name: user.name,
            email: user.email

        };

        res.redirect("/");

    } catch (err) {

        console.log(err);

        res.redirect("/login");

    }

});

app.get("/logout", (req, res) => {

    req.session.destroy(() => {

        res.redirect("/");

    });

});

app.get("/forgot-password", (req, res) => {

    res.render("auth/forgot-password");

});

app.post("/forgot-password", async (req, res) => {

    try {

        const user = await User.findOne({
            email: req.body.email
        });

        if (!user) {
            return res.redirect("/forgot-password");
        }

        const token =
            crypto.randomBytes(32).toString("hex");

        user.resetToken = token;

        user.resetTokenExpires =
            Date.now() + 1000 * 60 * 30;

        await user.save();

        console.log(
            `http://localhost:3000/reset-password/${token}`
        );

        res.redirect("/login");

    } catch (err) {

        console.log(err);

        res.redirect("/forgot-password");

    }

});

app.get("/reset-password/:token", async (req, res) => {

    const user = await User.findOne({

        resetToken: req.params.token,

        resetTokenExpires: {
            $gt: Date.now()
        }

    });

    if (!user) {
        return res.redirect("/forgot-password");
    }

    res.render("auth/reset-password", {

        token: req.params.token

    });

});

app.post("/reset-password/:token", async (req, res) => {

    try {

        const user = await User.findOne({

            resetToken: req.params.token,

            resetTokenExpires: {
                $gt: Date.now()
            }

        });

        if (!user) {
            return res.redirect("/forgot-password");
        }

        const hashedPassword =
            await bcrypt.hash(req.body.password, 10);

        user.password = hashedPassword;

        user.resetToken = undefined;

        user.resetTokenExpires = undefined;

        await user.save();

        res.redirect("/login");

    } catch (err) {

        console.log(err);

        res.redirect("/forgot-password");

    }

});

const Review = require("./models/review");
app.post("/product/:id/review", userAuth, async (req, res) => {

    try {

        await Review.create({

            product: req.params.id,

            user: req.session.user.id,

            customerName: req.session.user.name,

            rating: req.body.rating,

            comment: req.body.comment

        });

        res.redirect(`/product/${req.params.id}`);

    } catch (err) {

        console.log(err);
        res.redirect("back");

    }

});

// ADMIN


app.get(

    "/admin/dashboard",

    adminAuth,

    (req, res) => {

        res.render("admin/dashboard", {

            activePage: "dashboard"

        });

    }

);


app.get("/admin/reviews", adminAuth, async (req, res) => {

    const reviews =
        await Review.find()
            .populate("product")
            .sort({ createdAt: -1 });

    res.render("admin/reviews", {

        reviews,
        activePage: "reviews"

    });

});

app.post("/admin/reviews/approve/:id",
    adminAuth,
    async (req, res) => {

        await Review.findByIdAndUpdate(
            req.params.id,
            { approved: true }
        );

        res.redirect("/admin/reviews");

    }
);

app.post("/admin/reviews/delete/:id",
    adminAuth,
    async (req, res) => {

        await Review.findByIdAndDelete(
            req.params.id
        );

        res.redirect("/admin/reviews");

    }
);


const Order = require("./models/order")
app.get("/admin/orders", async (req, res) => {


    const search = req.query.search || "";

    const orders = await Order.find({

        $or: [

            {

                customerName: {

                    $regex: search,

                    $options: "i"

                }

            },

            {

                email: {

                    $regex: search,

                    $options: "i"

                }

            }

        ]

    }).sort({ createdAt: -1 });;



    const totalOrders = await Order.countDocuments();

    const pendingOrders = await Order.countDocuments({
        status: "Pending"
    });

    const processingOrders = await Order.countDocuments({
        status: "Processing"
    });

    const deliveredOrders = await Order.countDocuments({
        status: "Delivered"
    });

    res.render("admin/orders", {
        orders,
        totalOrders,
        pendingOrders,
        processingOrders,
        deliveredOrders,
        search,
        activePage: "orders"
    });

});

app.get("/admin/orders/:id", async (req, res) => {

    const order = await Order.findById(req.params.id);

    res.render("admin/order-details", {

        order,

        activePage: "orders"

    });

});

app.get("/admin/customers", async (req, res) => {
    const search = req.query.search || "";

    const customers = await User.find({

        $or: [

            {

                name: {

                    $regex: search,

                    $options: "i"

                }

            },

            {

                email: {

                    $regex: search,

                    $options: "i"

                }

            }

        ]

    });


    res.render("admin/customers", {

        customers,

        search,

        totalCustomers: customers.length,

        newCustomers: 0,

        activeCustomers: 0,

        vipCustomers: 0,

        activePage: "customers"

    });

});

app.get("/admin/customers/:id", async (req, res) => {

    const customer = await User.findById(req.params.id);

    const orders = await Order.find({
        user: req.params.id
    });

    res.render("admin/customer-details", {

        customer,

        orders,

        activePage: "customers"

    });

});


app.get("/admin/settings", (req, res) => {

    res.render("admin/settings", {

        activePage: "settings"
    })

});

const Category = require("./models/categories")
app.get("/admin/categories", async (req, res) => {

    const search = req.query.search || "";

    const categories = await Category.find({

        name: {

            $regex: search,

            $options: "i"

        }

    });

    res.render("admin/categories", {

        categories,

        totalCategories: categories.length,

        activeCategories: categories.filter(c => c.active).length,

        totalProducts: 0,
        search,
        activePage: "categories"

    });

});

app.get("/admin/analytics", async (req, res) => {

    res.render("admin/analytics", {

        revenue: 0,

        totalOrders: 0,

        totalCustomers: 0,

        totalProducts: 0,

        topProducts: [],

        lowStock: [],

        recentOrders: [],

        monthlySales: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],

        activePage: "analytics"

    });

});

app.get("/admin/profile", (req, res) => {

    res.render("admin/profile", {

        admin: {

            name: "Admin",

            email: "admin@dalussywears.com",

            phone: "+2348012345678",

            image: "/images/avatar.png"

        },

        stats: {

            products: 120,

            orders: 345,

            customers: 98

        },

        activePage: "profile"

    });

});

// Login Page

app.get("/admin/login", (req, res) => {

    if (req.session.admin) {

        return res.redirect("/admin/dashboard");

    }

    res.render("admin/login");

});

// Login

const bcrypt = require("bcryptjs");
const Admin = require("./models/admin");

app.post("/admin/login", async (req, res) => {

    const {

        email,

        password

    } = req.body;

    const admin = await Admin.findOne({

        email

    });

    if (!admin) {

        return res.render("admin/login", {

            error: "Invalid email or password"

        });

    }

    const match = await bcrypt.compare(

        password,

        admin.password

    );

    if (!match) {

        return res.render("admin/login", {

            error: "Invalid email or password"

        });

    }

    req.session.admin = {

        id: admin._id,

        name: admin.name,

        email: admin.email

    };

    res.redirect("/admin/dashboard");

});

app.get("/admin/logout", (req, res) => {

    req.session.destroy(() => {

        res.redirect("/admin/login");

    });

});

app.post("/admin/orders/:id/status", async (req, res) => {

    try {

        await Order.findByIdAndUpdate(
            req.params.id,
            {
                status: req.body.status
            }
        );

        res.redirect("/admin/orders");

    } catch (err) {

        console.log(err);
        res.redirect("/admin/orders");

    }

});

const Coupon = require("./models/coupon");

app.get("/admin/coupons", adminAuth, async (req, res) => {

    const coupons = await Coupon.find()
        .sort({ createdAt: -1 });

    res.render("admin/coupons", {

        coupons,
        activePage: "coupons"

    });

});

app.post("/admin/coupons", adminAuth, async (req, res) => {

    try {

        await Coupon.create({

            code: req.body.code,
            discountType: req.body.discountType,
            discountValue: req.body.discountValue,
            minimumOrder: req.body.minimumOrder,
            expiresAt: req.body.expiresAt

        });

        res.redirect("/admin/coupons");

    } catch (err) {

        console.log(err);
        res.redirect("/admin/coupons");

    }

});

app.post("/admin/coupons/delete/:id",
    adminAuth,
    async (req, res) => {

        await Coupon.findByIdAndDelete(
            req.params.id
        );

        res.redirect("/admin/coupons");

    });

app.post("/apply-coupon", async (req, res) => {

    try {

        const coupon = await Coupon.findOne({

            code: req.body.code.toUpperCase(),
            active: true

        });

        if (!coupon) {

            return res.json({
                success: false,
                message: "Invalid coupon"
            });

        }

        if (
            coupon.expiresAt &&
            coupon.expiresAt < Date.now()
        ) {

            return res.json({
                success: false,
                message: "Coupon expired"
            });

        }

        const cartTotal =
            req.session.cartTotal || 0;

        if (
            cartTotal <
            coupon.minimumOrder
        ) {

            return res.json({
                success: false,
                message:
                    `Minimum order ₦${coupon.minimumOrder}`
            });

        }

        let discount = 0;

        if (
            coupon.discountType ===
            "percentage"
        ) {

            discount =
                (cartTotal *
                    coupon.discountValue) / 100;

        } else {

            discount =
                coupon.discountValue;

        }

        req.session.coupon = {

            code: coupon.code,
            discount

        };

        res.json({

            success: true,

            discount,

            code: coupon.code

        });

    } catch (err) {

        console.log(err);

        res.json({
            success: false
        });

    }

});

const port = process.env.PORT || 3000;

app.listen(port, "0.0.0.0", () => {
    console.log(`Dalussy Wears running on port ${port}`);
});