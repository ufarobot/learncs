(() => {
  const METRIKA_COUNTER_ID = 109571501;

  const path = window.location.pathname;
  const forms = document.querySelectorAll("[data-order-form]");
  const landing = forms.length > 0;
  const audience = landing ? "prospect"
    : /^\/(students|software|game)(\/|$)/.test(path) ? "student" : "content";

  // Tracking is optional. A blocked or broken tag must never prevent an application.
  const track = (method, ...args) => {
    try {
      if (typeof window.ym === "function") window.ym(METRIKA_COUNTER_ID, method, ...args);
    } catch { /* The form still works without Metrika. */ }
  };
  window.learncsReachGoal = (goal, params = {}) => {
    if (goal) track("reachGoal", goal, { audience, path, ...params });
  };
  track("params", { page_audience: audience, page_path: path });
  if (landing) window.learncsReachGoal("lead-view");

  // Keep the most recent tagged entrance when the family reads a rating or article first.
  const attribution = () => {
    const query = new URLSearchParams(location.search);
    const tags = {};
    for (const key of ["source", "medium", "campaign", "content", "term"]) {
      const value = (query.get("utm_" + key) || "").trim().slice(0, 256);
      tags["utm" + key[0].toUpperCase() + key.slice(1)] = value.startsWith("=") ? "" : value;
    }
    const tagged = Object.values(tags).some(Boolean);
    let referrer;
    try {
      if (document.referrer) referrer = new URL(document.referrer);
    } catch { /* Treat an invalid referrer as a direct visit. */ }
    const external = referrer && referrer.origin !== location.origin;
    const current = { ...tags, referrer: referrer?.origin || "" };
    const storageKey = "learncs.entry";
    try {
      if (tagged || external || query.has("yclid")) {
        sessionStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), data: current }));
      } else {
        const previous = JSON.parse(sessionStorage.getItem(storageKey));
        if (previous?.data && Date.now() - previous.at < 30 * 60 * 1000) {
          for (const key of Object.keys(current)) {
            if (typeof previous.data[key] === "string") current[key] = previous.data[key];
          }
        }
      }
    } catch { /* Storage may be disabled. */ }
    return current;
  };
  const entry = attribution();
  const clientID = () => new Promise((resolve) => {
    if (typeof window.ym !== "function") return resolve("");
    const timeout = setTimeout(() => resolve(""), 1500);
    track("getClientID", id => {
      clearTimeout(timeout);
      resolve(String(id || ""));
    });
  });

  const isOrderLink = (link) => link.hash === "#order" && link.origin === location.origin;

  const isChatLink = (link) => {
    const host = link.hostname.replace(/^www\./, "");
    return host === "t.me" || host === "max.ru";
  };

  const isSamePageHashLink = (link) => {
    if (link.hash !== "#order") return false;
    return link.origin === window.location.origin && link.pathname === window.location.pathname;
  };

  const scrollToTarget = (selector, initialBehavior = "smooth") => {
    const target = document.querySelector(selector);
    if (!target) return;

    const header = document.querySelector("[data-header]");
    const headerOffset = header ? header.getBoundingClientRect().height + 16 : 82;
    const scroll = (behavior = "smooth") => {
      const top = target.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top, behavior });
    };
    const targetTop = target.getBoundingClientRect().top + window.scrollY;
    const imagesBeforeTarget = Array.from(document.querySelectorAll("img")).filter((image) => {
      return image.getBoundingClientRect().top + window.scrollY < targetTop;
    });

    scroll(initialBehavior);
    imagesBeforeTarget.forEach((image) => {
      if (!image.complete) {
        image.addEventListener("load", () => scroll("auto"), { once: true });
      }
    });
    [350, 900, 1600, 2600, 4200, 6200].forEach((delay) => {
      window.setTimeout(() => scroll("auto"), delay);
    });
  };

  const scrollToOrder = () => scrollToTarget("#order");

  if (window.location.hash === "#faq") {
    scrollToTarget("#faq", "auto");
  }

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement)) return;

    const source = link.dataset.metrikaSource || "";
    if (isOrderLink(link)) {
      window.learncsReachGoal("lead-cta", { source });
      window.learncsReachGoal("ym-open-leadform", { source });
      if (isSamePageHashLink(link)) {
        event.preventDefault();
        scrollToOrder();
      }
    } else if (isChatLink(link) && link.closest("[data-order-form]")) {
      const params = { source: "order-form", messenger: link.hostname };
      window.learncsReachGoal("lead-messenger-open", params);
      window.learncsReachGoal("ym-open-chat", params);
    }
  });

  forms.forEach((form) => {
    const fields = form.querySelector("[data-form-fields]");
    const status = form.querySelector("[data-form-status]");
    const submit = form.querySelector('button[type="submit"]');

    if (!fields || !status || !submit) return;

    const submitLabel = submit.textContent;

    let started = false;
    let pending = false;
    let saved = false;
    let leadId;
    const start = () => {
      if (started) return;
      started = true;
      window.learncsReachGoal("lead-form-start", { source: "order-form" });
    };
    fields.addEventListener("input", event => {
      if (event.target.name === "name" || event.target.name === "contact") start();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (pending || saved || !form.reportValidity()) return;
      pending = true;
      start();
      const data = new FormData(form);
      leadId ||= window.crypto?.randomUUID?.() || Date.now() + "-" + Math.random().toString(16).slice(2);
      const payload = {
        name: String(data.get("name") || "").trim(),
        contact: String(data.get("contact") || "").trim(),
        page: location.origin + location.pathname + (location.hash === "#order" ? "#order" : ""),
        comment: "",
        audience,
        leadId,
        ...entry,
      };

      status.hidden = false;
      status.textContent = "Отправляем заявку...";
      status.className = "order-form-status is-pending";
      submit.disabled = true;
      submit.textContent = "Отправляем...";

      try {
        payload.clientId = await clientID();
        const options = {
          method: "POST",
          mode: "cors",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: JSON.stringify(payload),
        };
        // The handler locks the sheet and returns the original leadId on duplicates.
        // Retry only transport failures, reusing the exact same body and leadId.
        const request = async () => {
          const response = await fetch(form.dataset.endpoint, options);
          if (!response.ok) throw new Error("Request failed");
          return response.json();
        };
        const result = await request().catch(async error => {
          if (error.name !== "TypeError") throw error;
          await new Promise(resolve => setTimeout(resolve, 750));
          return request();
        });
        if (result?.ok !== true || result.leadId !== leadId) {
          throw new Error("Unconfirmed application");
        }

        saved = true;
        form.reset();
        form.classList.add("is-sent");
        status.textContent = form.dataset.successText;
        status.className = "order-form-status is-success";

        // Both existing reports describe the same confirmed lead. Never sum them.
        window.learncsReachGoal("lead-submit-success", { source: "order-form", lead_id: leadId });
        window.learncsReachGoal("ym-submit-leadform", { source: "order-form", lead_id: leadId });
      } catch (error) {
        status.textContent = error.name === "TypeError"
          ? "Не получили подтверждение. Заявка могла сохраниться. Попробуйте ещё раз, не обновляя страницу, или напишите мне напрямую."
          : form.dataset.errorText;
        status.className = "order-form-status is-error";
      } finally {
        pending = false;
        submit.disabled = saved;
        submit.textContent = submitLabel;
      }
    });
  });
})();

(() => {
  const header = document.querySelector("[data-header]");
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");

  if (!header || !nav || !toggle) return;

  const setOpen = (isOpen) => {
    header.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("nav-open", isOpen);
    toggle.setAttribute("aria-expanded", String(isOpen));
  };

  toggle.addEventListener("click", () => {
    setOpen(!header.classList.contains("is-open"));
  });

  nav.addEventListener("click", (event) => {
    if (event.target instanceof HTMLAnchorElement) {
      setOpen(false);
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      setOpen(false);
    }
  });
})();
