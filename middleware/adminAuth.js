module.exports = (req, res, next) => {

    if (
        req.path === "/login" ||
        req.path === "/login/"
    ) {
        return next();
    }

    if (!req.session || !req.session.admin) {
        return res.redirect("/admin/login");
    }

    next();

};