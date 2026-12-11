
/* =====================================================
   ELLETHESAINT — PORTFOLIO INTERACTIONS
===================================================== */

/* =====================================================
   RIGHT-CLICK AND IMAGE PROTECTION
===================================================== */

document.addEventListener("contextmenu", event => {
    if (event.target.closest(
        ".portfolio-section, .portfolio-grid, .portfolio-card, .portfolio-gallery, .artwork-preview"
    )) {
        event.preventDefault();
        event.stopPropagation();
    }
}, true);

document.addEventListener("dragstart", event => {
    if (event.target.closest(
        ".portfolio-section, .portfolio-grid, .portfolio-card, .portfolio-gallery, .artwork-preview"
    )) {
        event.preventDefault();
    }
}, true);

document.addEventListener("selectstart", event => {
    if (event.target.closest(
        ".portfolio-section, .portfolio-grid, .portfolio-card, .portfolio-gallery, .artwork-preview"
    )) {
        event.preventDefault();
    }
}, true);


/* =====================================================
   PORTFOLIO
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const portfolioGrid = document.querySelector(".portfolio-grid");

    const portfolioCards = Array.from(
        document.querySelectorAll(".portfolio-card")
    );

    if (!portfolioGrid || !portfolioCards.length) return;


    /* =============================================
       ARTWORK COLLECTIONS
    ============================================= */

    const collections = {

        fanart: {
            title: "FANART COLLECTION",
            folder: "assets/artworks/fanart/",
            artworks: [
                "chiitan.jpg",
                "jahoda.jpg",
                "qiqi.jpg",
                "sandrone.jpg",
                "toph.jpg"
            ]
        },

        originalCharacters: {
            title: "ORIGINAL CHARACTERS",
            folder: "assets/artworks/oc/valentine/",
            artworks: [
                "valentine2.jpg",
                "valentine-trend1.jpg"
            ]
        },

        pokemon: {
            title: "POKÉMON COLLECTION",
            folder: "assets/artworks/pokemon/",
            artworks: [
                "baltoy.jpg",
                "froslass.jpg",
                "magnemite.jpg",
                "solosis.png",
                "wooper.jpg"
            ]
        },

        other: {
            title: "OTHER WORKS",
            folder: "assets/artworks/other/",
            artworks: [
                "gwyn.jpg",
                "lyadoll.png"
            ]
        }

    };


    const collectionKeys = [
        "fanart",
        "originalCharacters",
        "pokemon",
        "other"
    ];


    /* =============================================
       FULL-SCREEN ARTWORK PREVIEW
    ============================================= */

    const preview = document.createElement("div");

    preview.className = "artwork-preview";

    preview.innerHTML = `
        <div class="artwork-preview-close">
            <button type="button" aria-label="Close preview">
                &times;
            </button>
        </div>

        <img
            class="artwork-preview-image"
            src=""
            alt=""
            draggable="false"
        >
    `;

    document.body.appendChild(preview);


    const previewImage = preview.querySelector(
        ".artwork-preview-image"
    );

    const previewClose = preview.querySelector(
        ".artwork-preview-close button"
    );


    let activeSourceImage = null;
    let previewAnimation = null;
    let isClosingPreview = false;


    /* =============================================
       GET IMAGE DIMENSIONS
    ============================================= */

    function getImageRect(image) {

        const rect = image.getBoundingClientRect();

        return {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height
        };

    }


    /* =============================================
       GET FULL-SCREEN IMAGE POSITION
    ============================================= */

    function getPreviewTargetRect() {

        const naturalWidth = previewImage.naturalWidth || 1;
        const naturalHeight = previewImage.naturalHeight || 1;

        const aspectRatio = naturalWidth / naturalHeight;

        const maxWidth = window.innerWidth * 0.90;
        const maxHeight = window.innerHeight * 0.88;

        let width = maxWidth;
        let height = width / aspectRatio;


        if (height > maxHeight) {

            height = maxHeight;
            width = height * aspectRatio;

        }


        return {
            left: (window.innerWidth - width) / 2,
            top: (window.innerHeight - height) / 2,
            width,
            height
        };

    }


    /* =============================================
       SET IMAGE POSITION
    ============================================= */

    function setPreviewImageRect(rect) {

        previewImage.style.left = `${rect.left}px`;
        previewImage.style.top = `${rect.top}px`;

        previewImage.style.width = `${rect.width}px`;
        previewImage.style.height = `${rect.height}px`;

    }


    /* =============================================
       ANIMATE IMAGE BETWEEN TWO POSITIONS
    ============================================= */

    function animatePreviewImage(from, to, duration, onComplete) {

        if (previewAnimation) {

            previewAnimation.cancel();
            previewAnimation = null;

        }


        setPreviewImageRect(from);


        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;


        if (reducedMotion) {

            setPreviewImageRect(to);

            if (onComplete) onComplete();

            return;

        }


        previewAnimation = previewImage.animate(
            [
                {
                    left: `${from.left}px`,
                    top: `${from.top}px`,
                    width: `${from.width}px`,
                    height: `${from.height}px`
                },
                {
                    left: `${to.left}px`,
                    top: `${to.top}px`,
                    width: `${to.width}px`,
                    height: `${to.height}px`
                }
            ],
            {
                duration,
                easing: "cubic-bezier(.2, .8, .2, 1)",
                fill: "forwards"
            }
        );


        const currentAnimation = previewAnimation;


        currentAnimation.onfinish = () => {

            if (previewAnimation !== currentAnimation) return;


            setPreviewImageRect(to);

            currentAnimation.cancel();

            previewAnimation = null;


            if (onComplete) onComplete();

        };

    }


    /* =============================================
       OPEN ARTWORK PREVIEW
    ============================================= */

    async function openArtworkPreview(image) {

        if (isClosingPreview) return;

        if (preview.classList.contains("is-open")) return;


        activeSourceImage = image;


        /*
         * Remember the thumbnail's original position.
         * This becomes the starting point of the animation.
         */

        const thumbnailRect = getImageRect(image);


        previewImage.src = image.currentSrc || image.src;
        previewImage.alt = image.alt;


        /*
         * Wait for the full-size image to load before
         * calculating its final dimensions.
         */

        try {

            await previewImage.decode();

        } catch (error) {

            console.warn(
                "Could not decode artwork preview:",
                error
            );

        }


        if (!previewImage.naturalWidth) return;


        const targetRect = getPreviewTargetRect();


        /*
         * Start the preview image at the thumbnail's
         * exact position and dimensions.
         */

        setPreviewImageRect(thumbnailRect);


        preview.classList.add("is-open");

        document.body.style.overflow = "hidden";


        /*
         * Animate from the thumbnail into the center
         * of the screen.
         */

        animatePreviewImage(
            thumbnailRect,
            targetRect,
            650
        );

    }


    /* =============================================
       CLOSE ARTWORK PREVIEW
    ============================================= */

    function closeArtworkPreview() {

        if (!preview.classList.contains("is-open")) return;

        if (isClosingPreview) return;


        isClosingPreview = true;


        /*
         * Capture the image's current position before
         * stopping its opening animation.
         */

        const currentRect = getImageRect(previewImage);


        /*
         * Find the original thumbnail again.
         */

        let thumbnailRect = null;


        if (
            activeSourceImage &&
            activeSourceImage.isConnected
        ) {

            thumbnailRect = getImageRect(activeSourceImage);

        }


        /*
         * If the original thumbnail is unavailable,
         * fade out the preview without the reverse zoom.
         */

        if (!thumbnailRect) {

            preview.classList.remove("is-open");

            setTimeout(() => {

                finishClosingPreview();

            }, 450);

            return;

        }


        /*
         * Hide the overlay while the image travels
         * back to its original thumbnail.
         */

        preview.classList.remove("is-open");


        animatePreviewImage(
            currentRect,
            thumbnailRect,
            550,
            finishClosingPreview
        );

    }


    /* =============================================
       FINISH CLOSING PREVIEW
    ============================================= */

    function finishClosingPreview() {

        if (previewAnimation) {

            previewAnimation.cancel();
            previewAnimation = null;

        }


        previewImage.src = "";
        previewImage.alt = "";

        previewImage.removeAttribute("style");


        activeSourceImage = null;

        isClosingPreview = false;

        document.body.style.overflow = "";

    }


/* =============================================
   PREVIEW CLOSE BUTTON
============================================= */

previewClose.addEventListener("click", event => {

    event.stopPropagation();

    closeArtworkPreview();

});


/* =============================================
   PREVENT PREVIEW CLICKS FROM REACHING DOCUMENT
============================================= */

preview.addEventListener("click", event => {

    event.stopPropagation();

    if (event.target === preview) {
        closeArtworkPreview();
    }

});


    /* =============================================
       CLICK OUTSIDE IMAGE TO CLOSE
    ============================================= */

    preview.addEventListener("click", event => {

        if (event.target === preview) {
            closeArtworkPreview();
        }

    });


    /* =============================================
       BUILD GALLERY
    ============================================= */

    function createGallery(collection) {

        const gallery = document.createElement("div");

        gallery.className = "portfolio-gallery";

        gallery.setAttribute("aria-label", collection.title);


        const heading = document.createElement("div");

        heading.className = "gallery-heading";

        const headingTitle = document.createElement("span");

        headingTitle.textContent = collection.title;

        const headingCount = document.createElement("span");

        headingCount.textContent =
            `${String(collection.artworks.length).padStart(2, "0")} ARTWORKS`;

        heading.append(headingTitle, headingCount);

        gallery.appendChild(heading);


        collection.artworks.forEach((filename, index) => {

            const item = document.createElement("div");

            item.className = "gallery-item";

            item.style.animationDelay =
                `${0.3 + index * 0.08}s`;


            const image = document.createElement("img");

            image.src = collection.folder + filename;

            image.alt = filename
                .replace(/\.[^/.]+$/, "")
                .replace(/[-_]/g, " ");

            image.loading = "lazy";

            image.decoding = "async";

            image.draggable = false;

            image.setAttribute("draggable", "false");


            /*
             * The click event belongs to the gallery item,
             * not the image. This works even when the CSS
             * sets pointer-events: none on the image.
             */

            item.addEventListener("click", event => {

                event.stopPropagation();

                openArtworkPreview(image);

            });


            item.appendChild(image);

            gallery.appendChild(item);

        });


        return gallery;

    }


    /* =============================================
       INITIALISE CARDS
    ============================================= */

    portfolioCards.forEach((card, index) => {

        const collectionKey = collectionKeys[index];

        const collection = collections[collectionKey];

        if (!collection) return;


        card.appendChild(createGallery(collection));

        card.dataset.collection = collectionKey;

        card.setAttribute("aria-expanded", "false");

    });


    /* =============================================
       FLIP ANIMATION
    ============================================= */

    function animateLayoutChange(updateLayout) {

        const previousPositions = new Map();

        portfolioCards.forEach(card => {

            previousPositions.set(
                card,
                card.getBoundingClientRect()
            );

        });


        updateLayout();


        portfolioCards.forEach(card => {

            const previous = previousPositions.get(card);

            const current = card.getBoundingClientRect();

            if (!previous || !current.width || !current.height) return;


            const deltaX = previous.left - current.left;

            const deltaY = previous.top - current.top;

            const scaleX = previous.width / current.width;

            const scaleY = previous.height / current.height;


            const hasMoved =
                Math.abs(deltaX) > 1 ||
                Math.abs(deltaY) > 1 ||
                Math.abs(scaleX - 1) > 0.01 ||
                Math.abs(scaleY - 1) > 0.01;

            if (!hasMoved) return;


            card.animate(
                [
                    {
                        transformOrigin: "top left",

                        transform:
                            `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY})`
                    },
                    {
                        transformOrigin: "top left",

                        transform: "translate(0, 0) scale(1, 1)"
                    }
                ],
                {
                    duration: 850,
                    easing: "cubic-bezier(.2, .8, .2, 1)"
                }
            );

        });

    }


    /* =============================================
       EXPAND CARD
    ============================================= */

    function expandCard(selectedCard) {

        animateLayoutChange(() => {

            portfolioCards.forEach(card => {

                const isSelected = card === selectedCard;

                card.classList.toggle(
                    "is-expanded",
                    isSelected
                );

                card.setAttribute(
                    "aria-expanded",
                    String(isSelected)
                );

            });

        });

    }


    /* =============================================
       COLLAPSE CARDS
    ============================================= */

    function collapseCards() {

        const hasExpandedCard = portfolioCards.some(card =>
            card.classList.contains("is-expanded")
        );

        if (!hasExpandedCard) return;


        animateLayoutChange(() => {

            portfolioCards.forEach(card => {

                card.classList.remove("is-expanded");

                card.setAttribute(
                    "aria-expanded",
                    "false"
                );

            });

        });

    }


    /* =============================================
       CARD CLICK EVENTS
    ============================================= */

    portfolioCards.forEach(card => {

        card.addEventListener("click", event => {

            if (event.target.closest(".gallery-item")) return;

            if (event.target.closest(".portfolio-gallery")) return;


            if (card.classList.contains("is-expanded")) {
                collapseCards();
            } else {
                expandCard(card);
            }

        });

    });


    /* =============================================
       KEYBOARD CONTROLS
    ============================================= */

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            if (preview.classList.contains("is-open")) {
                closeArtworkPreview();
            } else {
                collapseCards();
            }

        }

    });


    /* =============================================
       CLICK OUTSIDE PORTFOLIO
    ============================================= */

    document.addEventListener("click", event => {

        if (preview.classList.contains("is-open")) return;

        if (!portfolioGrid.contains(event.target)) {
            collapseCards();
        }

    });

});
