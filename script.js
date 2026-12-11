// =========================================================
// ELLETHESAINT — HOMEPAGE INTERACTIONS
// =========================================================

document.addEventListener("DOMContentLoaded", () => {

    // -----------------------------------------------------
    // 00. ANIMATED INTERACTIVE POLYGON BACKGROUND
    // -----------------------------------------------------

    function initialisePolygonBackground() {

        const background = document.querySelector(".background-effects");

        if (!background) return;

        const oldGrid = background.querySelector(".background-grid");

        if (oldGrid) oldGrid.style.display = "none";

        const canvas = document.createElement("canvas");
        canvas.className = "polygon-background-canvas";
        canvas.setAttribute("aria-hidden", "true");

        Object.assign(canvas.style, {
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            display: "block",
            pointerEvents: "none"
        });

        background.insertBefore(canvas, background.firstChild);

        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        const cells = [];
        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        let grid = [];
        let width = 0;
        let height = 0;
        let dpr = 1;
        let cellSize = 132;

        let hoveredCell = null;
        let pointerX = null;
        let pointerY = null;

        let lastFrame = 0;
        let animationFrame = null;

        // -------------------------------------------------
        // GEOMETRY
        // -------------------------------------------------

        function clipPolygon(polygon, a, b) {

            if (!polygon.length) return [];

            const A = 2 * (b.x - a.x);
            const B = 2 * (b.y - a.y);

            const C =
                b.x * b.x + b.y * b.y -
                a.x * a.x - a.y * a.y;

            const result = [];

            for (let i = 0; i < polygon.length; i++) {

                const current = polygon[i];
                const previous = polygon[
                    (i + polygon.length - 1) % polygon.length
                ];

                const currentValue =
                    A * current.x + B * current.y - C;

                const previousValue =
                    A * previous.x + B * previous.y - C;

                const currentInside = currentValue <= 0.001;
                const previousInside = previousValue <= 0.001;

                if (currentInside !== previousInside) {

                    const denominator =
                        A * (current.x - previous.x) +
                        B * (current.y - previous.y);

                    if (Math.abs(denominator) > 0.000001) {

                        const t =
                            (C - A * previous.x - B * previous.y) /
                            denominator;

                        result.push({
                            x: previous.x + t * (current.x - previous.x),
                            y: previous.y + t * (current.y - previous.y)
                        });

                    }
                }

                if (currentInside) result.push(current);
            }

            return result;
        }


        // -------------------------------------------------
        // CREATE POINTS
        // -------------------------------------------------

        function createCells() {

            cells.length = 0;
            grid = [];

            const columns = Math.ceil(width / cellSize) + 2;
            const rows = Math.ceil(height / cellSize) + 2;

            for (let row = -1; row <= rows; row++) {

                grid[row] = [];

                for (let column = -1; column <= columns; column++) {

                    const anchorX = column * cellSize + cellSize / 2;
                    const anchorY = row * cellSize + cellSize / 2;

                    const x = anchorX + (Math.random() - 0.5) * cellSize * 0.66;
                    const y = anchorY + (Math.random() - 0.5) * cellSize * 0.66;

                    const point = {
                        x,
                        y,
                        startX: x,
                        startY: y,
                        targetX: x,
                        targetY: y,
                        anchorX,
                        anchorY,
                        row,
                        column,
                        polygon: [],
                        intensity: 0,
                        targetIntensity: 0,
                        movementStart: 0,
                        movementDuration: 4000
                    };

                    grid[row][column] = point;
                    cells.push(point);
                }
            }

            assignNewTargets(performance.now(), true);
            rebuildPolygons();
        }


        // -------------------------------------------------
        // RANDOM MOVEMENT AND AREA CHANGES
        // -------------------------------------------------

        function assignNewTargets(now, initial = false) {

            for (const point of cells) {

                point.startX = point.x;
                point.startY = point.y;

                // Random movement radius.
                // Different distances make polygon areas vary.

                const movementRadius =
                    cellSize * (0.25 + Math.random() * 0.85);

                const angle = Math.random() * Math.PI * 2;

                // A random target position around the anchor.
                point.targetX =
                    point.anchorX + Math.cos(angle) * movementRadius;

                point.targetY =
                    point.anchorY + Math.sin(angle) * movementRadius;

                // Each point moves at a different speed.
                point.movementStart = now +
                    (initial ? 0 : Math.random() * 1200);

                point.movementDuration =
                    3500 + Math.random() * 4500;
            }
        }


        // -------------------------------------------------
        // RECALCULATE VORONOI POLYGONS
        // -------------------------------------------------

        function rebuildPolygons() {

            for (const point of cells) {

                let polygon = [
                    { x: 0, y: 0 },
                    { x: width, y: 0 },
                    { x: width, y: height },
                    { x: 0, y: height }
                ];

                for (let dy = -2; dy <= 2; dy++) {

                    for (let dx = -2; dx <= 2; dx++) {

                        if (dx === 0 && dy === 0) continue;

                        const neighbor =
                            grid[point.row + dy]?.[point.column + dx];

                        if (!neighbor) continue;

                        polygon = clipPolygon(
                            polygon,
                            point,
                            neighbor
                        );

                        if (!polygon.length) break;
                    }

                    if (!polygon.length) break;
                }

                point.polygon = polygon;
            }
        }


        // -------------------------------------------------
        // FIND POLYGON UNDER CURSOR
        // -------------------------------------------------

        function findCellAt(x, y) {

            let closest = null;
            let closestDistance = Infinity;

            for (const point of cells) {

                const dx = point.x - x;
                const dy = point.y - y;
                const distance = dx * dx + dy * dy;

                if (distance < closestDistance) {
                    closestDistance = distance;
                    closest = point;
                }
            }

            return closest;
        }


        // -------------------------------------------------
        // HOVER LIGHTING
        // -------------------------------------------------

        function updateHover(nextCell) {

            if (hoveredCell === nextCell) return;

            hoveredCell = nextCell;

            for (const point of cells) {

                if (!nextCell) {
                    point.targetIntensity = 0;
                    continue;
                }

                const rowDistance =
                    Math.abs(point.row - nextCell.row);

                const columnDistance =
                    Math.abs(point.column - nextCell.column);

                if (point === nextCell) {
                    point.targetIntensity = 1;
                } else if (
                    rowDistance <= 1 &&
                    columnDistance <= 1
                ) {
                    point.targetIntensity = 0.24;
                } else {
                    point.targetIntensity = 0;
                }
            }
        }


        // -------------------------------------------------
        // DRAW
        // -------------------------------------------------

        function draw() {

            ctx.clearRect(0, 0, width, height);

            for (const point of cells) {

                if (point.polygon.length < 3) continue;

                const intensity = point.intensity;

                const baseTint =
                    (point.row + point.column) % 2 === 0
                        ? 0.018
                        : 0.009;

                ctx.beginPath();

                ctx.moveTo(
                    point.polygon[0].x,
                    point.polygon[0].y
                );

                for (let i = 1; i < point.polygon.length; i++) {
                    ctx.lineTo(
                        point.polygon[i].x,
                        point.polygon[i].y
                    );
                }

                ctx.closePath();

                ctx.fillStyle = intensity > 0.015
                    ? `rgba(22, 119, 255, ${baseTint + intensity * 0.19})`
                    : `rgba(75, 115, 165, ${baseTint})`;

                ctx.shadowColor = "rgba(22, 119, 255, 0.9)";
                ctx.shadowBlur = intensity > 0.5
                    ? 25 * intensity
                    : 0;

                ctx.fill();

                ctx.shadowBlur = 0;

                ctx.lineWidth = intensity > 0.015 ? 1.15 : 0.8;

                ctx.strokeStyle = intensity > 0.015
                    ? `rgba(90, 175, 255, ${0.18 + intensity * 0.72})`
                    : "rgba(150, 180, 220, 0.105)";

                ctx.stroke();
            }
        }


        // -------------------------------------------------
        // CONTINUOUS ANIMATION LOOP
        // -------------------------------------------------

        function animate(now) {

            animationFrame = requestAnimationFrame(animate);

            // Keep animation independent of cursor movement.
            if (now - lastFrame < 33) return;

            const delta = Math.min(now - lastFrame, 50);
            lastFrame = now;

            // Move and reshape polygons continuously.
            if (!reducedMotion) {

                for (const point of cells) {

                    const elapsed = now - point.movementStart;

                    const progress = Math.max(
                        0,
                        Math.min(1, elapsed / point.movementDuration)
                    );

                    const eased =
                        progress * progress * (3 - 2 * progress);

                    point.x =
                        point.startX +
                        (point.targetX - point.startX) * eased;

                    point.y =
                        point.startY +
                        (point.targetY - point.startY) * eased;

                    // As soon as a point reaches its destination,
                    // give it another independently randomized target.
                    if (progress >= 1) {

                        point.startX = point.x;
                        point.startY = point.y;

                        const radius =
                            cellSize * (0.25 + Math.random() * 0.85);

                        const angle = Math.random() * Math.PI * 2;

                        point.targetX =
                            point.anchorX + Math.cos(angle) * radius;

                        point.targetY =
                            point.anchorY + Math.sin(angle) * radius;

                        point.movementStart = now;
                        point.movementDuration =
                            3500 + Math.random() * 4500;
                    }
                }

                rebuildPolygons();
            }

            // Cursor only affects lighting.
            if (pointerX !== null && pointerY !== null) {
                updateHover(findCellAt(pointerX, pointerY));
            }

            // Smooth lighting transitions.
            const blend = reducedMotion
                ? 1
                : 1 - Math.pow(0.81, delta / 16.67);

            for (const point of cells) {

                point.intensity +=
                    (point.targetIntensity - point.intensity) * blend;
            }

            draw();
        }


        // -------------------------------------------------
        // RESIZE
        // -------------------------------------------------

        function resizeCanvas() {

            const bounds = background.getBoundingClientRect();

            width = Math.max(1, bounds.width);
            height = Math.max(1, bounds.height);

            dpr = Math.min(window.devicePixelRatio || 1, 2);

            cellSize = window.innerWidth <= 650 ? 92 : 132;

            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            hoveredCell = null;
            pointerX = null;
            pointerY = null;

            createCells();
            draw();
        }


        // -------------------------------------------------
        // POINTER EVENTS
        // -------------------------------------------------

        window.addEventListener("pointermove", event => {

            if (event.pointerType === "touch") return;

            const bounds = canvas.getBoundingClientRect();

            pointerX = event.clientX - bounds.left;
            pointerY = event.clientY - bounds.top;

        }, { passive: true });


        window.addEventListener("blur", () => {

            pointerX = null;
            pointerY = null;

            updateHover(null);
        });


        document.addEventListener("pointerout", event => {

            if (!event.relatedTarget) {

                pointerX = null;
                pointerY = null;

                updateHover(null);
            }
        });


        // -------------------------------------------------
        // INITIALISE
        // -------------------------------------------------

        window.addEventListener("resize", resizeCanvas, {
            passive: true
        });

        resizeCanvas();

        // This loop runs continuously, regardless of cursor position.
        animationFrame = requestAnimationFrame(animate);
    }


    initialisePolygonBackground();


    // -----------------------------------------------------
    // 01. MOBILE NAVIGATION
    // -----------------------------------------------------

    const menuToggle = document.querySelector(".menu-toggle");
    const navigation = document.querySelector(".main-navigation");
    const navigationLinks = document.querySelectorAll(".nav-link");

    function closeNavigation() {

        if (!menuToggle || !navigation) return;

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");

        navigation.classList.remove("open");
        document.body.classList.remove("menu-open");
    }

    if (menuToggle && navigation) {

        menuToggle.addEventListener("click", () => {

            const expanded =
                menuToggle.getAttribute("aria-expanded") === "true";

            const newState = !expanded;

            menuToggle.setAttribute("aria-expanded", String(newState));

            menuToggle.setAttribute(
                "aria-label",
                newState ? "Close navigation" : "Open navigation"
            );

            navigation.classList.toggle("open", newState);
            document.body.classList.toggle("menu-open", newState);
        });

        navigationLinks.forEach(link => {
            link.addEventListener("click", closeNavigation);
        });

        document.addEventListener("click", event => {

            if (
                !navigation.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeNavigation();
            }
        });

        document.addEventListener("keydown", event => {

            if (event.key === "Escape") {
                closeNavigation();
                menuToggle.focus();
            }
        });

        window.addEventListener("resize", () => {

            if (window.innerWidth > 650) {
                closeNavigation();
            }
        });
    }


    // -----------------------------------------------------
    // 02. SCROLL REVEAL ANIMATIONS
    // -----------------------------------------------------

    const revealElements = document.querySelectorAll(".reveal");

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (
        prefersReducedMotion ||
        !("IntersectionObserver" in window)
    ) {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    } else {

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                        observer.unobserve(entry.target);
                    }
                });

            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -40px 0px"
            }
        );

        revealElements.forEach(element => {
            revealObserver.observe(element);
        });
    }


    // -----------------------------------------------------
    // 03. ACTIVE NAVIGATION HIGHLIGHTING
    // -----------------------------------------------------

    const pageSections = document.querySelectorAll("main section[id]");

    const sectionNavigationLinks = document.querySelectorAll(
        '.nav-link[href^="#"]'
    );

    function updateActiveNavigation(sectionId) {

        sectionNavigationLinks.forEach(link => {

            const isActive =
                link.getAttribute("href") === `#${sectionId}`;

            link.classList.toggle("active", isActive);
        });
    }

    if ("IntersectionObserver" in window) {

        const sectionObserver = new IntersectionObserver(
            entries => {

                const visibleSections = entries
                    .filter(entry => entry.isIntersecting)
                    .sort(
                        (a, b) =>
                            b.intersectionRatio - a.intersectionRatio
                    );

                if (visibleSections.length > 0) {
                    updateActiveNavigation(visibleSections[0].target.id);
                }
            },
            {
                rootMargin: "-20% 0px -55% 0px",
                threshold: [0, 0.15, 0.3, 0.5]
            }
        );

        pageSections.forEach(section => {
            sectionObserver.observe(section);
        });
    }


    // -----------------------------------------------------
    // 04. AUTOMATIC COPYRIGHT YEAR
    // -----------------------------------------------------

    const currentYear = document.getElementById("current-year");

    if (currentYear) {
        currentYear.textContent = new Date().getFullYear();
    }


    // -----------------------------------------------------
    // 05. INITIAL PAGE STATE
    // -----------------------------------------------------

    document.body.classList.add("page-loaded");

});