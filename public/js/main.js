(() => {
    "use strict";

    const form = document.querySelector("#auth-form");
    if (!form) return;

    const page = document.body.dataset.authPage;
    const status = form.querySelector(".form-status");
    const submitButton = form.querySelector('[type="submit"]');

    const messages = {
        login: {
            success: "Sign-in details look good. This demo does not send data to a server.",
            loading: "Signing in..."
        },
        register: {
            success: "Account details are valid. Ready for your registration service.",
            loading: "Creating account..."
        },
        forgot: {
            success: "If this email exists, reset instructions will be sent.",
            loading: "Sending..."
        }
    };

    const setStatus = (message = "", type = "") => {
        status.textContent = message;
        status.className = `form-status${type ? ` ${type}` : ""}`;
    };

    const setError = (input, message = "") => {
        input.classList.toggle("invalid", Boolean(message));
        input.setAttribute("aria-invalid", String(Boolean(message)));
        const error = form.querySelector(`[data-error-for="${input.name}"]`);
        if (error) error.textContent = message;
    };

    const validateEmail = (input) => {
        if (!input.value.trim()) return "Email address is required.";
        if (!input.validity.valid) return "Enter a valid email address.";
        return "";
    };

    const validate = (input) => {
        let message = "";
        if (input.name === "email") message = validateEmail(input);
        else if (input.name === "name" && input.value.trim().length < 2) message = "Enter at least 2 characters.";
        else if (input.name === "password" && input.value.length < 8) message = "Password must be at least 8 characters.";
        else if (input.name === "confirmPassword") {
            const password = form.elements.password;
            if (!input.value) message = "Please confirm your password.";
            else if (input.value !== password.value) message = "Passwords do not match.";
        } else if (input.required && !input.value.trim()) message = "This field is required.";
        setError(input, message);
        return !message;
    };

    form.querySelectorAll("input").forEach((input) => {
        input.addEventListener("blur", () => validate(input));
        input.addEventListener("input", () => {
            if (input.classList.contains("invalid")) validate(input);
            setStatus();
        });
    });

    document.querySelectorAll(".password-toggle").forEach((toggle) => {
        toggle.addEventListener("click", () => {
            const input = toggle.parentElement.querySelector("input");
            const reveal = input.type === "password";
            input.type = reveal ? "text" : "password";
            toggle.textContent = reveal ? "Hide" : "Show";
            toggle.setAttribute("aria-label", reveal ? "Hide password" : "Show password");
            toggle.setAttribute("aria-pressed", String(reveal));
        });
    });

    document.querySelectorAll(".social-button").forEach((button) => {
        button.addEventListener("click", () => setStatus(`${button.dataset.provider} sign-in is not configured in this demo.`, "error"));
    });

    // Demo only: stores the user locally so the feed unlocks likes, comments and shares.
    // Replace with a real authentication call when a backend is available.
    const startDemoSession = () => {
        const email = form.elements.email.value.trim();
        const fallbackName = email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
        const name = form.elements.name?.value.trim() || fallbackName || "Voxa user";
        localStorage.setItem("voxa_session", JSON.stringify({ name, email }));

        const next = new URLSearchParams(window.location.search).get("next") || "index.html";
        const safeNext = /^[\w-]+\.html$/.test(next) ? next : "index.html";
        window.setTimeout(() => window.location.assign(`./${safeNext}`), 600);
    };

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        setStatus();
        const inputs = [...form.querySelectorAll("input")];
        const valid = inputs.map(validate).every(Boolean);
        if (!valid) {
            setStatus("Please fix the highlighted fields.", "error");
            form.querySelector(".invalid")?.focus();
            return;
        }

        const copy = messages[page] || messages.login;
        submitButton.disabled = true;
        submitButton.textContent = copy.loading;
        window.setTimeout(() => {
            submitButton.disabled = false;
            submitButton.textContent = submitButton.dataset.originalText || submitButton.textContent;
            submitButton.textContent = page === "login" ? "Sign in" : page === "register" ? "Create account" : "Send reset link";
            setStatus(copy.success, "success");
            if (page === "login" || page === "register") startDemoSession();
        }, 650);
    });

    submitButton.dataset.originalText = submitButton.textContent;
})();
