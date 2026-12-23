(() => {
    "use strict";

    const SESSION_KEY = "voxa_session";
    const STATE_KEY = "voxa_feed_state";

    // Demo content. Replace with data from your API when a backend exists.
    const posts = [
        {
            id: "p1",
            author: "Amani Kabila",
            time: "2 h",
            type: "image",
            text: "Morning light on the trail today. Sometimes the best ideas come when you step away from the screen.",
            media: "./public/images/micheile-henderson-bb59T0x9Zwg-unsplash.jpg",
            alt: "Soft morning light over a calm landscape",
            likes: 128, shares: 9,
            comments: [
                { author: "Grace M.", text: "Beautiful shot! Where is this?" },
                { author: "Jonas P.", text: "Needed this today" }
            ]
        },
        {
            id: "p2",
            author: "Voxa Team",
            time: "5 h",
            type: "video",
            text: "A tiny moment of calm for your feed. Hit play and take a breath before your next meeting.",
            media: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
            likes: 342, shares: 41,
            comments: [{ author: "Sarah L.", text: "So relaxing to watch." }]
        },
        {
            id: "p3",
            author: "David Mwamba",
            time: "Yesterday",
            type: "text",
            text: "3 habits that changed how I work remotely:\n\n1. Block your deep-work hours on the calendar.\n2. Close chat apps when you need focus.\n3. End every day by writing tomorrow's top task.\n\nWhat would you add?",
            likes: 87, shares: 15,
            comments: [
                { author: "Esther N.", text: "A real lunch break away from the desk!" },
                { author: "Paul K.", text: "Number 3 is a game changer." },
                { author: "Linda T.", text: "Walking meetings" }
            ]
        },
        {
            id: "p4",
            author: "Nadia Uwase",
            time: "2 d",
            type: "image",
            text: "New workspace setup is finally done. Clean desk, clear mind.",
            media: "./public/images/yanhao-fang-vHWIzLquU70-unsplash.jpg",
            alt: "A tidy workspace",
            likes: 211, shares: 6,
            comments: []
        },
        {
            id: "p5",
            author: "Voxa Team",
            time: "3 d",
            type: "image",
            text: "Manage everything from one beautiful dashboard. Join the community and share what you're building!",
            media: "./public/images/pngtree-man-using-laptop-png-image_11626956.png",
            alt: "Person working on a laptop",
            likes: 504, shares: 63,
            comments: [{ author: "Chris B.", text: "Just signed up, loving it so far." }]
        }
    ];

    const dialogCopy = {
        like: { icon: "thumbs-up", title: "Like this post?", text: "Log in or create an account to let people know you like their post." },
        comment: { icon: "message-circle", title: "Join the conversation", text: "Log in or create an account to comment on this post." },
        share: { icon: "forward", title: "Share this post", text: "Log in or create an account to share posts with your friends." },
        post: { icon: "pen-line", title: "Share your story", text: "Log in or create an account to create your own posts, photos and videos." }
    };

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

    const readJSON = (key, fallback) => {
        try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
        catch { return fallback; }
    };

    const session = readJSON(SESSION_KEY, null);
    const isLoggedIn = () => Boolean(session && session.name);

    // Per-post interactions of the signed-in user: { [postId]: { liked, shared, comments: [] } }
    const state = readJSON(STATE_KEY, {});
    const saveState = () => localStorage.setItem(STATE_KEY, JSON.stringify(state));
    const postState = (id) => (state[id] ??= { liked: false, shared: false, comments: [] });

    const initials = (name = "") =>
        name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("") || "?";

    const colorFor = (name = "") => {
        const colors = ["#1456a3", "#16794a", "#b3541e", "#7b3fb5", "#c83d53", "#0f7c8c"];
        const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
        return colors[sum % colors.length];
    };

    const paintAvatar = (el, name) => {
        el.textContent = initials(name);
        el.style.background = colorFor(name);
    };

    const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

    /* ---------- Toast ---------- */
    const toast = $("#toast");
    let toastTimer;
    const showToast = (message) => {
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
    };

    /* ---------- Account required dialog ---------- */
    const dialog = $("#auth-dialog");
    const next = encodeURIComponent("index.html");
    $("#auth-dialog-login").href = `./login.html?next=${next}`;
    $("#auth-dialog-register").href = `./registration.html?next=${next}`;

    const requireAccount = (action) => {
        const copy = dialogCopy[action] || dialogCopy.like;
        $("#auth-dialog-icon").setAttribute("href", `#i-${copy.icon}`);
        $("#auth-dialog-title").textContent = copy.title;
        $("#auth-dialog-text").textContent = copy.text;
        if (typeof dialog.showModal === "function") dialog.showModal();
        else window.location.href = "./login.html";
    };

    dialog.addEventListener("click", (event) => {
        // Close on backdrop click or close button
        if (event.target === dialog || event.target.closest("[data-close-dialog]")) dialog.close();
    });

    /* ---------- Rendering ---------- */
    const template = $("#post-template");
    const list = $("#posts");

    const renderComment = (comment) => {
        const li = document.createElement("li");
        const avatar = document.createElement("span");
        avatar.className = "avatar small";
        paintAvatar(avatar, comment.author);
        const bubble = document.createElement("div");
        bubble.className = "comment-bubble";
        const author = document.createElement("strong");
        author.textContent = comment.author;
        bubble.append(author, document.createTextNode(comment.text));
        li.append(avatar, bubble);
        return li;
    };

    const renderMedia = (post) => {
        if (post.type === "image") {
            const img = document.createElement("img");
            img.src = post.media;
            img.alt = post.alt || "";
            img.loading = "lazy";
            return img;
        }
        if (post.type === "video") {
            const video = document.createElement("video");
            video.src = post.media;
            video.controls = true;
            video.preload = "metadata";
            video.playsInline = true;
            return video;
        }
        return null;
    };

    const updateStats = (article, post) => {
        const s = postState(post.id);
        const likes = post.likes + (s.liked ? 1 : 0);
        const comments = post.comments.length + s.comments.length;
        const shares = post.shares + (s.shared ? 1 : 0);
        $("[data-likes]", article).innerHTML =
            `<span class="like-badge"><svg class="icon" aria-hidden="true"><use href="#i-thumbs-up"/></svg></span> ${likes}`;
        $("[data-comment-count]", article).textContent = plural(comments, "comment");
        $("[data-shares]", article).textContent = plural(shares, "share");
        const likeButton = $('[data-action="like"]', article);
        likeButton.setAttribute("aria-pressed", String(s.liked));
    };

    const renderPost = (post) => {
        const article = template.content.firstElementChild.cloneNode(true);
        article.dataset.id = post.id;
        article.dataset.type = post.type;

        paintAvatar($("[data-avatar]", article), post.author);
        $("[data-author]", article).textContent = post.author;
        $("[data-time]", article).textContent = post.time;
        $("[data-text]", article).textContent = post.text;

        const media = renderMedia(post);
        if (media) $("[data-media]", article).append(media);

        const commentList = $("[data-comments]", article);
        [...post.comments, ...postState(post.id).comments].forEach((c) => commentList.append(renderComment(c)));

        if (isLoggedIn()) paintAvatar($(".comment-form [data-user-avatar]", article), session.name);
        else $(".comment-form input", article).placeholder = "Log in to write a comment...";

        updateStats(article, post);
        return article;
    };

    posts.forEach((post) => list.append(renderPost(post)));

    /* ---------- Interactions ---------- */
    const findPost = (article) => posts.find((p) => p.id === article.dataset.id);

    const actions = {
        like(article, post) {
            const s = postState(post.id);
            s.liked = !s.liked;
            saveState();
            updateStats(article, post);
        },
        comment(article) {
            $(".comment-form input", article).focus();
        },
        async share(article, post) {
            const url = `${location.origin}${location.pathname}#${post.id}`;
            const s = postState(post.id);
            try {
                if (navigator.share) await navigator.share({ title: `${post.author} on Voxa`, text: post.text, url });
                else {
                    await navigator.clipboard.writeText(url);
                    showToast("Link copied to clipboard");
                }
                if (!s.shared) { s.shared = true; saveState(); updateStats(article, post); }
            } catch (error) {
                if (error.name !== "AbortError") showToast("Could not share this post");
            }
        }
    };

    list.addEventListener("click", (event) => {
        const button = event.target.closest("[data-action]");
        if (!button) return;
        const article = button.closest(".post");
        const action = button.dataset.action;
        if (!isLoggedIn()) return requireAccount(action);
        actions[action](article, findPost(article));
    });

    // Guests trying to type a comment get the account prompt instead
    list.addEventListener("focusin", (event) => {
        if (!isLoggedIn() && event.target.matches(".comment-form input")) {
            event.target.blur();
            requireAccount("comment");
        }
    });

    list.addEventListener("submit", (event) => {
        const form = event.target.closest("[data-comment-form]");
        if (!form) return;
        event.preventDefault();
        if (!isLoggedIn()) return requireAccount("comment");
        const input = form.elements.comment;
        const text = input.value.trim();
        if (!text) return;
        const article = form.closest(".post");
        const post = findPost(article);
        const comment = { author: session.name, text };
        postState(post.id).comments.push(comment);
        saveState();
        $("[data-comments]", article).append(renderComment(comment));
        updateStats(article, post);
        input.value = "";
    });

    $$('[data-requires-auth]').forEach((el) =>
        el.addEventListener("click", () => {
            if (!isLoggedIn()) return requireAccount(el.dataset.requiresAuth);
            showToast("Creating posts is coming soon");
        })
    );

    /* ---------- Filters & search ---------- */
    const emptyState = $("#empty-state");
    let activeFilter = "all";

    const applyFilters = () => {
        const query = $("#search").value.trim().toLowerCase();
        let visible = 0;
        $$(".post", list).forEach((article) => {
            const post = findPost(article);
            const matchesType = activeFilter === "all" || post.type === activeFilter;
            const matchesQuery = !query || `${post.author} ${post.text}`.toLowerCase().includes(query);
            article.hidden = !(matchesType && matchesQuery);
            if (!article.hidden) visible += 1;
        });
        emptyState.hidden = visible > 0;
    };

    $("#search").addEventListener("input", applyFilters);
    $$("[data-filter]").forEach((link) =>
        link.addEventListener("click", (event) => {
            event.preventDefault();
            activeFilter = link.dataset.filter;
            $$("[data-filter]").forEach((l) => l.classList.toggle("active", l === link));
            applyFilters();
        })
    );

    /* ---------- Guest vs signed-in UI ---------- */
    $$("[data-guest-only]").forEach((el) => { el.hidden = isLoggedIn(); });
    $$("[data-user-only]").forEach((el) => { el.hidden = !isLoggedIn(); });
    if (isLoggedIn()) {
        $$(".topbar [data-user-avatar], .composer [data-user-avatar]").forEach((el) => paintAvatar(el, session.name));
        $("[data-user-name]").textContent = session.name;
        $(".composer-input").textContent = `What's on your mind, ${session.name.split(" ")[0]}?`;
        document.body.style.paddingBottom = "24px";
    }

    $("#logout").addEventListener("click", () => {
        localStorage.removeItem(SESSION_KEY);
        window.location.reload();
    });
})();
