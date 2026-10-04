const mobileMenuBtn = document.getElementById("mobile-menu-btn");
const mobileMenu = document.getElementById("mobileMenu");
const closeMenu = document.getElementById("closeMenu");

if (mobileMenuBtn && mobileMenu) {

    mobileMenuBtn.addEventListener("click", () => {

        mobileMenu.classList.remove("left-full");
        mobileMenu.classList.add("left-0");

    });

}

if (closeMenu && mobileMenu) {

    closeMenu.addEventListener("click", () => {

        mobileMenu.classList.remove("left-0");
        mobileMenu.classList.add("left-full");

    });

}